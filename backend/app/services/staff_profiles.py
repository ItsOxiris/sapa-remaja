"""Demo profile data and weekly availability, in WIB. No personal phone numbers."""
from datetime import timedelta
from typing import Literal
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from ..models import Organisation, StaffProfile, utcnow


def lock_service(db: Session, org_id: str) -> None:
    if db.get_bind().dialect.name == "sqlite":
        db.execute(update(Organisation).where(Organisation.id == org_id)
                   .values(active=Organisation.active).execution_options(synchronize_session=False))
    db.scalar(select(Organisation).where(Organisation.id == org_id).with_for_update())

TOPICS = ("Akademik", "Pertemanan", "Keluarga", "Kepercayaan diri", "Stres sehari-hari", "Perundungan", "Rencana masa depan", "Kesehatan remaja")

class Hours(BaseModel):
    day: int = Field(ge=0, le=6)
    start: str = Field(pattern=r"^(?:[01][0-9]|2[0-3]):(?:00|30)$")
    end: str = Field(pattern=r"^(?:[01][0-9]|2[0-3]):(?:00|30)$")

    @model_validator(mode="after")
    def ordered(self):
        if self.start >= self.end:
            raise ValueError("Jam selesai harus setelah jam mulai.")
        return self

class ProfileIn(BaseModel):
    bio: str = Field(min_length=1, max_length=800)
    location: str = Field(min_length=1, max_length=160)
    topics: list[Literal["Akademik", "Pertemanan", "Keluarga", "Kepercayaan diri", "Stres sehari-hari", "Perundungan", "Rencana masa depan", "Kesehatan remaja"]] = Field(max_length=8)
    availability: list[Hours] = Field(max_length=7)

    @model_validator(mode="after")
    def distinct(self):
        if len({h.day for h in self.availability}) != len(self.availability):
            raise ValueError("Satu rentang waktu per hari.")
        if len(set(self.topics)) != len(self.topics) or not self.bio.strip() or not self.location.strip():
            raise ValueError("Lengkapi profil tanpa topik duplikat.")
        return self

def data(db, user):
    p = db.get(StaffProfile, user.id)
    return {"id": user.id, "name": user.display_name, "role": user.role,
            "bio": p.bio if p else ("Saya menyediakan ruang untuk membicarakan kehidupan sekolah dan mencari langkah berikutnya bersama." if user.role == "counsellor" else "Kami menyediakan ruang untuk membicarakan kesehatan remaja."),
            "location": p.location if p else ("Ruang BK sekolah (contoh)" if user.role == "counsellor" else "Ruang layanan PKPR (contoh)"),
            "phone": "08xx-xxxx-xxxx", "phone_is_placeholder": True,
            "topics": p.topics if p else list(TOPICS[:6] if user.role == "counsellor" else TOPICS[4:]),
            "availability": p.availability if p else [{"day": d, "start": "08:00", "end": "15:00"} for d in range(5)],
            "is_example": p is None}

def save(db, user, body):
    p = db.get(StaffProfile, user.id)
    if p is None:
        p = StaffProfile(user_id=user.id)
        db.add(p)
    p.bio, p.location, p.topics = body.bio.strip(), body.location.strip(), body.topics
    p.availability = [h.model_dump() for h in body.availability]
    p.updated_at = utcnow()

def available(db, user, start):
    # Appointment length is 30 minutes; start stored as naive UTC.
    local = start + timedelta(hours=7)
    end = local + timedelta(minutes=30)
    return any(h["day"] == local.weekday() and h["start"] <= local.strftime("%H:%M")
               and end.date() == local.date() and end.strftime("%H:%M") <= h["end"]
               for h in data(db, user)["availability"])
