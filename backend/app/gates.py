"""Age, consent and AI-processing gates. Checked in the service layer for every protected action.

Age-band pathway (placeholder until counsel approves — see docs/RELEASE_GATES.md):
- 15-16: child account; guardian consent must be confirmed before any processing.
- 17:    PP 17/2025 Art. 9 pathway; youth consent + guardian notification/confirmation
         (policy `guardian_policy_17`). Pending/refused blocks processing.
- 18-19: own informed consent; no guardian step.
"""
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import flags
from .config import get_settings
from .errors import AppError
from .models import ConsentRecord, ConsentVersion, User

UNDER_18 = ("15-16", "17")


def is_under_18(user: User) -> bool:
    return user.age_band in UNDER_18


def guardian_ok(user: User) -> bool:
    if user.age_band == "15-16":
        return user.guardian_status == "confirmed"
    if user.age_band == "17":
        policy = get_settings().guardian_policy_17
        if policy == "confirmation_required":
            return user.guardian_status == "confirmed"
        # Any other policy must be explicitly approved; unknown values fail closed.
        return False
    return True


def current_version(db: Session, purpose: str) -> int | None:
    return db.scalar(select(ConsentVersion.version).where(
        ConsentVersion.purpose == purpose, ConsentVersion.is_current.is_(True)))


def latest_consent(db: Session, user_id: str, purpose: str) -> ConsentRecord | None:
    return db.scalar(select(ConsentRecord).where(ConsentRecord.user_id == user_id, ConsentRecord.purpose == purpose)
                     .order_by(ConsentRecord.created_at.desc(), ConsentRecord.id.desc()).limit(1))


def consent_state(db: Session, user: User, purpose: str) -> str:
    """granted | withdrawn | refused | not_given | needs_revalidation"""
    rec = latest_consent(db, user.id, purpose)
    if rec is None:
        return "not_given"
    if rec.status == "granted" and rec.version != current_version(db, purpose):
        return "needs_revalidation"
    return rec.status


def has_consent(db: Session, user: User, purpose: str) -> bool:
    return consent_state(db, user, purpose) == "granted"


def service_block_reason(db: Session, user: User) -> str | None:
    if user.role != "adolescent":
        return None
    if not guardian_ok(user):
        if user.guardian_status == "refused":
            return "guardian_refused"
        return "guardian_pending"
    if not has_consent(db, user, "service"):
        return "service_consent_missing"
    return None


BLOCK_MESSAGES = {
    "guardian_pending": "Persetujuan/konfirmasi orang tua atau wali masih menunggu. Fitur pencatatan belum bisa dipakai.",
    "guardian_refused": "Orang tua/wali tidak memberikan konfirmasi. Fitur pencatatan tidak tersedia.",
    "service_consent_missing": "Kamu belum menyetujui penggunaan layanan.",
}


def require_service(db: Session, user: User) -> None:
    if user.status != "active":
        raise AppError(401, "unauthenticated", "Akun tidak aktif.")
    reason = service_block_reason(db, user)
    if reason:
        raise AppError(403, reason, BLOCK_MESSAGES[reason])


def require_purpose(db: Session, user: User, purpose: str) -> None:
    require_service(db, user)
    state = consent_state(db, user, purpose)
    if state != "granted":
        raise AppError(403, "consent_required",
                       "Persetujuan untuk fitur ini belum diberikan, sudah ditarik, atau perlu diperbarui.")


@dataclass
class AIGate:
    allowed: bool
    simulated: bool
    reason: str | None


def visual_available(db: Session, user: User) -> AIGate:
    """On-device MediaPipe landmark overlay (no emotion/mental-state inference; no upload). Consent not checked here."""
    if user.role != "adolescent":
        return AIGate(False, False, "not_applicable")
    block = service_block_reason(db, user)
    if block:
        return AIGate(False, False, block)
    if is_under_18(user):
        # ALLOW_MEDIAPIPE_VISUAL_REFLECTION is hard-locked; minors stay excluded pending legal/ethics review.
        return AIGate(False, False, "under18_legal_gate")
    if user.is_synthetic and get_settings().demo_mode and flags.is_enabled(db, "DEMO_SYNTHETIC_AI_SANDBOX"):
        return AIGate(True, True, None)
    if flags.is_enabled(db, "ALLOW_MEDIAPIPE_VISUAL_REFLECTION"):
        return AIGate(True, False, None)
    return AIGate(False, False, "feature_disabled")


def ai_gate(db: Session, user: User, kind: str) -> AIGate:
    """kind: 'pattern' (Isolation Forest) | 'journal_nlp' | 'visual'. Server-side; no client input considered."""
    if kind == "visual":
        base = visual_available(db, user)
        if base.allowed and not has_consent(db, user, "visual_processing"):
            return AIGate(False, False, "consent_required")
        return base
    if user.role != "adolescent":
        return AIGate(False, False, "not_applicable")
    if service_block_reason(db, user):
        return AIGate(False, False, "consent_required")
    needed = "journal_nlp" if kind == "journal_nlp" else "checkins"
    if not has_consent(db, user, needed):
        return AIGate(False, False, "consent_required")
    if is_under_18(user):
        key = "ALLOW_UNDER18_LONGITUDINAL_PROFILING" if kind == "pattern" else "ALLOW_UNDER18_AI_INSIGHTS"
        if not flags.is_enabled(db, key):
            return AIGate(False, False, "under18_legal_gate")
    if user.is_synthetic and get_settings().demo_mode and flags.is_enabled(db, "DEMO_SYNTHETIC_AI_SANDBOX"):
        return AIGate(True, True, None)
    real_key = "ALLOW_ISOLATION_FOREST" if kind == "pattern" else "ALLOW_JOURNAL_NLP"
    if flags.is_enabled(db, real_key):
        return AIGate(True, False, None)
    return AIGate(False, False, "model_disabled")
