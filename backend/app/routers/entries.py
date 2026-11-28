"""Check-ins, journal, timeline, reflections — always scoped to the authenticated adolescent."""
from datetime import timedelta

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import audit
from ..config import get_settings
from ..db import get_db
from ..errors import AppError, not_found
from ..gates import require_purpose, require_service
from ..ml.themes import THEME_TAXONOMY
from ..models import CheckIn, JournalEntry, JournalThemeSuggestion, PatternObservation, User, utcnow
from ..schemas import (
    CheckInIn,
    CheckInOut,
    CheckInPatch,
    JournalIn,
    JournalOut,
    ObservationFeedbackIn,
    ObservationOut,
    ReflectionsOut,
    ThemeAnalysisOut,
    ThemeDecisionIn,
    ThemeOut,
    TimelineOut,
    TodayCheckInOut,
)
from ..security import adolescent_only
from ..services import ai

router = APIRouter(prefix="/api/v1", tags=["self-reflection"])


def cid(request: Request) -> str | None:
    return getattr(request.state, "correlation_id", None)


def _own(db: Session, model, obj_id: str, user: User):
    obj = db.get(model, obj_id)
    if obj is None or obj.user_id != user.id:
        raise not_found()
    return obj


# ---------- check-ins ----------
def local_day_bounds() -> tuple:
    """Start/end of the user's local calendar day (WIB), as naive UTC datetimes."""
    offset = timedelta(hours=get_settings().local_utc_offset_hours)
    local_now = utcnow() + offset
    start_local = local_now.replace(hour=0, minute=0, second=0, microsecond=0)
    return start_local - offset, start_local - offset + timedelta(days=1)


def todays_checkin(db: Session, user: User) -> CheckIn | None:
    start, end = local_day_bounds()
    return db.scalar(select(CheckIn).where(CheckIn.user_id == user.id, CheckIn.created_at >= start,
                                           CheckIn.created_at < end).order_by(CheckIn.created_at.desc()).limit(1))


