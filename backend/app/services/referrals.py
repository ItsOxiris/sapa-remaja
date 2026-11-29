"""User-initiated referrals with minimal, explicitly selected share packets."""
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .. import audit, flags
from ..errors import AppError, not_found
from ..gates import current_version, require_service
from ..models import (
    Appointment,
    CheckIn,
    ConsentRecord,
    JournalEntry,
    Organisation,
    PartnerContact,
    Referral,
    ReferralEvent,
    ReferralSharedItem,
    User,
    utcnow,
)

STATUS_TEXT = {
    "submitted": ("Terkirim", "Permintaanmu sudah tersimpan. Menunggu layanan membukanya."),
    "received": ("Diterima layanan", "Petugas sudah membuka dan menerima permintaanmu."),
    "contact_attempted": ("Sedang dihubungi", "Petugas mencatat sudah mencoba menghubungimu lewat cara yang kamu pilih."),
    "follow_up_scheduled": ("Pertemuan dijadwalkan", "Ada rencana pertemuan atau tindak lanjut."),
    "in_progress": ("Sedang ditindaklanjuti", "Pendampingan oleh petugas sedang berjalan."),
    "completed": ("Selesai", "Proses permintaan ini sudah selesai sesuai prosedur layanan."),
    "cancelled_by_user": ("Dibatalkan olehmu", "Kamu membatalkan permintaan ini."),
    "closed_by_service": ("Ditutup oleh layanan", "Layanan menutup permintaan ini. Kamu bisa membuat permintaan baru kapan pun."),
}

STAFF_TRANSITIONS = {
    "submitted": {"received", "closed_by_service"},
    "received": {"contact_attempted", "follow_up_scheduled", "in_progress", "completed", "closed_by_service"},
    "contact_attempted": {"contact_attempted", "follow_up_scheduled", "in_progress", "closed_by_service"},
    "follow_up_scheduled": {"contact_attempted", "in_progress", "completed", "closed_by_service"},
    "in_progress": {"follow_up_scheduled", "completed", "closed_by_service"},
}
USER_CANCELLABLE = {"submitted", "received"}
OPEN_STATUSES = ("submitted", "received", "contact_attempted", "follow_up_scheduled", "in_progress")


def lock_requester(db: Session, user_id: str) -> User | None:
    """Serialize support changes for one requester, including across services."""
    if db.get_bind().dialect.name == "sqlite":
        # SQLite ignores FOR UPDATE. Acquire its write lock before checking state.
        db.execute(update(User).where(User.id == user_id).values(status=User.status)
                   .execution_options(synchronize_session=False))
    return db.scalar(select(User).where(User.id == user_id).with_for_update()
                     .execution_options(populate_existing=True))


def cancel_future_appointment(db: Session, referral_id: str) -> None:
    appointment = db.get(Appointment, referral_id)
    if appointment and appointment.status in ("pending", "confirmed") and appointment.starts_at > utcnow():
        appointment.status = "cancelled"
        appointment.location = None
        appointment.updated_at = utcnow()


def open_referral_to(db: Session, user: User, org_id: str) -> Referral | None:
    return db.scalar(select(Referral).where(Referral.requester_id == user.id, Referral.target_org_id == org_id,
                                            Referral.status.in_(OPEN_STATUSES)).limit(1))

DOMAIN_LABELS = {"sleep": "Tidur", "mood": "Suasana hati", "energy": "Energi", "concentration": "Konsentrasi",
                 "interest": "Minat pada kegiatan", "social": "Rasa terhubung"}
CONTACT_PREF = {"di_sekolah": "Bertemu di sekolah", "di_puskesmas": "Bertemu di Puskesmas",
                "lewat_aplikasi": "Lewat aplikasi", "belum_tahu": "Belum tahu / terserah petugas"}


def delivery_notice(db: Session, referral_synthetic: bool) -> str:
    if referral_synthetic or not flags.is_enabled(db, "ALLOW_REAL_REFERRAL_DELIVERY"):
        # Truthful without "demo" wording: the request is only visible in the staff inbox of this app;
        # no external notification (SMS/WA/email) is sent while ALLOW_REAL_REFERRAL_DELIVERY is off.
        return ("Permintaanmu masuk ke kotak permintaan petugas di aplikasi SAPA. Petugas akan melihatnya saat "
                "membuka aplikasi. Tidak ada notifikasi SMS atau WhatsApp yang dikirim.")
    return "Permintaan dikirim ke layanan yang kamu pilih."


