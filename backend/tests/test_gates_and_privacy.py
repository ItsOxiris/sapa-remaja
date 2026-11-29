"""Coverage for MASTER_PROMPT §14 scenarios (numbers in test names)."""
import io
import logging

from sqlalchemy import func, select

from app.models import AuditEvent, CheckIn, JournalThemeSuggestion, ModelRun, Referral, User
from app.services import ai

from .conftest import H, login

CHECKIN = {"sleep": 3, "mood": 4, "energy": 3, "concentration": 4, "interest": 3, "social": 4}


def uid(db, handle):
    return db.scalar(select(User.id).where(User.handle == handle))


# 1 + 2: under-18 profiling blocked server-side even via direct API calls
def test_01_under18_cannot_get_ai_profiling(as_user, db):
    c = as_user("siswa16")
    r = c.get("/api/v1/reflections")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "blocked" and body["reason"] == "under18_legal_gate"
    assert body["observations"] == []
    run = db.scalar(select(ModelRun).where(ModelRun.user_id == uid(db, "siswa16")))
    assert run.status == "blocked"


def test_02_frontend_cannot_bypass_flags(as_user):
    c = as_user("siswa16")
    # Client-supplied flags / roles are ignored.
    r = c.get("/api/v1/reflections?force=true&ALLOW_UNDER18_LONGITUDINAL_PROFILING=true",
              headers={"X-Role": "admin"})
    assert r.json()["status"] == "blocked"
    j = c.post("/api/v1/journal-entries", json={"content": "tugas sekolah banyak"}, headers=H).json()
    r = c.post(f"/api/v1/journal-entries/{j['id']}/theme-analysis", headers=H)
    assert r.status_code == 403


def test_02b_admin_cannot_enable_under18_flag_without_legal_clearance(as_user):
    a = as_user("admin")
    r = a.patch("/api/v1/admin/feature-flags/ALLOW_UNDER18_LONGITUDINAL_PROFILING",
                json={"enabled": True}, headers=H)
    assert r.status_code == 422  # approval metadata missing
    r = a.patch("/api/v1/admin/feature-flags/ALLOW_UNDER18_LONGITUDINAL_PROFILING",
                json={"enabled": True, "approval_reference": "X", "approved_by": "Y", "review_date": "2027-01-01"},
                headers=H)
    assert r.status_code == 409 and r.json()["error"]["code"] == "legal_gate_locked"


# 3 + 4: consent workflow
def test_03_04_age17_guardian_pending_and_refused_block_processing(as_user, db):
    c = as_user("siswa17")
    me = c.get("/api/v1/me").json()
    assert me["capabilities"]["service"] is False
    assert me["capabilities"]["service_block_reason"] == "guardian_pending"
    r = c.post("/api/v1/check-ins", json=CHECKIN, headers=H)
    assert r.status_code == 403 and r.json()["error"]["code"] == "guardian_pending"
    # Youth cannot self-grant around the guardian step
    r = c.post("/api/v1/me/consents", json={"purpose": "checkins", "action": "grant"}, headers=H)
    assert r.status_code == 403

    a = login("admin")
    dimas = uid(db, "siswa17")
    a.post(f"/api/v1/admin/demo/guardian-status/{dimas}", json={"status": "refused"}, headers=H)
    assert c.get("/api/v1/me").json()["capabilities"]["service_block_reason"] == "guardian_refused"
    a.post(f"/api/v1/admin/demo/guardian-status/{dimas}", json={"status": "confirmed"}, headers=H)
    assert c.post("/api/v1/me/consents", json={"purpose": "checkins", "action": "grant"}, headers=H).status_code == 200
    assert c.post("/api/v1/check-ins", json=CHECKIN, headers=H).status_code == 201


# 5 + 6: IDOR
def test_05_06_student_cannot_access_other_students_data(as_user, db):
    raka = as_user("siswa18")
    sari = login("siswa19")
    raka_checkin = raka.get("/api/v1/check-ins").json()[0]["id"]
    raka_journal = raka.get("/api/v1/journal-entries").json()[0]["id"]
    assert sari.get(f"/api/v1/check-ins/{raka_checkin}").status_code == 404
    assert sari.patch(f"/api/v1/check-ins/{raka_checkin}", json={"mood": 1}, headers=H).status_code == 404
    assert sari.delete(f"/api/v1/check-ins/{raka_checkin}", headers=H).status_code == 404
    assert sari.get(f"/api/v1/journal-entries/{raka_journal}").status_code == 404
    assert sari.delete(f"/api/v1/journal-entries/{raka_journal}", headers=H).status_code == 404
    assert all(i["id"] not in (raka_checkin, raka_journal) for i in sari.get("/api/v1/timeline").json()["items"])
    # Sari cannot attach Raka's entries to her own referral
    opt = sari.get("/api/v1/support-options").json()["options"][0]
    r = sari.post("/api/v1/referrals", json={"target_org_id": opt["org_id"], "checkin_ids": [raka_checkin],
                                             "confirm_reviewed": True}, headers=H)
    assert r.status_code == 404