@router.get("/check-ins/today", response_model=TodayCheckInOut)
def get_today(db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    _, end = local_day_bounds()
    return {"checkin": todays_checkin(db, user), "next_available_at": end}


@router.post("/check-ins", response_model=CheckInOut, status_code=201)
def create_checkin(body: CheckInIn, request: Request, response: Response, db: Session = Depends(get_db),
                   user: User = Depends(adolescent_only)):
    require_purpose(db, user, "checkins")
    if all(getattr(body, d) is None for d in ("sleep", "mood", "energy", "concentration", "interest", "social")):
        raise AppError(422, "empty_checkin", "Jawab minimal satu pertanyaan untuk menyimpan check-in.")
    if body.client_request_id:  # idempotent retry: return the existing record
        existing = db.scalar(select(CheckIn).where(CheckIn.user_id == user.id,
                                                   CheckIn.client_request_id == body.client_request_id))
        if existing:
            response.status_code = 200
            return existing
    # One check-in per local day. Users edit today's entry instead (no pressure, no streaks).
    if todays_checkin(db, user) is not None:
        raise AppError(409, "already_checked_in_today",
                       "Kamu sudah check-in hari ini. Kamu bisa mengubahnya, atau check-in lagi besok.")
    c = CheckIn(user_id=user.id, source="user_entry", is_synthetic=user.is_synthetic, **body.model_dump())
    db.add(c)
    audit.record(db, user, "checkin.create", object_type="checkin", correlation_id=cid(request))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise AppError(409, "duplicate", "Check-in ini sudah tersimpan.")
    return c


@router.get("/check-ins", response_model=list[CheckInOut])
def list_checkins(limit: int = Query(30, ge=1, le=100), offset: int = Query(0, ge=0),
                  db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    return db.scalars(select(CheckIn).where(CheckIn.user_id == user.id).order_by(CheckIn.created_at.desc())
                      .limit(limit).offset(offset)).all()


@router.get("/check-ins/{checkin_id}", response_model=CheckInOut)
def get_checkin(checkin_id: str, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    return _own(db, CheckIn, checkin_id, user)


@router.patch("/check-ins/{checkin_id}", response_model=CheckInOut)
def patch_checkin(checkin_id: str, body: CheckInPatch, request: Request, db: Session = Depends(get_db),
                  user: User = Depends(adolescent_only)):
    c = _own(db, CheckIn, checkin_id, user)
    require_purpose(db, user, "checkins")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(c, k, v)
    audit.record(db, user, "checkin.update", object_type="checkin", object_ref=c.id, correlation_id=cid(request))
    db.commit()
    return c


@router.delete("/check-ins/{checkin_id}", status_code=204)
def delete_checkin(checkin_id: str, request: Request, db: Session = Depends(get_db),
                   user: User = Depends(adolescent_only)):
    c = _own(db, CheckIn, checkin_id, user)
    db.delete(c)
    audit.record(db, user, "checkin.delete", object_type="checkin", object_ref=checkin_id, correlation_id=cid(request))
    db.commit()
    return Response(status_code=204)


# ---------- journal ----------
def _journal_out(db: Session, j: JournalEntry) -> dict:
    themes = db.scalars(select(JournalThemeSuggestion).where(JournalThemeSuggestion.entry_id == j.id)).all()
    return {"id": j.id, "content": j.content, "created_at": j.created_at, "updated_at": j.updated_at,
            "visibility": j.visibility, "is_synthetic": j.is_synthetic,
            "themes": [_theme_out(t) for t in themes]}


def _theme_out(t: JournalThemeSuggestion) -> dict:
    return ThemeOut.model_validate(t).model_copy(update={"theme_label": THEME_TAXONOMY.get(t.theme_key, t.theme_key)})


@router.post("/journal-entries", response_model=JournalOut, status_code=201)
def create_journal(body: JournalIn, request: Request, db: Session = Depends(get_db),
                   user: User = Depends(adolescent_only)):
    require_purpose(db, user, "journal_storage")
    j = JournalEntry(user_id=user.id, content=body.content, is_synthetic=user.is_synthetic)
    db.add(j)
    audit.record(db, user, "journal.create", object_type="journal", correlation_id=cid(request))
    db.commit()
    return _journal_out(db, j)


@router.get("/journal-entries", response_model=list[JournalOut])
def list_journal(limit: int = Query(30, ge=1, le=100), offset: int = Query(0, ge=0),
                 db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    rows = db.scalars(select(JournalEntry).where(JournalEntry.user_id == user.id)
                      .order_by(JournalEntry.created_at.desc()).limit(limit).offset(offset)).all()
    return [_journal_out(db, j) for j in rows]


@router.get("/journal-entries/{entry_id}", response_model=JournalOut)
def get_journal(entry_id: str, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    return _journal_out(db, _own(db, JournalEntry, entry_id, user))


@router.patch("/journal-entries/{entry_id}", response_model=JournalOut)
def patch_journal(entry_id: str, body: JournalIn, request: Request, db: Session = Depends(get_db),
                  user: User = Depends(adolescent_only)):
    j = _own(db, JournalEntry, entry_id, user)
    require_service(db, user)
    j.content, j.updated_at = body.content, utcnow()
    # Old machine suggestions may no longer match the edited text.
    for t in db.scalars(select(JournalThemeSuggestion).where(JournalThemeSuggestion.entry_id == j.id)):
        db.delete(t)
    audit.record(db, user, "journal.update", object_type="journal", object_ref=j.id, correlation_id=cid(request))
    db.commit()
    return _journal_out(db, j)


@router.delete("/journal-entries/{entry_id}", status_code=204)
def delete_journal(entry_id: str, request: Request, db: Session = Depends(get_db),
                   user: User = Depends(adolescent_only)):
    j = _own(db, JournalEntry, entry_id, user)
    db.delete(j)
    audit.record(db, user, "journal.delete", object_type="journal", object_ref=entry_id, correlation_id=cid(request))
    db.commit()
    return Response(status_code=204)


@router.post("/journal-entries/{entry_id}/theme-analysis", response_model=ThemeAnalysisOut)
def analyse_journal(entry_id: str, request: Request, db: Session = Depends(get_db),
                    user: User = Depends(adolescent_only)):
    j = _own(db, JournalEntry, entry_id, user)
    res = ai.theme_analysis(db, user, j, cid(request))
    res["themes"] = [_theme_out(t) for t in res["themes"]]
    return res


@router.patch("/journal-themes/{theme_id}", response_model=ThemeOut)
def decide_theme(theme_id: str, body: ThemeDecisionIn, db: Session = Depends(get_db),
                 user: User = Depends(adolescent_only)):
    t = _own(db, JournalThemeSuggestion, theme_id, user)
    t.status = body.status
    db.commit()
    return _theme_out(t)


@router.delete("/journal-themes/{theme_id}", status_code=204)
def delete_theme(theme_id: str, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    db.delete(_own(db, JournalThemeSuggestion, theme_id, user))
    db.commit()
    return Response(status_code=204)


# ---------- timeline & reflections ----------
@router.get("/timeline", response_model=TimelineOut)
def timeline(kind: str = Query("all", pattern="^(all|checkin|journal)$"), limit: int = Query(20, ge=1, le=100),
             offset: int = Query(0, ge=0), db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    items = []
    if kind in ("all", "checkin"):
        for c in db.scalars(select(CheckIn).where(CheckIn.user_id == user.id)):
            items.append({"kind": "checkin", "id": c.id, "created_at": c.created_at, "origin": c.source,
                          "checkin": c})
    if kind in ("all", "journal"):
        for j in db.scalars(select(JournalEntry).where(JournalEntry.user_id == user.id)):
            items.append({"kind": "journal", "id": j.id, "created_at": j.created_at, "origin": j.source,
                          "journal_preview": j.content[:140]})
    items.sort(key=lambda i: i["created_at"], reverse=True)
    return {"items": items[offset:offset + limit], "total": len(items), "limit": limit, "offset": offset}


@router.get("/reflections", response_model=ReflectionsOut)
def reflections(request: Request, db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    return ai.reflections(db, user, cid(request))


@router.post("/reflections/{obs_id}/feedback", response_model=ObservationOut)
def reflection_feedback(obs_id: str, body: ObservationFeedbackIn, request: Request, db: Session = Depends(get_db),
                        user: User = Depends(adolescent_only)):
    o = _own(db, PatternObservation, obs_id, user)
    if body.action == "dismiss":
        o.status = "dismissed"
    else:
        o.user_feedback = body.action
        o.status = "corrected" if body.action == "does_not_match" else o.status
    audit.record(db, user, "reflection.feedback", object_type="observation", object_ref=o.id, detail=body.action,
                 correlation_id=cid(request))
    db.commit()
    return o


@router.get("/me/history-stats")
def history_stats(db: Session = Depends(get_db), user: User = Depends(adolescent_only)):
    last = db.scalar(select(func.max(CheckIn.created_at)).where(CheckIn.user_id == user.id))
    total = db.scalar(select(func.count()).select_from(CheckIn).where(CheckIn.user_id == user.id)) or 0
    journals = db.scalar(select(func.count()).select_from(JournalEntry).where(JournalEntry.user_id == user.id)) or 0
    return {"checkins": total, "journals": journals, "last_checkin_at": (last.isoformat() + "Z") if last else None}
