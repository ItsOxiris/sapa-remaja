"""Synthetic DEMO data. Every record is conspicuously labelled DEMO / is_synthetic=True.

Usage:  python -m app.seed            (expects migrated DB)
        python -m app.seed --reset    (alembic downgrade base -> upgrade head -> seed)
"""
import random
import sys
from datetime import timedelta

from sqlalchemy.orm import Session

from . import flags
from .models import (
    CheckIn,
    ConsentRecord,
    ConsentVersion,
    JournalEntry,
    Organisation,
    PartnerContact,
    Referral,
    ReferralEvent,
    ReferralSharedItem,
    User,
    utcnow,
)

CONSENT_TEXTS = {
    "service": "Saya ingin memakai SAPA untuk mencatat dan merefleksikan kesejahteraan saya sendiri. SAPA bukan tes, "
               "diagnosis, atau layanan darurat. [DRAF — perlu ditinjau konsultan hukum & mitra]",
    "checkins": "Jawaban check-in saya (tidur, suasana hati, energi, konsentrasi, minat, rasa terhubung) disimpan "
                "untuk saya lihat sendiri. Tidak dibagikan ke siapa pun kecuali saya memilihnya. [DRAF]",
    "journal_storage": "Jurnal saya disimpan secara pribadi. Konselor, Puskesmas, sekolah, dan orang tua tidak bisa "
                       "membacanya kecuali saya memilih entri tertentu untuk dibagikan. [DRAF]",
    "journal_nlp": "Opsional: mesin boleh menyarankan tema umum dari jurnal saya (mis. tugas sekolah, tidur). Saran "
                   "bisa keliru dan boleh saya tolak. Bukan diagnosis. [DRAF]",
    "visual_processing": "Opsional & NONAKTIF: overlay titik wajah di perangkat saja, tanpa membaca emosi. Foto "
                         "tidak disimpan. [DRAF — fitur dinonaktifkan]",
    "referral_sharing": "Saat saya meminta dukungan, hanya data yang saya pilih dibagikan ke penerima yang saya "
                        "pilih. [DRAF]",
}

DOMAINS = ("sleep", "mood", "energy", "concentration", "interest", "social")


def _clip(v: float) -> int:
    return int(min(5, max(1, round(v))))


def _grant(db: Session, user: User, purposes, actor="self"):
    for p in purposes:
        db.add(ConsentRecord(user_id=user.id, purpose=p, version=1, status="granted", actor=actor,
                             evidence_ref="DEMO-SEED"))


