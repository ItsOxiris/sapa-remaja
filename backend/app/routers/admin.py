"""Admin configuration. Admins have NO default access to journal text, check-ins, or share packets."""
from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from .. import audit, flags
from ..db import get_db
from ..errors import AppError, not_found
from ..models import (
    AuditEvent,
    CheckIn,
    ConsentVersion,
    FeatureFlag,
    Organisation,
    PartnerContact,
    Referral,
    User,
    utcnow,
)
from ..schemas import (
    AdminOrgOut,
    AuditOut,
    ConsentVersionIn,
    ConsentVersionOut,
    FlagOut,
    FlagPatchIn,
    GuardianDemoIn,
    OrgIn,
    PartnerContactIn,
    PartnerContactOut,
    StaffInviteIn,
    StaffOut,
    StaffStatusIn,
)
from ..security import admin_only, revoke_all_sessions
from ..services.referrals import lock_requester
from ..services.staff_profiles import lock_service

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


def cid(request: Request) -> str | None:
    return getattr(request.state, "correlation_id", None)


def _flag_out(db: Session, f: FeatureFlag) -> dict:
    return FlagOut.model_validate(f).model_copy(update={
        "effective": flags.is_enabled(db, f.key), "hard_locked": flags.is_hard_locked(f.key)})