def support_options(db: Session, user: User) -> list[dict]:
    school = db.get(Organisation, user.org_id) if user.org_id else None
    if school is None or not school.active:
        return []
    opts: list[tuple[Organisation, str, str, str]] = [
        (school, "school_counsellor", f"Guru BK / konselor — {school.name}",
         "Konselor sekolahmu. Cocok untuk hal yang berkaitan dengan sekolah, teman, atau perasaanmu sehari-hari."),
    ]
    pusk = db.get(Organisation, school.catchment_puskesmas_id) if school.catchment_puskesmas_id else None
    if pusk and pusk.active:
        opts.append((pusk, "pkpr", f"Tim PKPR — {pusk.name}",
                     "Layanan Kesehatan Peduli Remaja di Puskesmas. Tenaga kesehatan yang menentukan tindak lanjut."))
    out = []
    for org, kind, label, desc in opts:
        contact = db.scalar(select(PartnerContact).where(PartnerContact.org_id == org.id,
                                                         PartnerContact.kind == "referral_route",
                                                         PartnerContact.verified.is_(True)))
        existing = open_referral_to(db, user, org.id)
        out.append({"org_id": org.id, "recipient_kind": kind, "label": label, "description": desc,
                    "is_synthetic": org.is_synthetic, "contact_verified": contact is not None,
                    "response_expectation": contact.service_hours if contact else None,
                    "open_referral_id": existing.id if existing else None})
    return out


def create_referral(db: Session, user: User, data, correlation_id: str | None) -> Referral:
    lock_requester(db, user.id)
    require_service(db, user)
    if not data.confirm_reviewed:
        raise AppError(422, "review_required", "Periksa dulu data yang akan dibagikan sebelum mengirim.")
    option = next((o for o in support_options(db, user) if o["org_id"] == data.target_org_id), None)
    if option is None:
        raise AppError(422, "invalid_recipient", "Penerima tidak tersedia untuk akunmu.")
    if option["open_referral_id"]:
        raise AppError(409, "open_referral_exists",
                       "Kamu masih punya permintaan aktif ke layanan ini. Lihat statusnya, atau batalkan dulu "
                       "sebelum membuat yang baru.")

    checkins = []
    for cid in dict.fromkeys(data.checkin_ids):
        c = db.get(CheckIn, cid)
        if c is None or c.user_id != user.id:
            raise not_found()
        checkins.append(c)
    journals = []
    for jid in dict.fromkeys(data.journal_ids):
        j = db.get(JournalEntry, jid)
        if j is None or j.user_id != user.id:
            raise not_found()
        journals.append(j)

    version = current_version(db, "referral_sharing") or 1
    ref = Referral(requester_id=user.id, requester_school_id=user.org_id, target_org_id=option["org_id"],
                   recipient_kind=option["recipient_kind"], status="submitted",
                   requester_label=f"{user.display_name} · {user.age_band or '-'}",
                   consent_version=version, is_synthetic=user.is_synthetic)
    db.add(ref)
    db.flush()
    pos = 0
    db.add(ReferralSharedItem(referral_id=ref.id, position=pos, item_type="contact_preference",
                              snapshot={"label": CONTACT_PREF[data.contact_preference]}))
    if data.message:
        pos += 1
        db.add(ReferralSharedItem(referral_id=ref.id, position=pos, item_type="message",
                                  snapshot={"text": data.message}))
    for c in checkins:
        pos += 1
        db.add(ReferralSharedItem(referral_id=ref.id, position=pos, item_type="checkin", source_id=c.id, snapshot={
            "created_at": c.created_at.isoformat() + "Z",
            "answers": {DOMAIN_LABELS[k]: getattr(c, k) for k in DOMAIN_LABELS},
            "note": c.note, "is_synthetic": c.is_synthetic}))
    for j in journals:
        pos += 1
        db.add(ReferralSharedItem(referral_id=ref.id, position=pos, item_type="journal", source_id=j.id, snapshot={
            "created_at": j.created_at.isoformat() + "Z", "text": j.content, "is_synthetic": j.is_synthetic}))
    db.add(ReferralEvent(referral_id=ref.id, actor_id=user.id, actor_role=user.role, from_status=None,
                         to_status="submitted"))
    db.add(ConsentRecord(user_id=user.id, purpose="referral_sharing", version=version, status="granted",
                         actor="self", evidence_ref=f"referral:{ref.id}"))
    audit.record(db, user, "referral.create", object_type="referral", object_ref=ref.id, org_id=option["org_id"],
                 detail=f"items={pos + 1};checkins={len(checkins)};journals={len(journals)}",
                 correlation_id=correlation_id)
    db.commit()  # referral + items + event + consent + audit in one transaction
    return ref