# 7 + 8: staff scope
def test_07_08_staff_scoping(as_user):
    ka, kb, pk = as_user("konselor_a"), login("konselor_b"), login("pkpr")
    a_list, b_list, p_list = (x.get("/api/v1/staff/referrals").json() for x in (ka, kb, pk))
    assert len(a_list) == 1 and len(b_list) == 0 and len(p_list) == 1
    a_id, p_id = a_list[0]["id"], p_list[0]["id"]
    assert kb.get(f"/api/v1/staff/referrals/{a_id}").status_code == 404
    assert ka.get(f"/api/v1/staff/referrals/{p_id}").status_code == 404
    assert pk.get(f"/api/v1/staff/referrals/{a_id}").status_code == 404
    assert kb.post(f"/api/v1/staff/referrals/{a_id}/events", json={"to_status": "completed"},
                   headers=H).status_code == 404
    # Students and admins cannot use staff endpoints
    assert login("siswa18").get("/api/v1/staff/referrals").status_code == 403
    assert login("admin").get(f"/api/v1/staff/referrals/{a_id}").status_code == 403


# 9 + 10: journal privacy + minimal referral payload
def test_09_10_referral_shares_only_selected_items(as_user):
    raka = as_user("siswa18")
    journals = raka.get("/api/v1/journal-entries").json()
    checkins = raka.get("/api/v1/check-ins").json()
    opt = next(o for o in raka.get("/api/v1/support-options").json()["options"]
               if o["recipient_kind"] == "school_counsellor")
    # Default packet: no journal, no history
    r = raka.post("/api/v1/referrals", json={"target_org_id": opt["org_id"], "confirm_reviewed": True}, headers=H)
    assert r.status_code == 201
    assert {i["item_type"] for i in r.json()["items"]} == {"contact_preference"}
    raka.post(f"/api/v1/referrals/{r.json()['id']}/cancel", headers=H)  # only one open request per recipient
    # Selected packet: exactly 1 check-in + 1 journal
    r = raka.post("/api/v1/referrals", json={
        "target_org_id": opt["org_id"], "message": "boleh ngobrol?", "checkin_ids": [checkins[0]["id"]],
        "journal_ids": [journals[0]["id"]], "confirm_reviewed": True}, headers=H)
    ref = r.json()
    types = [i["item_type"] for i in ref["items"]]
    assert types.count("checkin") == 1 and types.count("journal") == 1
    ka = login("konselor_a")
    staff_view = ka.get(f"/api/v1/staff/referrals/{ref['id']}").json()
    shared_texts = [i["snapshot"].get("text") for i in staff_view["items"] if i["item_type"] == "journal"]
    assert shared_texts == [journals[0]["content"]]
    assert journals[1]["content"] not in str(staff_view)
    # Staff have no journal endpoint access at all
    assert ka.get(f"/api/v1/journal-entries/{journals[1]['id']}").status_code == 403
    assert login("admin").get(f"/api/v1/journal-entries/{journals[1]['id']}").status_code == 403


def test_10b_referral_requires_review_confirmation(as_user):
    raka = as_user("siswa18")
    opt = raka.get("/api/v1/support-options").json()["options"][0]
    r = raka.post("/api/v1/referrals", json={"target_org_id": opt["org_id"], "confirm_reviewed": False}, headers=H)
    assert r.status_code == 422


# 11: AI never creates referrals/alerts
def test_11_ai_output_never_creates_referral(as_user, db):
    before = db.scalar(select(func.count()).select_from(Referral))
    raka = as_user("siswa18")
    body = raka.get("/api/v1/reflections").json()
    assert body["status"] == "ok" and body["is_simulated"] is True
    assert body["observations"], "seeded drift should produce a simulated observation"
    db.expire_all()
    assert db.scalar(select(func.count()).select_from(Referral)) == before
    assert not db.scalar(select(AuditEvent).where(AuditEvent.action.like("referral%")))


def test_11b_observation_language_is_non_diagnostic(as_user):
    obs = as_user("siswa18").get("/api/v1/reflections").json()["observations"][0]
    msg = obs["message"].lower()
    assert "bukan diagnosis" in msg
    for banned in ("depresi", "cemas", "risiko", "anxiety", "%"):
        assert banned not in msg
    assert obs["uncertainty"] in ("sedang", "tinggi")


