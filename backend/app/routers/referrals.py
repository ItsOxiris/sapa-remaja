from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import audit, flags
from ..db import get_db
from ..errors import AppError
from ..models import Referral, User
from ..schemas import ReferralIn, ReferralOut, ReferralSummaryOut, StaffEventIn, SupportOptionsOut
from ..security import adolescent_only, rate_limit, staff_only
from ..services import referrals as svc

router = APIRouter(prefix="/api/v1", tags=["referrals"])


def cid(request: Request) -> str | None:
    return getattr(request.state, "correlation_id", None)


@router.get("/support-options", response_model=SupportOptionsOut)
def support_options(db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    return {"options": svc.support_options(db, user),
            "real_delivery_enabled": flags.is_enabled(db, "ALLOW_REAL_REFERRAL_DELIVERY"),
            "notice": svc.delivery_notice(db, user.is_synthetic)}


@router.post("/referrals", response_model=ReferralOut, status_code=201,
             dependencies=[Depends(rate_limit("referral", 10))])
def create(body: ReferralIn, request: Request, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    ref = svc.create_referral(db, user, body, cid(request))
    db.refresh(ref)
    return svc.to_out(db, ref)


@router.get("/referrals", response_model=list[ReferralSummaryOut])
def list_own(db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    rows = db.scalars(select(Referral).where(Referral.requester_id == user.id)
                      .order_by(Referral.created_at.desc())).all()
    return [svc.to_summary(r) for r in rows]


@router.get("/referrals/{referral_id}", response_model=ReferralOut)
def get_own(referral_id: str, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    return svc.to_out(db, svc.own_referral(db, user, referral_id))


@router.post("/referrals/{referral_id}/cancel", response_model=ReferralOut)
def cancel(referral_id: str, request: Request, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    return svc.to_out(db, svc.cancel_referral(db, user, referral_id, cid(request)))


# ---------- staff ----------
@router.get("/staff/referrals", response_model=list[ReferralSummaryOut])
def staff_list(status: str | None = Query(None, pattern="^[a-z_]{3,30}$"), limit: int = Query(50, ge=1, le=100),
               offset: int = Query(0, ge=0), request: Request = None, db: Session = Depends(get_db),
               staff: User = Depends(staff_only)):
    q = select(Referral).where(svc.staff_scope_clause(db, staff))
    if status:
        q = q.where(Referral.status == status)
    rows = db.scalars(q.order_by(Referral.created_at.desc()).limit(limit).offset(offset)).all()
    audit.record(db, staff, "staff.referral.list", object_type="referral", detail=f"count={len(rows)}",
                 correlation_id=cid(request))
    db.commit()
    return [svc.to_summary(r) for r in rows]


@router.get("/staff/referrals/{referral_id}", response_model=ReferralOut)
def staff_detail(referral_id: str, request: Request, db: Session = Depends(get_db),
                 staff: User = Depends(staff_only)):
    r = svc.staff_get(db, staff, referral_id, cid(request), action="staff.referral.view")
    audit.record(db, staff, "staff.referral.view", object_type="referral", object_ref=r.id,
                 org_id=r.target_org_id, correlation_id=cid(request))
    db.commit()
    return svc.to_out(db, r)


@router.post("/staff/referrals/{referral_id}/events", response_model=ReferralOut)
def staff_event(referral_id: str, body: StaffEventIn, request: Request, db: Session = Depends(get_db),
                staff: User = Depends(staff_only)):
    return svc.to_out(db, svc.staff_event(db, staff, referral_id, body, cid(request)))


@router.get("/staff/summary")
def staff_summary(db: Session = Depends(get_db), staff: User = Depends(staff_only)):
    """Aggregate operational counts for the staff member's own scope. Small cells (<5) suppressed."""
    rows = db.scalars(select(Referral.status).where(svc.staff_scope_clause(db, staff))).all()
    counts: dict[str, int] = {}
    for s in rows:
        counts[s] = counts.get(s, 0) + 1
    open_n = sum(v for k, v in counts.items() if k not in ("completed", "cancelled_by_user", "closed_by_service"))
    return {"open": open_n, "total": len(rows),
            "by_status": {k: (v if v >= 5 else "<5") for k, v in counts.items()},
            "notice": "Angka operasional saja. Bukan ukuran kesehatan mental siswa."}


@router.post("/visual-reflection")
def visual_reflection(db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    """MediaPipe experiment endpoint. Disabled: the request body is never read, stored, or logged."""
    if not flags.is_enabled(db, "ALLOW_MEDIAPIPE_VISUAL_REFLECTION"):
        audit.record(db, user, "ai.visual.blocked", outcome="denied", detail="feature_disabled")
        db.commit()
        raise AppError(403, "feature_disabled", "Refleksi visual sedang nonaktif. Kamu tidak perlu foto untuk memakai SAPA.")
    raise AppError(501, "not_implemented", "Belum tersedia.")  # pragma: no cover
