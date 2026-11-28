"""AI orchestration: gate -> adapter (with timeout) -> honest result. Never creates referrals or alerts."""
import hashlib
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import audit
from ..config import get_settings
from ..gates import ai_gate
from ..ml.pattern import CheckInPoint, IsolationForestAnalyzer, WellbeingPatternAnalyzer, describe
from ..ml.themes import THEME_TAXONOMY, JournalThemeAnalyzer, MockKeywordThemeAnalyzer
from ..models import CheckIn, JournalEntry, JournalThemeSuggestion, ModelRun, PatternObservation, User

_executor = ThreadPoolExecutor(max_workers=2)

BLOCK_TEXT = {
    "under18_legal_gate": ("Refleksi pola otomatis tidak tersedia untuk pengguna di bawah 18 tahun, sesuai PP 17/2025 "
                           "tentang perlindungan anak di ruang digital. Riwayatmu tetap bisa kamu lihat secara "
                           "kronologis kapan saja."),
    "consent_required": "Fitur ini membutuhkan persetujuanmu. Kamu bisa mengaturnya di Privasi & Persetujuan.",
    "model_disabled": "Fitur analisis otomatis belum diaktifkan untuk akun ini.",
    "not_applicable": "Tidak tersedia untuk peran ini.",
}


def _pattern_analyzer() -> WellbeingPatternAnalyzer:
    s = get_settings()
    return IsolationForestAnalyzer(min_baseline=s.pattern_min_baseline, recent_window=s.pattern_recent_window,
                                   contamination=s.pattern_contamination)


def _theme_analyzer() -> JournalThemeAnalyzer:
    return MockKeywordThemeAnalyzer()


# Overridable in tests (e.g. to simulate model failure/timeout).
pattern_analyzer_factory = _pattern_analyzer
theme_analyzer_factory = _theme_analyzer


def _run_with_timeout(fn, *args, **kwargs):
    return _executor.submit(fn, *args, **kwargs).result(timeout=get_settings().model_timeout_seconds)


def reflections(db: Session, user: User, correlation_id: str | None) -> dict:
    total = db.scalar(select(func.count()).select_from(CheckIn).where(CheckIn.user_id == user.id)) or 0
    history = {"checkins": total}
    gate = ai_gate(db, user, "pattern")
    analyzer_meta = ("isolation_forest", "iforest-v1-synthetic-0.1")
    if not gate.allowed:
        db.add(ModelRun(model_key=analyzer_meta[0], model_version=analyzer_meta[1], user_id=user.id,
                        status="blocked", gate_reason=gate.reason, input_meta={}, is_simulated=False))
        audit.record(db, user, "ai.pattern.blocked", object_type="model", detail=gate.reason,
                     correlation_id=correlation_id)
        db.commit()
        return {"status": "blocked", "reason": gate.reason, "message": BLOCK_TEXT.get(gate.reason, ""),
                "is_simulated": False, "observations": [], "history": history}

    rows = db.scalars(select(CheckIn).where(CheckIn.user_id == user.id).order_by(CheckIn.created_at)).all()
    points = [CheckInPoint(r.id, r.created_at, {f: getattr(r, f) for f in
                                                ("sleep", "mood", "energy", "concentration", "interest", "social")})
              for r in rows]
    analyzer = pattern_analyzer_factory()
    try:
        result = _run_with_timeout(analyzer.analyze, points, simulated=gate.simulated)
    except (FutureTimeout, Exception) as exc:  # never fabricate a result on failure
        db.add(ModelRun(model_key=analyzer.model_key, model_version=analyzer.model_version, user_id=user.id,
                        status="unavailable", gate_reason=type(exc).__name__, input_meta={"submitted": len(points)},
                        is_simulated=gate.simulated))
        db.commit()
        return {"status": "unavailable", "reason": "model_unavailable",
                "message": "Analisis sedang tidak tersedia. Check-in dan riwayatmu tetap aman dan bisa dipakai.",
                "is_simulated": gate.simulated, "observations": [], "history": history}

    db.add(ModelRun(model_key=result.model_key, model_version=result.model_version, user_id=user.id,
                    status=result.status, input_meta=result.input_meta, is_simulated=result.is_simulated))
    if result.status == "ok":
        dims = [{"key": c.key, "label": c.label, "direction": c.direction, "baseline_mean": c.baseline_mean,
                 "recent_mean": c.recent_mean} for c in result.changes]
        fp = hashlib.sha256(f"{result.model_version}|{result.window_end.isoformat()}|"
                            f"{','.join(c.key + c.direction for c in result.changes)}".encode()).hexdigest()
        existing = db.scalar(select(PatternObservation).where(PatternObservation.user_id == user.id,
                                                              PatternObservation.fingerprint == fp))
        if existing is None:
            db.add(PatternObservation(user_id=user.id, fingerprint=fp, model_version=result.model_version,
                                      window_start=result.window_start, window_end=result.window_end,
                                      dimensions=dims, message=describe(result), uncertainty=result.uncertainty,
                                      is_simulated=result.is_simulated))
    db.commit()
    observations = db.scalars(select(PatternObservation).where(
        PatternObservation.user_id == user.id, PatternObservation.status != "dismissed")
        .order_by(PatternObservation.window_end.desc()).limit(5)).all()
    msg = {
        "ok": "Ada perubahan yang terlihat dari jawabanmu sendiri. Lihat penjelasannya di bawah.",
        "no_notable_change": "Belum terlihat perubahan yang menonjol dibanding pola jawabanmu sendiri. "
                             "Ini bukan berarti semuanya pasti baik-baik saja — kamu tetap bisa minta dukungan kapan pun.",
        "insufficient_history": "Belum cukup check-in untuk melihat pola. SAPA tidak membuat tren dari data yang terlalu sedikit.",
    }[result.status]
    return {"status": result.status, "reason": None, "message": msg, "is_simulated": result.is_simulated,
            "observations": observations, "history": history | {"usable": result.input_meta.get("usable")}}


