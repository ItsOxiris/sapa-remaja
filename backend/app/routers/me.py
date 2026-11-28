from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import audit
from ..config import get_settings
from ..db import get_db
from ..errors import AppError
from ..models import DataRequest, User
from ..schemas import ConsentChangeIn, ConsentStateOut, DataRequestOut, DemoSessionIn, MeOut
from ..security import create_session, current_user, rate_limit, revoke_session
from ..services import privacy

router = APIRouter(prefix="/api/v1", tags=["auth & me"])


def cid(request: Request) -> str | None:
    return getattr(request.state, "correlation_id", None)


def me_payload(db: Session, user: User) -> dict:
    return {"id": user.id, "display_name": user.display_name, "role": user.role, "age_band": user.age_band,
            "guardian_status": user.guardian_status, "is_synthetic": user.is_synthetic,
            "demo_mode": get_settings().demo_mode, "org": user.org,
            "capabilities": privacy.capabilities(db, user) if user.role == "adolescent" else None}


@router.post("/auth/demo-session", response_model=MeOut, dependencies=[Depends(rate_limit("login", 20))])
def demo_session(body: DemoSessionIn, request: Request, response: Response, db: Session = Depends(get_db)):
    if not get_settings().demo_mode:
        raise AppError(404, "not_found", "Tidak tersedia.")
    if request.headers.get("x-sapa-csrf") != "1":
        raise AppError(403, "csrf_failed", "Permintaan ditolak.")
    user = db.scalar(select(User).where(User.handle == body.account, User.is_synthetic.is_(True)))
    if user is None or user.status != "active":
        audit.record(db, None, "auth.demo_login", outcome="denied", detail="unknown_or_inactive",
                     correlation_id=cid(request))
        db.commit()
        raise AppError(401, "unauthenticated", "Akun demo tidak ditemukan atau nonaktif.")
    create_session(db, user, response)
    audit.record(db, user, "auth.demo_login", object_type="user", object_ref=user.id, correlation_id=cid(request))
    db.commit()
    return me_payload(db, user)


@router.post("/auth/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db),
           user: User = Depends(current_user)):
    revoke_session(db, request, response)
    audit.record(db, user, "auth.logout", correlation_id=cid(request))
    db.commit()
    response.status_code = 204
    return response


@router.get("/me", response_model=MeOut)
def me(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return me_payload(db, user)


@router.get("/me/consents", response_model=list[ConsentStateOut])
def my_consents(db: Session = Depends(get_db), user: User = Depends(current_user)):
    if user.role != "adolescent":
        return []
    return privacy.consent_overview(db, user)


@router.post("/me/consents")
def grant_consent(body: ConsentChangeIn, request: Request, db: Session = Depends(get_db),
                  user: User = Depends(current_user)):
    if user.role != "adolescent":
        raise AppError(403, "forbidden", "Tidak berlaku untuk peran ini.")
    return privacy.change_consent(db, user, body.purpose, "grant" if body.action == "grant" else "withdraw",
                                  cid(request))


@router.post("/me/consents/withdraw")
def withdraw_consent(body: ConsentChangeIn, request: Request, db: Session = Depends(get_db),
                     user: User = Depends(current_user)):
    if user.role != "adolescent":
        raise AppError(403, "forbidden", "Tidak berlaku untuk peran ini.")
    return privacy.change_consent(db, user, body.purpose, "withdraw", cid(request))


@router.post("/me/data-export-requests", dependencies=[Depends(rate_limit("export", 5))])
def export(request: Request, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if user.role != "adolescent":
        raise AppError(403, "forbidden", "Tidak berlaku untuk peran ini.")
    return privacy.export_data(db, user, cid(request))


@router.post("/me/deletion-requests", response_model=DataRequestOut, dependencies=[Depends(rate_limit("delete", 5))])
def deletion(request: Request, response: Response, db: Session = Depends(get_db),
             user: User = Depends(current_user)):
    if user.role != "adolescent":
        raise AppError(403, "forbidden", "Tidak berlaku untuk peran ini.")
    req = privacy.request_deletion(db, user, cid(request))
    response.delete_cookie("sapa_session", path="/")
    return req


@router.get("/me/data-requests", response_model=list[DataRequestOut])
def my_requests(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return db.scalars(select(DataRequest).where(DataRequest.user_id == user.id)
                      .order_by(DataRequest.created_at.desc())).all()
