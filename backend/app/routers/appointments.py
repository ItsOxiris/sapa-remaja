"""Synthetic demo only. Appointments are voluntary and linked to an existing referral."""
from datetime import UTC, datetime, timedelta
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select, or_
from sqlalchemy.orm import Session

from .. import audit
from ..config import get_settings
from ..db import get_db
from ..errors import AppError
from ..gates import require_service, service_block_reason
from ..models import Appointment, Organisation, Referral, User, utcnow
from ..security import adolescent_only, staff_only
from ..services import referrals as svc
from ..services import staff_profiles as sp

router = APIRouter(prefix="/api/v1", tags=["appointments"])


class Proposal(BaseModel):
    starts_at: datetime
    confirm_reviewed: bool


class Decision(BaseModel):
    action: Literal["confirm", "decline", "cancel"]
    location: str | None = Field(default=None, max_length=160)


def demo_only(user):
    if not (get_settings().demo_mode and user.is_synthetic):
        raise AppError(403, "feature_disabled", "Penjadwalan belum tersedia di luar prototipe.")


def serialize(db, a, r, staff=False):
    org = db.get(Organisation, r.target_org_id)
    return {"referral_id": r.id, "starts_at": a.starts_at.isoformat() + "Z",
            "status": a.status if r.status in svc.OPEN_STATUSES else "cancelled",
            "location": a.location, "organisation": org.name if org else "",
            "requester_label": r.requester_label if staff else None}


