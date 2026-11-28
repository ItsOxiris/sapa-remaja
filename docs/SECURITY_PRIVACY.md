# Security & privacy

## Threat model (prototype scope)

| Threat | Control in this build | Test |
|---|---|---|
| IDOR / cross-user access | Every object is loaded with an owner or scope check; "not yours" returns the same 404 as "missing" | `test_05_06_*` |
| Cross-school / cross-catchment staff access | `staff_scope_clause` in SQL; denied attempts are audited | `test_07_08_*` |
| Privilege escalation via client fields | No endpoint accepts role, org, owner or age from the client; role guards on routers | `test_02_*` |
| Flag bypass | Flags are read server-side in `gates.py`; under-18 flags hard-locked | `test_01_*`, `test_02b_*` |
| CSRF | SameSite=Strict cookie + required `X-SAPA-CSRF` header on mutations | `test_csrf_*` |
| Stolen / stale sessions | Opaque random tokens, hashed at rest, TTL, revoked on logout, staff disable, and deletion | `test_unauthenticated_and_revoked_sessions` |
| Brute force / abuse | In-memory per-IP rate limits on login, referral, export and delete (single-process only) | — |
| Sensitive data in logs | JSON logger logs only the route template, status and correlation ID; bodies are never logged; key-based redaction; validation errors list field names only | `test_14_*`, `test_validation_errors_*` |
| Sensitive data in audit | Audit `detail` carries only counts and states, never content | `test_17b_*` |
| PWA cache leakage | API responses use `Cache-Control: no-store`; the service worker caches static assets only | `test_16_*`, `web/tests/sw.test.mjs` |
| Over-sharing in referrals | Default packet = contact preference only; items must be explicitly selected and owned | `test_09_10_*` |
| AI-triggered actions | AI services never import referral or notification code | `test_11_*` |
| Duplicate submissions on retry | `client_request_id` unique per user | `test_checkin_idempotent_*` |

## Data map

| Data | Purpose | Visibility | Retention (prototype) |
|---|---|---|---|
| Age band (no date of birth), guardian status | Consent pathway | Self; admin (demo metadata) | Until deletion |
| Check-ins | Self-reflection, own-baseline experiment | **Self only** | Hard-deleted on account deletion |
| Journal | Self-expression | **Self only** | Hard-deleted on account deletion |
| Theme suggestions | Optional, consented | Self only | Deleted on NLP withdrawal, edit, or deletion |
| Pattern observations | Optional reflection | Self only | Deleted on check-in consent withdrawal or deletion |
| Referral packet | Human support | Requester + scoped recipient | Unopened: deleted with account. Opened: retained per partner policy (**unconfigured**) and de-linked |
| Consent records | Evidence | Self (export), operators | Retained as evidence (period **unconfigured**) |
| Audit events | Accountability | Admin | Retained (period **unconfigured**); no content |
| Images | — | — | **Never received or stored** |

No geolocation, contacts, device telemetry, analytics, ads or session replay are collected.

## Rights workflows

- **Export:** `POST /me/data-export-requests` returns JSON immediately and is recorded as a `DataRequest` plus an audit event.
- **Withdrawal:** `POST /me/consents/withdraw` appends a `withdrawn` record. Optional processing stops right away and derived AI artefacts are deleted.
- **Deletion:** `POST /me/deletion-requests` runs the idempotent `run_deletion()`, revokes sessions, and returns what was removed and what remains and why.

## Not done (needed before any real use)

- TLS, and encryption at rest for sensitive columns with managed keys.
- Least-privilege database roles; encrypted backups with a documented expiry.
- A distributed rate limiter; a real authentication provider (demo login must be off).
- A dependency and secret scanning pipeline; a penetration test.
- Incident-response and breach-notification procedures (UU PDP).
- A device-sharing risk review.