def own_referral(db: Session, user: User, referral_id: str) -> Referral:
    r = db.get(Referral, referral_id, populate_existing=True)
    if r is None or r.requester_id != user.id:
        raise not_found()
    return r


def cancel_referral(db: Session, user: User, referral_id: str, correlation_id: str | None) -> Referral:
    lock_requester(db, user.id)
    r = own_referral(db, user, referral_id)
    if r.status not in USER_CANCELLABLE:
        raise AppError(409, "not_cancellable", "Permintaan ini sudah ditindaklanjuti dan tidak bisa dibatalkan di aplikasi.")
    db.add(ReferralEvent(referral_id=r.id, actor_id=user.id, actor_role=user.role, from_status=r.status,
                         to_status="cancelled_by_user"))
    r.status, r.updated_at = "cancelled_by_user", utcnow()
    cancel_future_appointment(db, r.id)
    audit.record(db, user, "referral.cancel", object_type="referral", object_ref=r.id, org_id=r.target_org_id,
                 correlation_id=correlation_id)
    db.commit()
    return r


# ---------- staff ----------
def staff_scope_clause(db: Session, staff: User):
    """Counsellor: own school, school_counsellor referrals. PKPR: own Puskesmas, pkpr referrals,
    from schools inside its catchment."""
    if staff.role == "counsellor":
        return (Referral.target_org_id == staff.org_id) & (Referral.recipient_kind == "school_counsellor")
    if staff.role == "pkpr":
        catchment = select(Organisation.id).where(Organisation.catchment_puskesmas_id == staff.org_id)
        return ((Referral.target_org_id == staff.org_id) & (Referral.recipient_kind == "pkpr")
                & Referral.requester_school_id.in_(catchment))
    return Referral.id.is_(None)  # deny by default


def staff_get(db: Session, staff: User, referral_id: str, correlation_id: str | None, *, action: str,
              lock: bool = False) -> Referral:
    query = select(Referral).where(Referral.id == referral_id, staff_scope_clause(db, staff))
    r = db.scalar(query)
    if r is not None and lock:
        if r.requester_id:
            lock_requester(db, r.requester_id)
        r = db.scalar(query.with_for_update().execution_options(populate_existing=True))
    if r is None:
        audit.record(db, staff, action, object_type="referral", object_ref=referral_id, outcome="denied",
                     correlation_id=correlation_id)
        db.commit()
        raise not_found()
    return r


def staff_event(db: Session, staff: User, referral_id: str, data, correlation_id: str | None) -> Referral:
    r = staff_get(db, staff, referral_id, correlation_id, action="staff.referral.update", lock=True)
    allowed = STAFF_TRANSITIONS.get(r.status, set())
    if data.to_status not in allowed:
        raise AppError(409, "invalid_transition", "Perubahan status ini tidak diizinkan dari status sekarang.")
    db.add(ReferralEvent(referral_id=r.id, actor_id=staff.id, actor_role=staff.role, from_status=r.status,
                         to_status=data.to_status, note_category=data.note_category))
    audit.record(db, staff, "staff.referral.update", object_type="referral", object_ref=r.id,
                 org_id=r.target_org_id, detail=f"{r.status}->{data.to_status}", correlation_id=correlation_id)
    r.status, r.updated_at = data.to_status, utcnow()
    if r.status not in OPEN_STATUSES:
        cancel_future_appointment(db, r.id)
    db.commit()
    return r


def to_out(db: Session, r: Referral) -> dict:
    org = db.get(Organisation, r.target_org_id)
    label, expl = STATUS_TEXT[r.status]
    return {"id": r.id, "status": r.status, "status_label": label, "status_explanation": expl,
            "recipient_kind": r.recipient_kind, "target_org_name": org.name if org else "",
            "requester_label": r.requester_label, "is_synthetic": r.is_synthetic, "created_at": r.created_at,
            "updated_at": r.updated_at, "consent_version": r.consent_version, "items": r.items, "events": r.events,
            "delivery_notice": delivery_notice(db, r.is_synthetic)}


def to_summary(r: Referral) -> dict:
    return {"id": r.id, "status": r.status, "status_label": STATUS_TEXT[r.status][0],
            "recipient_kind": r.recipient_kind, "requester_label": r.requester_label,
            "is_synthetic": r.is_synthetic, "created_at": r.created_at, "item_count": len(r.items)}