@router.get("/support-profiles")
def profiles(db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    demo_only(user)
    require_service(db, user)
    result = []
    for option in svc.support_options(db, user):
        role = "counsellor" if option["recipient_kind"] == "school_counsellor" else "pkpr"
        members = db.scalars(select(User).where(User.org_id == option["org_id"], User.role == role,
                                  User.status == "active", User.is_synthetic.is_(True))).all()
        result.append({"org_id": option["org_id"], "label": option["label"],
                       "service_hours": option["response_expectation"],
                       "contact_verified": option["contact_verified"],
                       "open_referral_id": option["open_referral_id"],
                       "staff": [sp.data(db, m) for m in members]})
    return result


@router.get("/staff/profile")
def own_profile(db: Session = Depends(get_db), staff: User = Depends(staff_only)):
    demo_only(staff)
    return sp.data(db, staff)


@router.patch("/staff/profile")
def update_profile(body: sp.ProfileIn, db: Session = Depends(get_db), staff: User = Depends(staff_only)):
    demo_only(staff)
    if staff.org_id:
        db.scalar(select(Organisation).where(Organisation.id == staff.org_id).with_for_update())
    sp.save(db, staff, body)
    audit.record(db, staff, "staff.profile.update", object_type="staff_profile", object_ref=staff.id, org_id=staff.org_id)
    db.commit()
    return sp.data(db, staff)


def listed(db, clause, staff=False):
    rows = db.execute(select(Appointment, Referral).join(Referral, Appointment.referral_id == Referral.id)
                      .where(clause, Referral.requester_id.is_not(None), Referral.is_synthetic.is_(True))
                      .order_by(Appointment.starts_at)).all()
    return [serialize(db, a, r, staff) for a, r in rows]


@router.get("/appointments")
def own_list(db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    demo_only(user)
    require_service(db, user)
    return listed(db, Referral.requester_id == user.id)


@router.get("/staff/appointments")
def staff_list(db: Session = Depends(get_db), staff: User = Depends(staff_only)):
    demo_only(staff)
    rows = listed(db, svc.staff_scope_clause(db, staff), True)
    audit.record(db, staff, "staff.appointment.list", object_type="appointment", detail=f"count={len(rows)}")
    db.commit()
    return rows


@router.post("/referrals/{referral_id}/appointment")
def propose(referral_id: str, body: Proposal, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    demo_only(user)
    require_service(db, user)
    r = svc.own_referral(db, user, referral_id)
    if r.status not in svc.OPEN_STATUSES or not r.is_synthetic:
        raise AppError(409, "closed", "Permintaan dukungan tidak aktif.")
    if not body.confirm_reviewed or body.starts_at.tzinfo is None:
        raise AppError(422, "review_required", "Tinjau jadwal dan setujui berbagi waktu pertemuan.")
    start = body.starts_at.astimezone(UTC).replace(tzinfo=None)
    if start <= utcnow() or start > utcnow() + timedelta(days=90) or start.minute not in (0, 30) or start.second or start.microsecond:
        raise AppError(422, "invalid_time", "Pilih waktu mendatang dalam 90 hari, pada menit 00 atau 30.")
    # Serialize writes for the same service; confirmation also checks conflicts.
    db.scalar(select(Organisation).where(Organisation.id == r.target_org_id).with_for_update())
    role = "counsellor" if r.recipient_kind == "school_counsellor" else "pkpr"
    members = db.scalars(select(User).where(User.org_id == r.target_org_id, User.role == role,
                         User.status == "active", User.is_synthetic.is_(True))).all()
    if not any(sp.available(db, m, start) for m in members):
        raise AppError(422, "outside_hours", "Pilih waktu dalam jam layanan yang tercantum di profil petugas.")
    a = db.get(Appointment, r.id)
    if a is None:
        a = Appointment(referral_id=r.id, starts_at=start, status="pending")
        db.add(a)
    else:
        a.starts_at, a.status, a.location, a.updated_at = start, "pending", None, utcnow()
    audit.record(db, user, "appointment.propose", object_type="appointment", object_ref=r.id, org_id=r.target_org_id)
    db.commit()
    return serialize(db, a, r)


@router.post("/referrals/{referral_id}/appointment/cancel")
def cancel(referral_id: str, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    demo_only(user)
    r = svc.own_referral(db, user, referral_id)
    db.scalar(select(Organisation).where(Organisation.id == r.target_org_id).with_for_update())
    a = db.get(Appointment, r.id)
    if a is None or a.status not in ("pending", "confirmed") or a.starts_at <= utcnow():
        raise AppError(409, "not_cancellable", "Tidak ada jadwal mendatang yang dapat dibatalkan.")
    a.status, a.updated_at = "cancelled", utcnow()
    audit.record(db, user, "appointment.cancel", object_type="appointment", object_ref=r.id, org_id=r.target_org_id)
    db.commit()
    return serialize(db, a, r)


@router.post("/staff/referrals/{referral_id}/appointment")
def decide(referral_id: str, body: Decision, db: Session = Depends(get_db), staff: User = Depends(staff_only)):
    demo_only(staff)
    r = svc.staff_get(db, staff, referral_id, None, action="staff.appointment.update")
    db.scalar(select(Organisation).where(Organisation.id == r.target_org_id).with_for_update())
    a = db.get(Appointment, r.id)
    requester = db.get(User, r.requester_id) if r.requester_id else None
    if not a or not requester or not r.is_synthetic or not requester.is_synthetic or r.status not in svc.OPEN_STATUSES:
        raise AppError(409, "closed", "Tidak ada permintaan jadwal aktif.")
    if body.action == "confirm":
        if service_block_reason(db, requester) or requester.status != "active" or a.status != "pending" or a.starts_at <= utcnow() or not (body.location or "").strip():
            raise AppError(409, "invalid_appointment", "Jadwal tidak dapat dikonfirmasi; periksa waktu, lokasi, dan status.")
        if not sp.available(db, staff, a.starts_at):
            raise AppError(409, "outside_hours", "Waktu di luar ketersediaan Anda. Minta usulan baru.")
        conflict = db.scalar(select(Appointment.referral_id).join(Referral, Appointment.referral_id == Referral.id)
            .where(Appointment.referral_id != r.id, Appointment.status == "confirmed",
                   Referral.status.in_(svc.OPEN_STATUSES), Appointment.starts_at == a.starts_at,
                   or_(Referral.target_org_id == r.target_org_id, Referral.requester_id == r.requester_id)).limit(1))
        if conflict:
            raise AppError(409, "slot_taken", "Waktu ini sudah terisi. Minta remaja mengajukan waktu lain.")
        a.status, a.location = "confirmed", body.location.strip()
    elif body.action == "decline" and a.status == "pending":
        a.status = "declined"
    elif body.action == "cancel" and a.status in ("pending", "confirmed"):
        a.status = "cancelled"
    else:
        raise AppError(409, "invalid_transition", "Tindakan tidak tersedia untuk status jadwal ini.")
    a.updated_at = utcnow()
    audit.record(db, staff, "staff.appointment.update", object_type="appointment", object_ref=r.id,
                 org_id=r.target_org_id, detail=body.action)
    db.commit()
    return serialize(db, a, r, True)
