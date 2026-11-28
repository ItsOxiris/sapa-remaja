"""Central, server-enforced feature flags. All sensitive flags default OFF."""
from dataclasses import dataclass

from sqlalchemy.orm import Session

from .config import get_settings
from .errors import AppError
from .models import FeatureFlag, utcnow


@dataclass(frozen=True)
class FlagDef:
    key: str
    default: bool
    legal_gated: bool
    description: str
    hard_locked_until_legal_clearance: bool = False


FLAG_DEFS: tuple[FlagDef, ...] = (
    FlagDef("DEMO_SYNTHETIC_AI_SANDBOX", True, False,
            "Pratinjau refleksi AI untuk akun uji usia 18–19 (hanya berlaku saat SAPA_DEMO_MODE aktif)."),
    FlagDef("ALLOW_REAL_USER_REGISTRATION", False, True, "Pendaftaran pengguna nyata."),
    FlagDef("ALLOW_UNDER18_LONGITUDINAL_PROFILING", False, True,
            "Analisis pola longitudinal untuk akun <18 (PP 17/2025 Pasal 19).", True),
    FlagDef("ALLOW_UNDER18_AI_INSIGHTS", False, True,
            "Saran AI (tema jurnal, refleksi) untuk akun <18 (PP 17/2025 Pasal 19).", True),
    FlagDef("ALLOW_ISOLATION_FOREST", False, True, "Isolation Forest untuk akun nyata (bukan sandbox)."),
    FlagDef("ALLOW_JOURNAL_NLP", False, True, "Analisis tema jurnal (IndoBERT) untuk akun nyata."),
    FlagDef("ALLOW_MEDIAPIPE_VISUAL_REFLECTION", False, True,
            "Refleksi visual MediaPipe (overlay landmark saja, tanpa inferensi emosi).", True),
    FlagDef("ALLOW_REAL_REFERRAL_DELIVERY", False, True, "Kirim rujukan ke layanan mitra nyata."),
    FlagDef("ALLOW_STAFF_JOURNAL_ACCESS", False, True, "Akses staf ke jurnal di luar yang dibagikan.", True),
)
FLAG_INDEX = {f.key: f for f in FLAG_DEFS}


def seed_flags(db: Session) -> None:
    for f in FLAG_DEFS:
        if db.get(FeatureFlag, f.key) is None:
            db.add(FeatureFlag(key=f.key, enabled=f.default, legal_gated=f.legal_gated, description=f.description))


def is_hard_locked(key: str) -> bool:
    fdef = FLAG_INDEX.get(key)
    return bool(fdef and fdef.hard_locked_until_legal_clearance and not get_settings().legal_gate_cleared)


def is_enabled(db: Session, key: str) -> bool:
    """Unknown or missing flags are OFF (deny by default)."""
    flag = db.get(FeatureFlag, key)
    if flag is None or is_hard_locked(key):
        return False
    return bool(flag.enabled)


def update_flag(db: Session, key: str, *, enabled: bool, actor_id: str, approval_reference: str | None,
                approved_by: str | None, review_date: str | None) -> FeatureFlag:
    flag = db.get(FeatureFlag, key)
    fdef = FLAG_INDEX.get(key)
    if flag is None or fdef is None:
        raise AppError(404, "not_found", "Flag tidak dikenal.")
    if enabled and fdef.legal_gated:
        if not (approval_reference and approved_by and review_date):
            raise AppError(422, "approval_required",
                           "Flag ini membutuhkan referensi persetujuan, nama penyetuju, dan tanggal review.")
        if is_hard_locked(key):
            raise AppError(409, "legal_gate_locked",
                           "Terkunci: belum ada kajian hukum PP 17/2025 Pasal 19, DPIA, dan persetujuan institusi.")
    flag.enabled = enabled
    flag.approval_reference = approval_reference if enabled else None
    flag.approved_by = approved_by if enabled else None
    flag.review_date = review_date if enabled else None
    flag.updated_by = actor_id
    flag.updated_at = utcnow()
    return flag
