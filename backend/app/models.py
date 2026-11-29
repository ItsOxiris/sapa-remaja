"""Persistence model. Private content (check-ins, journal) is kept in separate tables
from operational referral data; referral recipients only ever read ReferralSharedItem
snapshots that the adolescent explicitly selected."""
import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def utcnow() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


def new_id() -> str:
    return uuid.uuid4().hex


ROLES = ("adolescent", "counsellor", "pkpr", "admin")
AGE_BANDS = ("15-16", "17", "18-19")
GUARDIAN_STATUSES = ("not_required", "pending", "confirmed", "refused")
CONSENT_PURPOSES = (
    "service",
    "checkins",
    "journal_storage",
    "journal_nlp",
    "visual_processing",
    "referral_sharing",
)
REFERRAL_STATUSES = (
    "submitted",
    "received",
    "contact_attempted",
    "follow_up_scheduled",
    "in_progress",
    "completed",
    "cancelled_by_user",
    "closed_by_service",
)


class Organisation(Base):
    __tablename__ = "organisations"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(120))
    kind: Mapped[str] = mapped_column(String(20))  # school | puskesmas
    catchment_puskesmas_id: Mapped[str | None] = mapped_column(
        ForeignKey("organisations.id"), nullable=True
    )
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    __table_args__ = (CheckConstraint("kind in ('school','puskesmas')", name="ck_org_kind"),)


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    handle: Mapped[str] = mapped_column(String(60), unique=True)
    display_name: Mapped[str] = mapped_column(String(80))
    role: Mapped[str] = mapped_column(String(20))
    org_id: Mapped[str | None] = mapped_column(ForeignKey("organisations.id"), nullable=True, index=True)
    # Only an age band is stored (data minimisation) — never a full date of birth.
    age_band: Mapped[str | None] = mapped_column(String(10), nullable=True)
    guardian_status: Mapped[str] = mapped_column(String(20), default="not_required")
    status: Mapped[str] = mapped_column(String(20), default="active")  # active|disabled|deleted
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    org: Mapped[Organisation | None] = relationship()
    __table_args__ = (
        CheckConstraint("role in ('adolescent','counsellor','pkpr','admin')", name="ck_user_role"),
        CheckConstraint(
            "guardian_status in ('not_required','pending','confirmed','refused')",
            name="ck_user_guardian",
        ),
    )


class AuthSession(Base):
    __tablename__ = "auth_sessions"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)


class ConsentVersion(Base):
    __tablename__ = "consent_versions"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    purpose: Mapped[str] = mapped_column(String(30), index=True)
    version: Mapped[int] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True)
    published_by: Mapped[str | None] = mapped_column(String(32), nullable=True)
    published_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class ConsentRecord(Base):
    """Append-only consent evidence. The latest record per purpose is authoritative."""

    __tablename__ = "consent_records"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    purpose: Mapped[str] = mapped_column(String(30))
    version: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20))  # granted|withdrawn|refused
    actor: Mapped[str] = mapped_column(String(30))  # self|guardian_demo|admin_demo
    evidence_ref: Mapped[str | None] = mapped_column(String(120), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    __table_args__ = (Index("ix_consent_user_purpose", "user_id", "purpose", "created_at"),)


class CheckIn(Base):
    __tablename__ = "check_ins"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    timezone: Mapped[str] = mapped_column(String(40), default="Asia/Jakarta")
    schema_version: Mapped[int] = mapped_column(SmallInteger, default=1)
    # Each domain 1..5 or NULL = skipped (explicit missing state).
    sleep: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    mood: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    energy: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    concentration: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    interest: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    social: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    source: Mapped[str] = mapped_column(String(20), default="user_entry")  # user_entry|synthetic_seed
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True)
    client_request_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    __table_args__ = (
        Index("ix_checkin_user_reqid", "user_id", "client_request_id", unique=True),
        *[
            CheckConstraint(f"{c} is null or ({c} between 1 and 5)", name=f"ck_checkin_{c}")
            for c in ("sleep", "mood", "energy", "concentration", "interest", "social")
        ],
    )


class JournalEntry(Base):
    __tablename__ = "journal_entries"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    visibility: Mapped[str] = mapped_column(String(20), default="private")
    source: Mapped[str] = mapped_column(String(20), default="user_entry")  # user_entry|synthetic_seed
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True)


