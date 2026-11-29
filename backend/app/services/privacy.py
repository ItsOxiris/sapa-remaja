"""Consent changes, export, and the idempotent deletion workflow."""
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .. import audit
from ..errors import AppError
from ..gates import BLOCK_MESSAGES, ai_gate, consent_state, current_version, service_block_reason, visual_available
from ..models import (
    CONSENT_PURPOSES,
    Appointment,
    CheckIn,
    ConsentRecord,
    ConsentVersion,
    DataRequest,
    JournalEntry,
    JournalThemeSuggestion,
    ModelRun,
    PatternObservation,
    Referral,
    User,
    utcnow,
)
from ..security import revoke_all_sessions
from .referrals import lock_requester

WITHDRAW_EFFECTS = {
    "checkins": "Check-in baru dan refleksi pola berhenti. Check-in lama tetap ada sampai kamu menghapusnya.",
    "journal_storage": "Kamu tidak bisa menulis jurnal baru. Jurnal lama tetap ada sampai kamu menghapusnya.",
    "journal_nlp": "Analisis tema berhenti dan semua saran tema yang dibuat mesin dihapus.",
    "visual_processing": "Kamera tidak akan dipakai untuk refleksi visual. Tidak ada data wajah yang perlu dihapus karena memang tidak pernah disimpan.",
}
USER_TOGGLEABLE = ("checkins", "journal_storage", "journal_nlp", "visual_processing")
REQUIRED = {"service", "checkins"}


def consent_overview(db: Session, user: User) -> list[dict]:
    out = []
    for p in CONSENT_PURPOSES:
        cv = db.scalar(select(ConsentVersion).where(ConsentVersion.purpose == p, ConsentVersion.is_current.is_(True)))
        state = consent_state(db, user, p)
        if p == "referral_sharing":
            state = "per_request"
        out.append({"purpose": p, "state": state, "current_version": cv.version if cv else None,
                    "text": cv.text if cv else None, "required": p in REQUIRED})
    return out


def capabilities(db: Session, user: User) -> dict:
    block = service_block_reason(db, user)
    pat = ai_gate(db, user, "pattern")
    nlp = ai_gate(db, user, "journal_nlp")
    vis = ai_gate(db, user, "visual")

    def g(gate):
        return ("allowed_simulated" if gate.simulated else "allowed") if gate.allowed else gate.reason

    ok = block is None
    return {"service": ok, "service_block_reason": block,
            "checkins": ok and consent_state(db, user, "checkins") == "granted",
            "journal": ok and consent_state(db, user, "journal_storage") == "granted",
            "journal_nlp": g(nlp), "pattern_reflection": g(pat), "visual_reflection": g(vis),
            "referral": ok}


def change_consent(db: Session, user: User, purpose: str, action: str, correlation_id: str | None) -> dict:
    if purpose not in USER_TOGGLEABLE and not (purpose == "service" and action == "grant"):
        raise AppError(422, "not_toggleable",
                       "Persetujuan ini diatur lewat alur lain (penghapusan akun atau per permintaan dukungan).")
    if action == "grant":
        reason = service_block_reason(db, user)
        if reason and reason != "service_consent_missing":
            raise AppError(403, reason, BLOCK_MESSAGES[reason])
        if purpose == "visual_processing":
            avail = visual_available(db, user)
            if not avail.allowed:
                raise AppError(403, avail.reason or "feature_disabled",
                               "Refleksi visual tidak tersedia untuk akunmu." if avail.reason != "under18_legal_gate"
                               else "Refleksi visual tidak tersedia untuk pengguna di bawah 18 tahun.")
    version = current_version(db, purpose) or 1
    db.add(ConsentRecord(user_id=user.id, purpose=purpose, version=version,
                         status="granted" if action == "grant" else "withdrawn", actor="self"))
    effect = None
    if action == "withdraw":
        effect = WITHDRAW_EFFECTS.get(purpose)
        if purpose == "journal_nlp":
            db.execute(delete(JournalThemeSuggestion).where(JournalThemeSuggestion.user_id == user.id))
        if purpose == "checkins":
            db.execute(delete(PatternObservation).where(PatternObservation.user_id == user.id))
    audit.record(db, user, f"consent.{action}", object_type="consent", object_ref=purpose,
                 detail=f"v{version}", correlation_id=correlation_id)
    db.commit()
    return {"purpose": purpose, "state": consent_state(db, user, purpose), "effect": effect}


