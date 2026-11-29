# Staff workspace and counselor profiles

Synthetic demo only. The student-facing profile is limited to staff in the student's school / PKPR catchment; editable profile data belongs to the authenticated staff account. Default profile text, location and weekday hours are examples until saved by staff. Phone is always masked and non-dialable. Topic selection is local to the view and never automatically shared.

Appointment requests belong to a service/referral, not a personally assigned counselor. Weekly availability uses WIB and 30-minute appointments. Student proposals must fit at least one active service member's hours; the confirming staff member must be available. No real delivery or external notification. Existing confirmed meetings are not automatically cancelled when hours change. Reminder cards are operational only, not mental health risk scores. The 24-hour unaccepted-request reminder is an illustrative administrative threshold, not an SLA. Inbox search is limited to server-returned rows.

Run migration: `python -m alembic upgrade head`. Run backend tests and frontend lint/typecheck/build before merging. Do not use real student records without release gate approval.

Confirmation serializes writes per service and requester, so a student cannot hold the same 30-minute slot with both BK and PKPR. Staff decisions include the revision displayed on screen. Closing a referral releases pending or confirmed future slots. The student's export includes appointment records. Account deletion removes those records, including for referrals retained by the service.

Replace the existing prototype carousel photos with appropriately licensed images before public release. Visual reflection displays a live mesh and positioning guidance. Journal entries created from visual reflection contain only text the user explicitly writes and saves.
