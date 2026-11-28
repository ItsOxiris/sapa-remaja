"""Typed request/response contracts. Mirrored in web/lib/types.ts."""
from datetime import UTC, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer, StringConstraints


def _ser(d: datetime) -> str:
    return d.replace(tzinfo=UTC).isoformat().replace("+00:00", "Z")


UTCDateTime = Annotated[datetime, PlainSerializer(_ser, return_type=str)]
Score = Annotated[int, Field(ge=1, le=5)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
Purpose = Literal["service", "checkins", "journal_storage", "journal_nlp", "visual_processing", "referral_sharing"]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- auth / me ----------
class DemoSessionIn(BaseModel):
    account: Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{3,40}$")]


class OrgOut(ORM):
    id: str
    name: str
    kind: str
    is_synthetic: bool


class ConsentStateOut(BaseModel):
    purpose: Purpose
    state: str
    current_version: int | None
    text: str | None
    required: bool


class CapabilitiesOut(BaseModel):
    service: bool
    service_block_reason: str | None
    checkins: bool
    journal: bool
    journal_nlp: str  # allowed_simulated | allowed | <block reason>
    pattern_reflection: str
    visual_reflection: str
    referral: bool


class MeOut(BaseModel):
    id: str
    display_name: str
    role: str
    age_band: str | None
    guardian_status: str
    is_synthetic: bool
    demo_mode: bool
    org: OrgOut | None
    capabilities: CapabilitiesOut | None = None


class ConsentChangeIn(BaseModel):
    purpose: Purpose
    action: Literal["grant", "withdraw"]


# ---------- check-ins ----------
class CheckInIn(BaseModel):
    sleep: Score | None = None
    mood: Score | None = None
    energy: Score | None = None
    concentration: Score | None = None
    interest: Score | None = None
    social: Score | None = None
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] | None = None
    client_request_id: Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]{8,64}$")] | None = None


class CheckInPatch(BaseModel):
    sleep: Score | None = None
    mood: Score | None = None
    energy: Score | None = None
    concentration: Score | None = None
    interest: Score | None = None
    social: Score | None = None
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] | None = None


class CheckInOut(ORM):
    id: str
    created_at: UTCDateTime
    schema_version: int
    sleep: int | None
    mood: int | None
    energy: int | None
    concentration: int | None
    interest: int | None
    social: int | None
    note: str | None
    source: str
    is_synthetic: bool


class TodayCheckInOut(BaseModel):
    checkin: CheckInOut | None
    next_available_at: UTCDateTime


# ---------- journal ----------
JournalText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]


class JournalIn(BaseModel):
    content: JournalText


class ThemeOut(ORM):
    id: str
    theme_key: str
    theme_label: str = ""
    evidence_span: str
    model_key: str
    model_version: str
    is_simulated: bool
    status: str


class JournalOut(ORM):
    id: str
    content: str
    created_at: UTCDateTime
    updated_at: UTCDateTime
    visibility: str
    is_synthetic: bool
    themes: list[ThemeOut] = []


class ThemeAnalysisOut(BaseModel):
    status: str  # ok | unavailable
    is_simulated: bool
    message: str
    themes: list[ThemeOut]


class ThemeDecisionIn(BaseModel):
    status: Literal["accepted", "rejected"]


# ---------- timeline / reflections ----------
class TimelineItem(BaseModel):
    kind: Literal["checkin", "journal"]
    id: str
    created_at: UTCDateTime
    origin: Literal["user_entry", "synthetic_seed"]
    checkin: CheckInOut | None = None
    journal_preview: str | None = None


class TimelineOut(BaseModel):
    items: list[TimelineItem]
    total: int
    limit: int
    offset: int


class ObservationOut(ORM):
    id: str
    model_version: str
    window_start: UTCDateTime
    window_end: UTCDateTime
    dimensions: list
    message: str
    uncertainty: str
    is_simulated: bool
    status: str
    user_feedback: str | None


class ReflectionsOut(BaseModel):
    status: str  # ok | no_notable_change | insufficient_history | blocked | unavailable
    reason: str | None
    message: str
    is_simulated: bool
    observations: list[ObservationOut]
    history: dict


class ObservationFeedbackIn(BaseModel):
    action: Literal["dismiss", "matches", "does_not_match"]


# ---------- referrals ----------
class SupportOptionOut(BaseModel):
    org_id: str
    recipient_kind: str
    label: str
    description: str
    is_synthetic: bool
    contact_verified: bool
    response_expectation: str | None
    open_referral_id: str | None = None