def theme_analysis(db: Session, user: User, entry: JournalEntry, correlation_id: str | None) -> dict:
    from ..errors import AppError

    gate = ai_gate(db, user, "journal_nlp")
    if not gate.allowed:
        audit.record(db, user, "ai.journal_nlp.blocked", object_type="journal", object_ref=entry.id,
                     outcome="denied", detail=gate.reason, correlation_id=correlation_id)
        db.commit()
        raise AppError(403, gate.reason or "blocked", BLOCK_TEXT.get(gate.reason or "", "Tidak diizinkan."))
    analyzer = theme_analyzer_factory()
    try:
        found = _run_with_timeout(analyzer.analyze, entry.content)
    except (FutureTimeout, Exception) as exc:
        db.add(ModelRun(model_key=analyzer.model_key, model_version=analyzer.model_version, user_id=user.id,
                        status="unavailable", gate_reason=type(exc).__name__, input_meta={},
                        is_simulated=analyzer.is_simulated))
        db.commit()
        return {"status": "unavailable", "is_simulated": analyzer.is_simulated, "themes": [],
                "message": "Analisis tidak tersedia saat ini. Jurnalmu tetap tersimpan seperti biasa."}
    # Replace previous pending suggestions for this entry; keep the user's accept/reject decisions.
    for t in db.scalars(select(JournalThemeSuggestion).where(JournalThemeSuggestion.entry_id == entry.id,
                                                             JournalThemeSuggestion.status == "pending")):
        db.delete(t)
    decided = {t.theme_key for t in db.scalars(select(JournalThemeSuggestion).where(
        JournalThemeSuggestion.entry_id == entry.id))}
    for s in found:
        if s.theme_key in THEME_TAXONOMY and s.theme_key not in decided:
            db.add(JournalThemeSuggestion(entry_id=entry.id, user_id=user.id, theme_key=s.theme_key,
                                          evidence_span=s.evidence_span, model_key=analyzer.model_key,
                                          model_version=analyzer.model_version, is_simulated=analyzer.is_simulated))
    db.add(ModelRun(model_key=analyzer.model_key, model_version=analyzer.model_version, user_id=user.id,
                    status="ok", input_meta={"themes": len(found)}, is_simulated=analyzer.is_simulated))
    db.commit()
    themes = db.scalars(select(JournalThemeSuggestion).where(JournalThemeSuggestion.entry_id == entry.id)).all()
    return {"status": "ok", "is_simulated": analyzer.is_simulated, "themes": themes,
            "message": "Saran tema dibuat mesin dan bisa keliru. Kamu boleh menerima atau menolaknya."}
