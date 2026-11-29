# Staff workspace and counselor profiles

Synthetic demo only. The student-facing profile is limited to staff in the student's school / PKPR catchment; editable profile data belongs to the authenticated staff account. Default profile text, location and weekday hours are examples until saved by staff. Phone is always masked and non-dialable. Topic selection is local to the view and never automatically shared.

Appointment requests belong to a service/referral, not a personally assigned counselor. Weekly availability uses WIB and 30-minute appointments. Student proposals must fit at least one active service member's hours; the confirming staff member must be available. No real delivery or external notification. Existing confirmed meetings are not automatically cancelled when hours change. Reminder cards are operational only, not mental health risk scores. The 24-hour unaccepted-request reminder is an illustrative administrative threshold, not an SLA. Inbox search is limited to server-returned rows.

Run migration: `python -m alembic upgrade head`. Run backend tests and frontend lint/typecheck/build before merging. Do not use real student records without release gate approval.