class SupportOptionsOut(BaseModel):
    options: list[SupportOptionOut]
    real_delivery_enabled: bool
    notice: str


class ReferralIn(BaseModel):
    target_org_id: Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{32}$")]
    message: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] | None = None
    contact_preference: Literal["di_sekolah", "di_puskesmas", "lewat_aplikasi", "belum_tahu"] = "belum_tahu"
    checkin_ids: list[Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{32}$")]] = Field(default=[], max_length=10)
    journal_ids: list[Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{32}$")]] = Field(default=[], max_length=5)
    confirm_reviewed: bool


class SharedItemOut(ORM):
    item_type: str
    snapshot: dict


class ReferralEventOut(ORM):
    actor_role: str
    from_status: str | None
    to_status: str
    note_category: str | None
    created_at: UTCDateTime


class ReferralOut(ORM):
    id: str
    status: str
    status_label: str = ""
    status_explanation: str = ""
    recipient_kind: str
    target_org_name: str = ""
    requester_label: str
    is_synthetic: bool
    created_at: UTCDateTime
    updated_at: UTCDateTime
    consent_version: int
    items: list[SharedItemOut]
    events: list[ReferralEventOut]
    delivery_notice: str = ""


class ReferralSummaryOut(BaseModel):
    id: str
    status: str
    status_label: str
    recipient_kind: str
    requester_label: str
    is_synthetic: bool
    created_at: UTCDateTime
    item_count: int


class StaffEventIn(BaseModel):
    to_status: Literal["received", "contact_attempted", "follow_up_scheduled", "in_progress", "completed",
                       "closed_by_service"]
    note_category: Literal["diterima", "dihubungi_lewat_sekolah", "dihubungi_lewat_aplikasi",
                           "pertemuan_dijadwalkan", "pertemuan_berlangsung", "tidak_dapat_dihubungi",
                           "selesai_sesuai_prosedur", "dialihkan_ke_layanan_lain"] | None = None


# ---------- privacy ----------
class DataRequestOut(ORM):
    id: str
    kind: str
    status: str
    result_summary: dict
    created_at: UTCDateTime
    completed_at: UTCDateTime | None


# ---------- admin ----------
class FlagOut(ORM):
    key: str
    enabled: bool
    effective: bool = False
    legal_gated: bool
    hard_locked: bool = False
    description: str
    approval_reference: str | None
    approved_by: str | None
    review_date: str | None
    updated_at: UTCDateTime


class FlagPatchIn(BaseModel):
    enabled: bool
    approval_reference: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] | None = None
    approved_by: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] | None = None
    review_date: Annotated[str, StringConstraints(pattern=r"^\d{4}-\d{2}-\d{2}$")] | None = None


class OrgIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=120)]
    kind: Literal["school", "puskesmas"]
    catchment_puskesmas_id: Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{32}$")] | None = None


class AdminOrgOut(ORM):
    id: str
    name: str
    kind: str
    catchment_puskesmas_id: str | None
    active: bool
    is_synthetic: bool


class StaffOut(ORM):
    id: str
    handle: str
    display_name: str
    role: str
    org_id: str | None
    status: str
    is_synthetic: bool


class StaffInviteIn(BaseModel):
    handle: Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{3,40}$")]
    display_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=80)]
    role: Literal["counsellor", "pkpr"]
    org_id: Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{32}$")]


class StaffStatusIn(BaseModel):
    status: Literal["active", "disabled"]


class AuditOut(ORM):
    id: str
    actor_id: str | None
    actor_role: str | None
    action: str
    object_type: str | None
    object_ref: str | None
    org_id: str | None
    outcome: str
    detail: str | None
    created_at: UTCDateTime


class ConsentVersionOut(ORM):
    id: str
    purpose: str
    version: int
    text: str
    is_current: bool
    published_at: UTCDateTime


class ConsentVersionIn(BaseModel):
    purpose: Purpose
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=4000)]


class PartnerContactOut(ORM):
    id: str
    org_id: str | None
    kind: str
    label: str
    contact_route: str | None
    service_hours: str | None
    verified: bool
    verified_by: str | None
    verified_at: UTCDateTime | None


class PartnerContactIn(BaseModel):
    org_id: Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{32}$")] | None = None
    kind: Literal["referral_route", "urgent_help"]
    label: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
    contact_route: Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)] | None = None
    service_hours: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] | None = None
    verified_by: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] | None = None


class GuardianDemoIn(BaseModel):
    status: Literal["pending", "confirmed", "refused"]