# 12: missing check-ins are not a negative signal
def test_12_missing_checkins_not_negative(db):
    from datetime import datetime, timedelta

    from app.ml.pattern import CheckInPoint, IsolationForestAnalyzer
    start = datetime(2026, 1, 1)
    vals = {k: 4 for k in ("sleep", "mood", "energy", "concentration", "interest", "social")}
    # Long gaps between stable check-ins
    pts = [CheckInPoint(str(i), start + timedelta(days=i * 21), dict(vals)) for i in range(12)]
    res = IsolationForestAnalyzer().analyze(pts, simulated=True)
    assert res.status == "no_notable_change" and res.changes == []
    # Skipped items in the recent window: no claims about skipped domains
    for p in pts[-3:]:
        p.values = {k: None for k in vals} | {"sleep": 4, "mood": 4, "energy": 4}
    res = IsolationForestAnalyzer().analyze(pts, simulated=True)
    assert all(c.key in ("sleep", "mood", "energy") for c in res.changes)


def test_12b_insufficient_history_no_trend(as_user, db):
    sari = as_user("siswa19")
    body = sari.get("/api/v1/reflections").json()
    assert body["status"] == "insufficient_history" and body["observations"] == []


# 13: model failure → honest state, saving still works
def test_13_model_unavailable_is_honest(as_user):
    class Broken:
        model_key, model_version = "isolation_forest", "broken"

        def analyze(self, *a, **k):
            raise RuntimeError("boom")

    ai.pattern_analyzer_factory = Broken
    raka = as_user("siswa18")
    body = raka.get("/api/v1/reflections").json()
    assert body["status"] == "unavailable" and body["observations"] == []
    assert raka.post("/api/v1/check-ins", json=CHECKIN, headers=H).status_code == 201

    class BrokenTheme:
        model_key, model_version, is_simulated = "t", "x", True

        def analyze(self, text):
            raise RuntimeError("down")

    ai.theme_analyzer_factory = BrokenTheme
    j = raka.post("/api/v1/journal-entries", json={"content": "tidur larut"}, headers=H)
    assert j.status_code == 201
    r = raka.post(f"/api/v1/journal-entries/{j.json()['id']}/theme-analysis", headers=H).json()
    assert r["status"] == "unavailable" and r["themes"] == []


# 14: selfie processing unavailable; nothing persisted/logged
def test_14_visual_reflection_disabled_and_not_logged(as_user):
    raka = as_user("siswa18")
    stream = io.StringIO()
    handler = logging.StreamHandler(stream)
    logging.getLogger("sapa").addHandler(handler)
    try:
        r = raka.post("/api/v1/visual-reflection", content=b"FAKEJPEGBYTES-secret", headers=H | {
            "Content-Type": "image/jpeg"})
    finally:
        logging.getLogger("sapa").removeHandler(handler)
    assert r.status_code == 403 and r.json()["error"]["code"] == "feature_disabled"
    assert "FAKEJPEGBYTES" not in stream.getvalue()
    # Under-18: visual consent cannot be granted at all
    nadia = login("siswa16")
    r = nadia.post("/api/v1/me/consents", json={"purpose": "visual_processing", "action": "grant"}, headers=H)
    assert r.status_code == 403 and r.json()["error"]["code"] == "under18_legal_gate"
    assert nadia.get("/api/v1/me").json()["capabilities"]["visual_reflection"] == "under18_legal_gate"
    # Adult: needs explicit consent; even with consent the server never accepts image uploads
    assert raka.get("/api/v1/me").json()["capabilities"]["visual_reflection"] == "consent_required"
    assert raka.post("/api/v1/me/consents", json={"purpose": "visual_processing", "action": "grant"},
                     headers=H).status_code == 200
    assert raka.get("/api/v1/me").json()["capabilities"]["visual_reflection"] == "allowed_simulated"
    assert raka.post("/api/v1/visual-reflection", content=b"x", headers=H).status_code == 403