@router.get("/feature-flags", response_model=list[FlagOut])
def list_flags(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return [_flag_out(db, f) for f in db.scalars(select(FeatureFlag).order_by(FeatureFlag.key))]


@router.patch("/feature-flags/{key}", response_model=FlagOut)
def patch_flag(key: str, body: FlagPatchIn, request: Request, db: Session = Depends(get_db),
               admin: User = Depends(admin_only)):
    try:
        f = flags.update_flag(db, key, enabled=body.enabled, actor_id=admin.id,
                              approval_reference=body.approval_reference, approved_by=body.approved_by,
                              review_date=body.review_date)
    except AppError as e:
        db.rollback()
        audit.record(db, admin, "admin.flag.update", object_type="flag", object_ref=key, outcome="denied",
                     detail=e.code, correlation_id=cid(request))
        db.commit()
        raise
    audit.record(db, admin, "admin.flag.update", object_type="flag", object_ref=key,
                 detail=f"enabled={body.enabled};ref={body.approval_reference or '-'}", correlation_id=cid(request))
    db.commit()
    return _flag_out(db, f)


@router.get("/organisations", response_model=list[AdminOrgOut])
def list_orgs(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return db.scalars(select(Organisation).order_by(Organisation.kind, Organisation.name)).all()


@router.post("/organisations", response_model=AdminOrgOut, status_code=201)
def create_org(body: OrgIn, request: Request, db: Session = Depends(get_db), admin: User = Depends(admin_only)):
    if body.kind == "school" and body.catchment_puskesmas_id:
        p = db.get(Organisation, body.catchment_puskesmas_id)
        if p is None or p.kind != "puskesmas":
            raise AppError(422, "invalid_catchment", "Puskesmas wilayah tidak valid.")
    o = Organisation(name=body.name, kind=body.kind, is_synthetic=True,
                     catchment_puskesmas_id=body.catchment_puskesmas_id if body.kind == "school" else None)
    db.add(o)
    db.flush()
    audit.record(db, admin, "admin.org.create", object_type="organisation", object_ref=o.id,
                 correlation_id=cid(request))
    db.commit()
    return o


@router.get("/staff", response_model=list[StaffOut])
def list_staff(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return db.scalars(select(User).where(User.role.in_(("counsellor", "pkpr", "admin"))).order_by(User.role)).all()


@router.post("/staff/invitations", response_model=StaffOut, status_code=201)
def invite_staff(body: StaffInviteIn, request: Request, db: Session = Depends(get_db),
                 admin: User = Depends(admin_only)):
    org = db.get(Organisation, body.org_id)
    expected = "school" if body.role == "counsellor" else "puskesmas"
    if org is None or org.kind != expected:
        raise AppError(422, "invalid_org", "Organisasi tidak sesuai dengan peran.")
    if db.scalar(select(User).where(User.handle == body.handle)):
        raise AppError(409, "duplicate", "Handle sudah dipakai.")
    u = User(handle=body.handle, display_name=body.display_name, role=body.role, org_id=org.id,
             is_synthetic=True)
    db.add(u)
    db.flush()
    audit.record(db, admin, "admin.staff.invite", object_type="user", object_ref=u.id, org_id=org.id,
                 detail=body.role, correlation_id=cid(request))
    db.commit()
    return u


@router.patch("/staff/{user_id}", response_model=StaffOut)
def set_staff_status(user_id: str, body: StaffStatusIn, request: Request, db: Session = Depends(get_db),
                     admin: User = Depends(admin_only)):
    u = db.get(User, user_id)
    if u is None or u.role not in ("counsellor", "pkpr"):
        raise not_found()
    if u.org_id:
        lock_service(db, u.org_id)
        db.refresh(u)
    u.status = body.status
    if body.status == "disabled":
        revoke_all_sessions(db, u.id)
    audit.record(db, admin, "admin.staff.status", object_type="user", object_ref=u.id, detail=body.status,
                 correlation_id=cid(request))
    db.commit()
    return u


@router.get("/audit-events", response_model=list[AuditOut])
def audit_events(action: str | None = Query(None, max_length=60), limit: int = Query(100, ge=1, le=500),
                 offset: int = Query(0, ge=0), db: Session = Depends(get_db), _: User = Depends(admin_only)):
    q = select(AuditEvent)
    if action:
        q = q.where(AuditEvent.action.startswith(action))
    return db.scalars(q.order_by(AuditEvent.created_at.desc()).limit(limit).offset(offset)).all()


@router.get("/consent-versions", response_model=list[ConsentVersionOut])
def consent_versions(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return db.scalars(select(ConsentVersion).order_by(ConsentVersion.purpose, ConsentVersion.version.desc())).all()


@router.post("/consent-versions", response_model=ConsentVersionOut, status_code=201)
def publish_consent_version(body: ConsentVersionIn, request: Request, db: Session = Depends(get_db),
                            admin: User = Depends(admin_only)):
    latest = db.scalar(select(func.max(ConsentVersion.version)).where(ConsentVersion.purpose == body.purpose)) or 0
    db.execute(update(ConsentVersion).where(ConsentVersion.purpose == body.purpose).values(is_current=False))
    cv = ConsentVersion(purpose=body.purpose, version=latest + 1, text=body.text, is_current=True,
                        published_by=admin.id)
    db.add(cv)
    db.flush()
    audit.record(db, admin, "admin.consent.publish", object_type="consent_version", object_ref=cv.id,
                 detail=f"{body.purpose} v{cv.version}", correlation_id=cid(request))
    db.commit()
    return cv


@router.get("/partner-contacts", response_model=list[PartnerContactOut])
def partner_contacts(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return db.scalars(select(PartnerContact)).all()


@router.post("/partner-contacts", response_model=PartnerContactOut, status_code=201)
def add_partner_contact(body: PartnerContactIn, request: Request, db: Session = Depends(get_db),
                        admin: User = Depends(admin_only)):
    verified = bool(body.verified_by and body.contact_route)
    pc = PartnerContact(org_id=body.org_id, kind=body.kind, label=body.label, contact_route=body.contact_route,
                        service_hours=body.service_hours if verified else None, verified=verified,
                        verified_by=body.verified_by if verified else None,
                        verified_at=utcnow() if verified else None)
    db.add(pc)
    db.flush()
    audit.record(db, admin, "admin.contact.create", object_type="partner_contact", object_ref=pc.id,
                 detail=f"verified={verified}", correlation_id=cid(request))
    db.commit()
    return pc


@router.post("/demo/guardian-status/{user_id}")
def demo_guardian_status(user_id: str, body: GuardianDemoIn, request: Request, db: Session = Depends(get_db),
                         admin: User = Depends(admin_only)):
    """DEMO stand-in for the (not yet approved) verified guardian workflow. Synthetic accounts only."""
    u = lock_requester(db, user_id)
    if u is None or u.role != "adolescent" or not u.is_synthetic or u.age_band not in ("15-16", "17"):
        raise not_found()
    u.guardian_status = body.status
    audit.record(db, admin, "admin.demo.guardian_status", object_type="user", object_ref=u.id, detail=body.status,
                 correlation_id=cid(request))
    db.commit()
    return {"id": u.id, "guardian_status": u.guardian_status}


@router.get("/demo/adolescents")
def demo_adolescents(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    """Identity/consent metadata only — no wellbeing content."""
    return [{"id": u.id, "display_name": u.display_name, "age_band": u.age_band,
             "guardian_status": u.guardian_status, "status": u.status}
            for u in db.scalars(select(User).where(User.role == "adolescent", User.is_synthetic.is_(True)))]


@router.get("/metrics")
def metrics(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    """Prototype operational metrics; small cells suppressed; no per-school ranking."""
    def sup(n: int):
        return n if n >= 5 else "<5"
    checkins = db.scalar(select(func.count()).select_from(CheckIn)) or 0
    refs = db.scalar(select(func.count()).select_from(Referral)) or 0
    blocked = db.scalar(select(func.count()).select_from(AuditEvent).where(
        AuditEvent.action.in_(("ai.pattern.blocked", "ai.journal_nlp.blocked", "ai.visual.blocked")))) or 0
    return {"synthetic_checkins": sup(checkins), "referrals": sup(refs), "gated_ai_attempts_blocked": sup(blocked),
            "notice": "Keterlibatan aplikasi bukan ukuran kesejahteraan siswa."}
