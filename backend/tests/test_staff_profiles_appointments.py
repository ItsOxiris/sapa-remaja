from datetime import UTC, datetime, timedelta

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from app.models import Appointment

H = {"X-SAPA-CSRF": "1"}

def test_profile_scope_and_saved_availability(as_user):
    teacher = as_user("konselor_a")
    profile = teacher.get("/api/v1/staff/profile").json()
    body = {"bio": "Profil contoh untuk pengujian.", "location": "Ruang BK",
            "topics": ["Akademik"], "availability": [{"day": 0, "start": "09:00", "end": "11:00"}]}
    updated = teacher.patch("/api/v1/staff/profile", json=body, headers=H)
    assert updated.status_code == 200, updated.text
    assert updated.json()["is_example"] is False
    assert updated.json()["phone_is_placeholder"] is True
    student = as_user("siswa18")
    own = student.get("/api/v1/support-profiles")
    assert own.status_code == 200
    assert any(p["id"] == profile["id"] and p["availability"] == body["availability"]
               for o in own.json() for p in o["staff"])
    other = as_user("siswa19").get("/api/v1/support-profiles").json()
    assert all(p["id"] != profile["id"] for o in other for p in o["staff"])
    assert student.patch("/api/v1/staff/profile", json=body, headers=H).status_code == 403

def test_invalid_hours(as_user):
    teacher = as_user("konselor_a")
    body = {"bio": "Contoh.", "location": "Ruang BK", "topics": ["Akademik"],
            "availability": [{"day": 0, "start": "11:00", "end": "09:00"}]}
    assert teacher.patch("/api/v1/staff/profile", json=body, headers=H).status_code == 422

def test_appointment_flow_and_scope(as_user):
    student = as_user("siswa18")
    options = student.get("/api/v1/support-options").json()["options"]
    school = next(o for o in options if o["recipient_kind"] == "school_counsellor")
    ref = school["open_referral_id"]
    if not ref:
        created = student.post("/api/v1/referrals", headers=H, json={
            "target_org_id": school["org_id"], "contact_preference": "di_sekolah",
            "checkin_ids": [], "journal_ids": [], "confirm_reviewed": True})
        assert created.status_code == 201, created.text
        ref = created.json()["id"]
    teacher = as_user("konselor_a")
    other = as_user("konselor_b")
    tomorrow = datetime.now(UTC) + timedelta(days=1)
    while tomorrow.weekday() != 0:
        tomorrow += timedelta(days=1)
    start = tomorrow.replace(hour=2, minute=0, second=0, microsecond=0)
    endpoint = f"/api/v1/referrals/{ref}/appointment"
    assert student.post(endpoint, headers=H, json={"starts_at": start.replace(hour=17).isoformat(), "confirm_reviewed": True}).status_code == 422
    proposed = student.post(endpoint, headers=H, json={"starts_at": start.isoformat(), "confirm_reviewed": True})
    assert proposed.status_code == 200, proposed.text
    staff_path = f"/api/v1/staff/referrals/{ref}/appointment"
    decision = appointment_decision(proposed.json())
    assert other.post(staff_path, headers=H, json=decision).status_code == 404
    confirmed = teacher.post(staff_path, headers=H, json=decision)
    assert confirmed.status_code == 200, confirmed.text
    assert confirmed.json()["status"] == "confirmed"
    assert any(a["referral_id"] == ref and a["status"] == "confirmed" for a in student.get("/api/v1/appointments").json())
    assert student.post(endpoint + "/cancel", headers=H).json()["status"] == "cancelled"


def appointment_decision(appointment):
    return {"action": "confirm", "location": "Ruang contoh", "expected_updated_at": appointment["updated_at"]}


def future_monday():
    start = datetime.now(UTC) + timedelta(days=1)
    start += timedelta(days=(-start.weekday()) % 7)
    return start.replace(hour=2, minute=0, second=0, microsecond=0)


def referral_for(student, kind):
    options = student.get("/api/v1/support-options").json()["options"]
    option = next(o for o in options if o["recipient_kind"] == kind)
    if option["open_referral_id"]:
        return option["open_referral_id"]
    response = student.post("/api/v1/referrals", headers=H, json={
        "target_org_id": option["org_id"], "contact_preference": "belum_tahu",
        "checkin_ids": [], "journal_ids": [], "confirm_reviewed": True,
    })
    assert response.status_code == 201, response.text
    return response.json()["id"]


def propose(student, ref, start):
    response = student.post(f"/api/v1/referrals/{ref}/appointment", headers=H, json={
        "starts_at": start.isoformat(), "confirm_reviewed": True,
    })
    assert response.status_code == 200, response.text
    return response.json()


def test_concurrent_confirmation_across_services(as_user):
    student = as_user("siswa18")
    school_ref = referral_for(student, "school_counsellor")
    pkpr_ref = referral_for(student, "pkpr")
    start = future_monday()
    school_proposal = propose(student, school_ref, start)
    pkpr_proposal = propose(student, pkpr_ref, start)
    teacher, pkpr = as_user("konselor_a"), as_user("pkpr")
    ready = Barrier(2, timeout=10)

    def confirm(staff, ref, proposal):
        ready.wait()
        return staff.post(f"/api/v1/staff/referrals/{ref}/appointment", headers=H, json=appointment_decision(proposal))

    with ThreadPoolExecutor(max_workers=2) as pool:
        school = pool.submit(confirm, teacher, school_ref, school_proposal)
        clinic = pool.submit(confirm, pkpr, pkpr_ref, pkpr_proposal)
        responses = [school.result(), clinic.result()]

    assert sorted(r.status_code for r in responses) == [200, 409], [r.text for r in responses]


def test_stale_and_closed_proposals(as_user):
    student = as_user("siswa18")
    teacher = as_user("konselor_a")
    ref = referral_for(student, "school_counsellor")
    original = propose(student, ref, future_monday())
    revised = propose(student, ref, future_monday() + timedelta(minutes=30))
    path = f"/api/v1/staff/referrals/{ref}"
    stale = teacher.post(f"{path}/appointment", headers=H, json=appointment_decision(original))
    assert stale.status_code == 409, stale.text
    closed = teacher.post(f"{path}/events", headers=H, json={"to_status": "closed_by_service"})
    assert closed.status_code == 200, closed.text
    response = teacher.post(f"{path}/appointment", headers=H, json=appointment_decision(revised))
    assert response.status_code == 409, response.text
    appointments = student.get("/api/v1/appointments").json()
    assert any(a["referral_id"] == ref and a["status"] == "cancelled" for a in appointments)


def test_appointment_export_and_account_deletion(as_user, db):
    student = as_user("siswa18")
    teacher = as_user("konselor_a")
    ref = referral_for(student, "school_counsellor")
    proposal = propose(student, ref, future_monday())
    path = f"/api/v1/staff/referrals/{ref}"
    if teacher.get(path).json()["status"] == "submitted":
        assert teacher.post(f"{path}/events", headers=H, json={"to_status": "received"}).status_code == 200
    confirmed = teacher.post(f"{path}/appointment", headers=H, json=appointment_decision(proposal))
    assert confirmed.status_code == 200, confirmed.text
    exported = student.post("/api/v1/me/data-export-requests", headers=H)
    assert exported.status_code == 200, exported.text
    assert exported.json()["appointments"][0]["location"] == "Ruang contoh"
    deleted = student.post("/api/v1/me/deletion-requests", headers=H)
    assert deleted.status_code == 200, deleted.text
    assert db.get(Appointment, ref) is None
    assert teacher.get(path).status_code == 200