# 15: withdrawal + deletion
def test_15_withdrawal_and_deletion(as_user, db):
    raka = as_user("siswa18")
    j = raka.get("/api/v1/journal-entries").json()[0]
    assert raka.post(f"/api/v1/journal-entries/{j['id']}/theme-analysis", headers=H).json()["themes"]
    r = raka.post("/api/v1/me/consents/withdraw", json={"purpose": "journal_nlp", "action": "withdraw"}, headers=H)
    assert r.json()["state"] == "withdrawn"
    db.expire_all()
    assert db.scalar(select(func.count()).select_from(JournalThemeSuggestion)) == 0
    assert raka.post(f"/api/v1/journal-entries/{j['id']}/theme-analysis", headers=H).status_code == 403

    raka.post("/api/v1/me/consents/withdraw", json={"purpose": "checkins", "action": "withdraw"}, headers=H)
    assert raka.post("/api/v1/check-ins", json=CHECKIN, headers=H).status_code == 403

    r = raka.post("/api/v1/me/deletion-requests", headers=H)
    assert r.status_code == 200 and r.json()["status"] == "completed"
    assert r.json()["result_summary"]["removed"]["checkins"] > 0
    db.expire_all()
    rid = uid(db, "siswa18")
    assert db.scalar(select(func.count()).select_from(CheckIn).where(CheckIn.user_id == rid)) == 0
    assert raka.get("/api/v1/me").status_code == 401  # sessions revoked
    # idempotent
    from app.services.privacy import run_deletion
    again = run_deletion(db, rid, "x")
    assert again["removed"]["checkins"] == 0


# 16: no caching of private API responses
def test_16_private_api_not_cacheable(as_user):
    r = as_user("siswa18").get("/api/v1/timeline")
    assert r.headers["cache-control"] == "no-store"


def test_16b_service_worker_never_caches_api():
    import pathlib
    sw = pathlib.Path(__file__).resolve().parents[2] / "web" / "public" / "sw.js"
    text = sw.read_text()
    assert "/api/" in text and "isCacheable" in text


# 17: audit
def test_17_audit_events_for_staff_access_and_actions(as_user, db):
    ka = as_user("konselor_a")
    ref_id = ka.get("/api/v1/staff/referrals").json()[0]["id"]
    ka.get(f"/api/v1/staff/referrals/{ref_id}")
    r = ka.post(f"/api/v1/staff/referrals/{ref_id}/events",
                json={"to_status": "follow_up_scheduled", "note_category": "pertemuan_dijadwalkan"}, headers=H)
    assert r.status_code == 200 and r.json()["status"] == "follow_up_scheduled"
    actions = set(db.scalars(select(AuditEvent.action).where(AuditEvent.object_ref == ref_id)))
    assert {"staff.referral.view", "staff.referral.update"} <= actions
    # Invalid transitions rejected
    assert ka.post(f"/api/v1/staff/referrals/{ref_id}/events", json={"to_status": "received"},
                   headers=H).status_code == 409
    # Free-text diagnosis field does not exist
    assert ka.post(f"/api/v1/staff/referrals/{ref_id}/events",
                   json={"to_status": "in_progress", "note_category": "depresi berat"}, headers=H).status_code == 422


def test_17b_audit_never_contains_journal_text(as_user, db):
    raka = as_user("siswa18")
    raka.post("/api/v1/journal-entries", json={"content": "RAHASIA-unik-123"}, headers=H)
    details = " ".join(filter(None, db.scalars(select(AuditEvent.detail))))
    assert "RAHASIA" not in details


# 18: synthetic labelling
def test_18_demo_data_is_flagged_synthetic(as_user, db):
    # Team decision (DECISIONS D17): visible "DEMO" labels were removed from the UI for the pitch video,
    # but every record stays machine-flagged as synthetic and no real user can exist.
    raka = as_user("siswa18")
    me = raka.get("/api/v1/me").json()
    assert me["is_synthetic"] and me["org"]["is_synthetic"] and me["demo_mode"] is True
    assert all(c["is_synthetic"] for c in raka.get("/api/v1/check-ins").json())
    assert db.scalar(select(func.count()).select_from(User).where(User.is_synthetic.is_(False))) == 0
    opts = raka.get("/api/v1/support-options").json()
    # No claim that a real person was notified while real delivery is off (AGENTS §6)
    assert "Tidak ada notifikasi" in opts["notice"] and opts["real_delivery_enabled"] is False
    assert all(o["contact_verified"] is False and o["response_expectation"] is None for o in opts["options"])


# misc security
def test_csrf_header_required_for_mutations(as_user):
    raka = as_user("siswa18")
    r = raka.post("/api/v1/check-ins", json=CHECKIN)
    assert r.status_code == 403 and r.json()["error"]["code"] == "csrf_failed"


def test_unauthenticated_and_revoked_sessions(as_user, db):
    from fastapi.testclient import TestClient

    from app.main import app
    assert TestClient(app).get("/api/v1/me").status_code == 401
    ka = as_user("konselor_a")
    a = login("admin")
    a.patch(f"/api/v1/admin/staff/{uid(db, 'konselor_a')}", json={"status": "disabled"}, headers=H)
    assert ka.get("/api/v1/staff/referrals").status_code == 401


