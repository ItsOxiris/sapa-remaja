# Architecture

```
 Browser (PWA)                         Next.js server (:3100)               FastAPI (:8000)                    PostgreSQL
 ┌───────────────────────┐  same-    ┌─────────────────────┐  rewrite  ┌──────────────────────────┐       ┌─────────────┐
 │ (remaja)/ staff/ admin│──origin──▶│ static pages + /api │──────────▶│ routers (thin)           │──────▶│ identity    │
 │ lib/api.ts (typed)    │  cookie   │ proxy, sec. headers │           │ services/ (rules, tx)    │       │ consent     │
 │ sw.js: static only    │           └─────────────────────┘           │ gates.py  flags.py       │       │ check-ins   │
 └───────────────────────┘                                             │ security.py audit.py     │       │ journal     │
                                                                       │ ml/ adapters (timeout)   │       │ referrals   │
                                                                       └──────────────────────────┘       │ audit       │
                                                                                                          └─────────────┘
```

## Trust boundaries

1. **Browser → API.** Nothing from the client is trusted for identity, role, organisation, age, consent or flags. The session cookie (`sapa_session`, HttpOnly, SameSite=Strict, opaque token, SHA-256 hashed at rest) is the only identity input. Every mutation also requires the `X-SAPA-CSRF: 1` header.
2. **Service layer → data.** Every query is scoped to the actor. Adolescents see only their own rows (`user_id == actor`). Staff see referrals through `staff_scope_clause`. Counsellors: their own school plus `recipient_kind=school_counsellor`. PKPR: their own Puskesmas plus `recipient_kind=pkpr`, from schools whose `catchment_puskesmas_id` is theirs. Requests for someone else's object return the same 404 as a missing object.
3. **Domain → AI adapters.** `gates.ai_gate()` decides before any adapter runs. Adapters receive only the actor's own rows, run under a timeout, and on failure return an honest `unavailable`, never an invented result. Adapters cannot reach referral or notification code.

## Request flow: check-in → reflection → referral

1. `POST /check-ins` → `require_purpose(checkins)` (service consent + guardian state + purpose consent) → insert (idempotent on `client_request_id`) → audit event `checkin.create` (no values).
2. `GET /reflections` → `ai_gate("pattern")`:
   - role / service / `checkins` consent;
   - **under 18 → `ALLOW_UNDER18_LONGITUDINAL_PROFILING`** (hard-locked unless `SAPA_LEGAL_GATE_CLEARED`);
   - synthetic account + demo mode + `DEMO_SYNTHETIC_AI_SANDBOX` → simulated; otherwise `ALLOW_ISOLATION_FOREST`.
   
   Then: adapter run → `ModelRun` (metadata only) → optional `PatternObservation` (descriptive text, uncertainty, window, dimensions).
3. `POST /referrals` → `require_service` → recipient must be one of the actor's `support_options` → selected check-ins and journals must belong to the actor → **one transaction**: `Referral`, `ReferralSharedItem` snapshots, `ReferralEvent(submitted)`, per-request `ConsentRecord(referral_sharing)`, `AuditEvent`.
4. Staff: `GET /staff/referrals/{id}` (audited view) → `POST …/events` with a controlled status and note-category set (no free text, no diagnosis field). Transitions are validated server-side.

## Data separation

| Class | Tables | Who can read |
|---|---|---|
| Identity | `users`, `organisations`, `auth_sessions` | self; admin (metadata only) |
| Sensitive wellbeing | `check_ins`, `journal_entries`, `journal_theme_suggestions`, `pattern_observations` | **owner only**; no staff or admin endpoint exists |
| Referral | `referrals`, `referral_shared_items`, `referral_events` | requester; scoped recipient staff |
| Consent evidence | `consent_versions`, `consent_records` | self; admin manages versions |
| Operational | `audit_events`, `model_runs`, `feature_flags`, `partner_contacts`, `data_requests` | admin |

## Frontend

- Client-rendered private pages that fetch from `no-store` API responses. Nothing private goes into `localStorage` or IndexedDB.
- All API calls go through `web/lib/api.ts`, with contracts in `web/lib/types.ts` mirroring `backend/app/schemas.py`.
- `SessionProvider` handles redirects for UX only; the API enforces every rule.
- The page title is always the neutral "SAPA Remaja".
- `public/sw.js` caches only `/_next/static/*`, the icon, the manifest and `offline.html`. It never caches `/api/*` or navigations.

## Local vs production

This repository targets **local demo deployment only** (`docker-compose.yml` runs Postgres; the app runs from source). A production deployment is out of scope and needs separate documentation:

- TLS and `SAPA_COOKIE_SECURE=true`;
- `SAPA_DEMO_MODE=false` and a real authentication provider;
- managed secrets, encrypted storage and backups;
- least-privilege database roles;
- a shared rate limiter (Redis);
- monitoring, plus the release gates.