class JournalThemeSuggestion(Base):
    __tablename__ = "journal_theme_suggestions"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    entry_id: Mapped[str] = mapped_column(ForeignKey("journal_entries.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    theme_key: Mapped[str] = mapped_column(String(40))
    evidence_span: Mapped[str] = mapped_column(Text)
    model_key: Mapped[str] = mapped_column(String(40))
    model_version: Mapped[str] = mapped_column(String(40))
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending|accepted|rejected
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class ModelRun(Base):
    """Metadata only — never raw inputs."""

    __tablename__ = "model_runs"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    model_key: Mapped[str] = mapped_column(String(40))
    model_version: Mapped[str] = mapped_column(String(40))
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    status: Mapped[str] = mapped_column(String(30))  # ok|insufficient_history|blocked|unavailable
    gate_reason: Mapped[str | None] = mapped_column(String(60), nullable=True)
    input_meta: Mapped[dict] = mapped_column(JSON, default=dict)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class PatternObservation(Base):
    __tablename__ = "pattern_observations"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    fingerprint: Mapped[str] = mapped_column(String(64))
    model_version: Mapped[str] = mapped_column(String(40))
    window_start: Mapped[datetime] = mapped_column(DateTime)
    window_end: Mapped[datetime] = mapped_column(DateTime)
    dimensions: Mapped[list] = mapped_column(JSON, default=list)
    message: Mapped[str] = mapped_column(Text)
    uncertainty: Mapped[str] = mapped_column(String(20))
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(20), default="shown")  # shown|dismissed|corrected
    user_feedback: Mapped[str | None] = mapped_column(String(30), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    __table_args__ = (Index("ix_obs_user_fp", "user_id", "fingerprint", unique=True),)


class Referral(Base):
    __tablename__ = "referrals"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    requester_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    requester_school_id: Mapped[str | None] = mapped_column(ForeignKey("organisations.id"), nullable=True)
    target_org_id: Mapped[str] = mapped_column(ForeignKey("organisations.id"), index=True)
    recipient_kind: Mapped[str] = mapped_column(String(30))  # school_counsellor|pkpr
    status: Mapped[str] = mapped_column(String(30), default="submitted")
    # Minimal pseudonymous label for staff (e.g. "Siswa DEMO · 18-19"), not the full account.
    requester_label: Mapped[str] = mapped_column(String(80))
    consent_version: Mapped[int] = mapped_column(Integer)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    items: Mapped[list["ReferralSharedItem"]] = relationship(
        cascade="all, delete-orphan", order_by="ReferralSharedItem.position"
    )
    events: Mapped[list["ReferralEvent"]] = relationship(
        cascade="all, delete-orphan", order_by="ReferralEvent.created_at"
    )


class ReferralSharedItem(Base):
    """Snapshot of exactly what the adolescent chose to share."""

    __tablename__ = "referral_shared_items"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    referral_id: Mapped[str] = mapped_column(ForeignKey("referrals.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    item_type: Mapped[str] = mapped_column(String(20))  # message|contact_preference|checkin|journal
    source_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    snapshot: Mapped[dict] = mapped_column(JSON)


class ReferralEvent(Base):
    """Immutable status-transition record."""

    __tablename__ = "referral_events"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    referral_id: Mapped[str] = mapped_column(ForeignKey("referrals.id", ondelete="CASCADE"), index=True)
    actor_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    actor_role: Mapped[str] = mapped_column(String(20))
    from_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    to_status: Mapped[str] = mapped_column(String(30))
    note_category: Mapped[str | None] = mapped_column(String(40), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class AuditEvent(Base):
    """Who did what to which object. Never copies sensitive payloads."""

    __tablename__ = "audit_events"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    actor_id: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    actor_role: Mapped[str | None] = mapped_column(String(20), nullable=True)
    action: Mapped[str] = mapped_column(String(60), index=True)
    object_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    object_ref: Mapped[str | None] = mapped_column(String(64), nullable=True)
    org_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    outcome: Mapped[str] = mapped_column(String(20), default="success")
    detail: Mapped[str | None] = mapped_column(String(200), nullable=True)
    correlation_id: Mapped[str | None] = mapped_column(String(40), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)


class FeatureFlag(Base):
    __tablename__ = "feature_flags"
    key: Mapped[str] = mapped_column(String(60), primary_key=True)
    enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    legal_gated: Mapped[bool] = mapped_column(Boolean, default=False)
    description: Mapped[str] = mapped_column(String(300), default="")
    approval_reference: Mapped[str | None] = mapped_column(String(120), nullable=True)
    approved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    review_date: Mapped[str | None] = mapped_column(String(20), nullable=True)
    updated_by: Mapped[str | None] = mapped_column(String(32), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class PartnerContact(Base):
    __tablename__ = "partner_contacts"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    org_id: Mapped[str | None] = mapped_column(ForeignKey("organisations.id"), nullable=True)
    kind: Mapped[str] = mapped_column(String(30))  # referral_route|urgent_help
    label: Mapped[str] = mapped_column(String(120))
    contact_route: Mapped[str | None] = mapped_column(String(200), nullable=True)
    service_hours: Mapped[str | None] = mapped_column(String(120), nullable=True)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    verified_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class DataRequest(Base):
    __tablename__ = "data_requests"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(32), index=True)  # kept after account deletion
    kind: Mapped[str] = mapped_column(String(20))  # export|deletion
    status: Mapped[str] = mapped_column(String(20), default="requested")  # requested|completed
    result_summary: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class Appointment(Base):
    """Operational meeting request; never contains private journal or clinical content."""
    __tablename__ = "appointments"
    referral_id: Mapped[str] = mapped_column(ForeignKey("referrals.id", ondelete="CASCADE"), primary_key=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime, index=True)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    location: Mapped[str | None] = mapped_column(String(160), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    __table_args__ = (CheckConstraint("status in ('pending','confirmed','declined','cancelled')", name="ck_appointment_status"),)


class StaffProfile(Base):
    """Staff-authored synthetic service profile, separate from adolescent records."""
    __tablename__ = "staff_profiles"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    bio: Mapped[str] = mapped_column(Text)
    location: Mapped[str] = mapped_column(String(160))
    topics: Mapped[list] = mapped_column(JSON, default=list)
    availability: Mapped[list] = mapped_column(JSON, default=list)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
