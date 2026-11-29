from datetime import UTC, datetime, timedelta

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
    decision = {"action": "confirm", "location": "Ruang BK"}
    assert other.post(staff_path, headers=H, json=decision).status_code == 404
    confirmed = teacher.post(staff_path, headers=H, json=decision)
    assert confirmed.status_code == 200, confirmed.text
    assert confirmed.json()["status"] == "confirmed"
    assert any(a["referral_id"] == ref and a["status"] == "confirmed" for a in student.get("/api/v1/appointments").json())
    assert student.post(endpoint + "/cancel", headers=H).json()["status"] == "cancelled"