def seed(db: Session) -> None:
    rng = random.Random(2026)
    now = utcnow()
    flags.seed_flags(db)
    for p, t in CONSENT_TEXTS.items():
        db.add(ConsentVersion(purpose=p, version=1, text=t, is_current=True))

    pusk = Organisation(name="Puskesmas Mitra (DEMO)", kind="puskesmas")
    db.add(pusk)
    db.flush()
    school_a = Organisation(name="Sekolah Mitra A (DEMO)", kind="school", catchment_puskesmas_id=pusk.id)
    school_b = Organisation(name="Sekolah Mitra B (DEMO)", kind="school", catchment_puskesmas_id=pusk.id)
    db.add_all([school_a, school_b])
    db.flush()

    # Contacts intentionally UNVERIFIED: no invented numbers, hours, or SLAs.
    db.add_all([
        PartnerContact(org_id=None, kind="urgent_help", label="Layanan bantuan segera (belum dikonfigurasi)",
                       verified=False),
        PartnerContact(org_id=school_a.id, kind="referral_route", label="Rute rujukan BK Sekolah Mitra A",
                       verified=False),
        PartnerContact(org_id=pusk.id, kind="referral_route", label="Rute rujukan PKPR Puskesmas Mitra",
                       verified=False),
    ])

    def user(handle, name, role, org, age_band=None, guardian="not_required"):
        u = User(handle=handle, display_name=name, role=role, org_id=org.id if org else None, age_band=age_band,
                 guardian_status=guardian, is_synthetic=True, created_at=now - timedelta(days=90))
        db.add(u)
        db.flush()
        return u

    raka = user("siswa18", "Raka (DEMO)", "adolescent", school_a, "18-19")
    nadia = user("siswa16", "Nadia (DEMO)", "adolescent", school_a, "15-16", "confirmed")
    dimas = user("siswa17", "Dimas (DEMO)", "adolescent", school_b, "17", "pending")
    sari = user("siswa19", "Sari (DEMO)", "adolescent", school_b, "18-19")
    user("konselor_a", "Bu Konselor A (DEMO)", "counsellor", school_a)
    user("konselor_b", "Pak Konselor B (DEMO)", "counsellor", school_b)
    user("pkpr", "Tim PKPR (DEMO)", "pkpr", pusk)
    user("admin", "Admin Proyek (DEMO)", "admin", None)

    all_purposes = ("service", "checkins", "journal_storage", "journal_nlp")
    _grant(db, raka, all_purposes)
    _grant(db, sari, ("service", "checkins", "journal_storage"))
    _grant(db, nadia, ("service", "checkins", "journal_storage"))
    _grant(db, nadia, ("service",), actor="guardian_demo")
    _grant(db, dimas, ("service",))  # youth consent given, guardian confirmation still pending

    # Raka: ~10 weeks of twice-weekly check-ins with a 2-week gap (gap must NOT matter),
    # a few skipped items, then the last 3 check-ins show lower sleep/energy/mood.
    days = [70, 67, 63, 60, 56, 53, 49, 46, 42, 39, 25, 21, 18, 14, 11, 7, 4, 1]
    for i, d in enumerate(days):
        recent = d <= 7
        vals = {k: _clip(rng.gauss(4.0, 0.45)) for k in DOMAINS}
        if recent:
            vals.update(sleep=_clip(rng.gauss(1.8, 0.3)), energy=_clip(rng.gauss(2.0, 0.3)),
                        mood=_clip(rng.gauss(2.3, 0.3)))
        if i in (3, 9):
            vals["social"] = None  # skipped
        db.add(CheckIn(user_id=raka.id, created_at=now - timedelta(days=d, hours=rng.randint(0, 5)),
                       source="synthetic_seed", is_synthetic=True,
                       note="[DEMO] Minggu ujian, sering begadang." if d == 4 else None, **vals))
    for d in (40, 33, 26, 19, 12, 5):
        db.add(CheckIn(user_id=nadia.id, created_at=now - timedelta(days=d), source="synthetic_seed",
                       is_synthetic=True, **{k: _clip(rng.gauss(3.6, 0.5)) for k in DOMAINS}))
    for d in (30, 20, 10):
        db.add(CheckIn(user_id=sari.id, created_at=now - timedelta(days=d), source="synthetic_seed",
                       is_synthetic=True, **{k: _clip(rng.gauss(3.4, 0.5)) for k in DOMAINS}))

    db.add_all([
        JournalEntry(user_id=raka.id, created_at=now - timedelta(days=5), updated_at=now - timedelta(days=5),
                     source="synthetic_seed",
                     content="[DEMO] Minggu ini banyak tugas dan ulangan. Aku begadang terus sampai jam 2. "
                             "Jadi jarang main futsal sama teman."),
        JournalEntry(user_id=raka.id, created_at=now - timedelta(days=30), updated_at=now - timedelta(days=30),
                     source="synthetic_seed",
                     content="[DEMO] Hari ini latihan musik di ekskul, seru. Di rumah juga lagi santai."),
    ])

    # Pre-existing DEMO referrals so staff inboxes are not empty.
    def referral(requester, school, target, kind, status, msg, days_ago):
        r = Referral(requester_id=requester.id, requester_school_id=school.id, target_org_id=target.id,
                     recipient_kind=kind, status="submitted",
                     requester_label=f"{requester.display_name} · {requester.age_band}", consent_version=1,
                     created_at=now - timedelta(days=days_ago), updated_at=now - timedelta(days=days_ago))
        db.add(r)
        db.flush()
        db.add(ReferralSharedItem(referral_id=r.id, position=0, item_type="contact_preference",
                                  snapshot={"label": "Bertemu di sekolah"}))
        db.add(ReferralSharedItem(referral_id=r.id, position=1, item_type="message", snapshot={"text": msg}))
        db.add(ReferralEvent(referral_id=r.id, actor_id=requester.id, actor_role="adolescent",
                             to_status="submitted", created_at=r.created_at))
        db.add(ConsentRecord(user_id=requester.id, purpose="referral_sharing", version=1, status="granted",
                             actor="self", evidence_ref=f"referral:{r.id}"))
        if status != "submitted":
            db.add(ReferralEvent(referral_id=r.id, actor_role=kind if kind == "pkpr" else "counsellor",
                                 from_status="submitted", to_status=status, note_category="diterima",
                                 created_at=r.created_at + timedelta(hours=20)))
            r.status = status
        return r

    referral(nadia, school_a, school_a, "school_counsellor", "received",
             "[DEMO] Aku pengen ngobrol soal susah fokus belajar akhir-akhir ini.", 3)
    referral(sari, school_b, pusk, "pkpr", "submitted",
             "[DEMO] Mau tanya-tanya soal susah tidur, boleh ketemu di Puskesmas?", 1)
    db.commit()


def main() -> None:
    from .db import SessionLocal

    if "--reset" in sys.argv:
        from pathlib import Path

        from alembic import command
        from alembic.config import Config
        cfg = Config(str(Path(__file__).resolve().parent.parent / "alembic.ini"))
        command.downgrade(cfg, "base")
        command.upgrade(cfg, "head")
    with SessionLocal() as db:
        if db.query(User).count():
            print("Database already seeded. Use --reset to rebuild the DEMO data.")
            return
        seed(db)
    print("Seeded synthetic DEMO data. Accounts: siswa18, siswa16, siswa17, siswa19, konselor_a, konselor_b, pkpr, admin")


if __name__ == "__main__":
    main()