def test_checkin_idempotent_retry_and_skips(as_user):
    raka = as_user("siswa18")
    payload = {"sleep": 2, "client_request_id": "retry-abc-123"}
    r1 = raka.post("/api/v1/check-ins", json=payload, headers=H)
    r2 = raka.post("/api/v1/check-ins", json=payload, headers=H)
    assert r1.status_code == 201 and r2.status_code == 200 and r1.json()["id"] == r2.json()["id"]
    assert r1.json()["mood"] is None  # skipped item stays explicitly missing
    assert raka.post("/api/v1/check-ins", json={"sleep": 9}, headers=H).status_code == 422


def test_validation_errors_do_not_echo_values(as_user):
    r = as_user("siswa18").post("/api/v1/check-ins", json={"sleep": "SECRET-VALUE"}, headers=H)
    assert r.status_code == 422 and "SECRET-VALUE" not in r.text


def test_demo_login_disabled_outside_demo_mode(monkeypatch):
    from fastapi.testclient import TestClient

    from app.config import get_settings
    from app.main import app
    monkeypatch.setattr(get_settings(), "demo_mode", False)
    r = TestClient(app).post("/api/v1/auth/demo-session", json={"account": "siswa18"}, headers=H)
    assert r.status_code == 404


def test_migrations_build_from_empty_database(tmp_path):
    from alembic import command
    from alembic.config import Config
    import pathlib
    root = pathlib.Path(__file__).resolve().parents[1]
    cfg = Config(str(root / "alembic.ini"))
    cfg.set_main_option("script_location", str(root / "alembic"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{(tmp_path / 'm.db').as_posix()}")
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "base")


# Prevention rules
def test_one_checkin_per_local_day(as_user):
    raka = as_user("siswa18")
    assert raka.get("/api/v1/check-ins/today").json()["checkin"] is None
    first = raka.post("/api/v1/check-ins", json=CHECKIN, headers=H)
    assert first.status_code == 201
    second = raka.post("/api/v1/check-ins", json=CHECKIN, headers=H)
    assert second.status_code == 409 and second.json()["error"]["code"] == "already_checked_in_today"
    today = raka.get("/api/v1/check-ins/today").json()
    assert today["checkin"]["id"] == first.json()["id"] and today["next_available_at"].endswith("Z")
    # Editing today's check-in is still allowed
    assert raka.patch(f"/api/v1/check-ins/{first.json()['id']}", json={"mood": 5}, headers=H).json()["mood"] == 5
    # Another user is unaffected
    assert login("siswa19").post("/api/v1/check-ins", json=CHECKIN, headers=H).status_code == 201


def test_no_duplicate_open_referral_to_same_recipient(as_user):
    raka = as_user("siswa18")
    opts = raka.get("/api/v1/support-options").json()["options"]
    bk, pkpr = opts[0], opts[1]
    first = raka.post("/api/v1/referrals", json={"target_org_id": bk["org_id"], "confirm_reviewed": True}, headers=H)
    assert first.status_code == 201
    dup = raka.post("/api/v1/referrals", json={"target_org_id": bk["org_id"], "confirm_reviewed": True}, headers=H)
    assert dup.status_code == 409 and dup.json()["error"]["code"] == "open_referral_exists"
    after = {o["org_id"]: o for o in raka.get("/api/v1/support-options").json()["options"]}
    assert after[bk["org_id"]]["open_referral_id"] == first.json()["id"]
    # A different recipient is still allowed
    assert raka.post("/api/v1/referrals", json={"target_org_id": pkpr["org_id"], "confirm_reviewed": True},
                     headers=H).status_code == 201
    # After cancelling, a new request to the same recipient is allowed again
    raka.post(f"/api/v1/referrals/{first.json()['id']}/cancel", headers=H)
    assert raka.post("/api/v1/referrals", json={"target_org_id": bk["org_id"], "confirm_reviewed": True},
                     headers=H).status_code == 201


def test_empty_checkin_rejected(as_user):
    r = as_user("siswa18").post("/api/v1/check-ins", json={"note": "cuma catatan"}, headers=H)
    assert r.status_code == 422 and r.json()["error"]["code"] == "empty_checkin"


def test_guardian_pending_does_not_offer_visual_consent(as_user):
    student = as_user("siswa17")
    capabilities = student.get("/api/v1/me").json()["capabilities"]
    assert capabilities["visual_reflection"] == "guardian_pending"
    response = student.post("/api/v1/me/consents", headers=H, json={
        "purpose": "visual_processing", "action": "grant",
    })
    assert response.status_code == 403