def export_data(db: Session, user: User, correlation_id: str | None) -> dict:
    def iso(d):
        return d.isoformat() + "Z" if d else None
    data = {
        "notice": "Salinan datamu dari SAPA Remaja.",
        "profile": {"display_name": user.display_name, "age_band": user.age_band,
                    "guardian_status": user.guardian_status, "is_synthetic": user.is_synthetic},
        "consents": [{"purpose": c.purpose, "version": c.version, "status": c.status, "actor": c.actor,
                      "at": iso(c.created_at)} for c in db.scalars(select(ConsentRecord).where(
                          ConsentRecord.user_id == user.id).order_by(ConsentRecord.created_at))],
        "checkins": [{"at": iso(c.created_at), **{k: getattr(c, k) for k in
                      ("sleep", "mood", "energy", "concentration", "interest", "social", "note", "source")}}
                     for c in db.scalars(select(CheckIn).where(CheckIn.user_id == user.id).order_by(CheckIn.created_at))],
        "journal": [{"at": iso(j.created_at), "content": j.content} for j in
                    db.scalars(select(JournalEntry).where(JournalEntry.user_id == user.id))],
        "referrals": [{"id": r.id, "status": r.status, "at": iso(r.created_at),
                       "shared": [i.snapshot for i in r.items]} for r in
                      db.scalars(select(Referral).where(Referral.requester_id == user.id))],
        "appointments": [{"referral_id": a.referral_id, "starts_at": iso(a.starts_at), "status": a.status,
                          "location": a.location, "updated_at": iso(a.updated_at)}
                         for a in db.scalars(select(Appointment).join(Referral)
                                            .where(Referral.requester_id == user.id)
                                            .order_by(Appointment.starts_at))],
    }
    req = DataRequest(user_id=user.id, kind="export", status="completed", completed_at=utcnow(),
                      result_summary={"checkins": len(data["checkins"]), "journal": len(data["journal"])})
    db.add(req)
    audit.record(db, user, "privacy.export", object_type="user", object_ref=user.id, correlation_id=correlation_id)
    db.commit()
    return data


def run_deletion(db: Session, user_id: str, request_id: str) -> dict:
    """Idempotent: safe to run repeatedly. Returns what was removed and what remains (and why)."""
    user = lock_requester(db, user_id)
    removed = {}
    removed["theme_suggestions"] = db.execute(delete(JournalThemeSuggestion).where(
        JournalThemeSuggestion.user_id == user_id)).rowcount
    removed["pattern_observations"] = db.execute(delete(PatternObservation).where(
        PatternObservation.user_id == user_id)).rowcount
    removed["model_runs"] = db.execute(delete(ModelRun).where(ModelRun.user_id == user_id)).rowcount
    removed["checkins"] = db.execute(delete(CheckIn).where(CheckIn.user_id == user_id)).rowcount
    removed["journal_entries"] = db.execute(delete(JournalEntry).where(JournalEntry.user_id == user_id)).rowcount
    referral_ids = select(Referral.id).where(Referral.requester_id == user_id)
    removed["appointments"] = db.execute(delete(Appointment).where(Appointment.referral_id.in_(referral_ids))).rowcount
    # Referrals not yet opened by a service are deleted; opened ones are retained by the service
    # (retention period = PARTNER POLICY, NOT YET CONFIGURED) and de-linked from the account.
    unopened = db.scalars(select(Referral).where(Referral.requester_id == user_id,
                                                 Referral.status.in_(("submitted", "cancelled_by_user")))).all()
    removed["unopened_referrals"] = len(unopened)
    for r in unopened:
        db.delete(r)
    retained = db.scalars(select(Referral).where(Referral.requester_id == user_id)).all()
    for r in retained:
        r.requester_id = None
    if user is not None and user.status != "deleted":
        for p in USER_TOGGLEABLE + ("service",):
            db.add(ConsentRecord(user_id=user_id, purpose=p, version=current_version(db, p) or 1,
                                 status="withdrawn", actor="self", evidence_ref=f"deletion:{request_id}"))
        user.status = "deleted"
        user.display_name = "Akun dihapus"
        revoke_all_sessions(db, user_id)
    return {"removed": removed,
            "retained": {
                "opened_referrals": len(retained),
                "consent_records": "disimpan sebagai bukti persetujuan (jangka waktu menunggu kebijakan hukum)",
                "audit_events": "disimpan untuk akuntabilitas, tanpa isi data sensitif",
            },
            "retention_note": ("Permintaan dukungan yang sudah dibuka layanan disimpan oleh layanan sesuai "
                               "kebijakan retensi mitra.")}


def request_deletion(db: Session, user: User, correlation_id: str | None) -> DataRequest:
    lock_requester(db, user.id)
    req = DataRequest(user_id=user.id, kind="deletion", status="requested")
    db.add(req)
    db.flush()
    audit.record(db, user, "privacy.deletion.requested", object_type="user", object_ref=user.id,
                 correlation_id=correlation_id)
    summary = run_deletion(db, user.id, req.id)
    req.status, req.completed_at, req.result_summary = "completed", utcnow(), summary
    audit.record(db, None, "privacy.deletion.completed", object_type="user", object_ref=user.id,
                 org_id=user.org_id, correlation_id=correlation_id)
    db.commit()
    return req
