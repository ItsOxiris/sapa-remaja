# Decisions

| # | Decision | Alternatives | Consequences / open risk |
|---|---|---|---|
| D1 | **Under-18 profiling is double-locked.** The DB flag defaults off, and enabling it needs approval metadata **and** env `SAPA_LEGAL_GATE_CLEARED=true`. | DB flag only | An admin cannot accidentally enable child profiling. Lifting the lock requires a deployment change, which is intended. |
| D2 | **`DEMO_SYNTHETIC_AI_SANDBOX`.** Simulated AI output runs only for *synthetic* accounts aged 18–19 in demo mode. Under-18 synthetic accounts stay blocked. | Show simulated output to all demo accounts (allowed by PRD FR-030) | The demo shows both the feature and the legal gate. It is stricter than the PRD minimum. |
| D3 | **Isolation Forest is complemented by a robust-deviation check** (median/MAD z ≥ 2.5 against the same personal baseline). | IF only | IF gives out-of-range values the same path length as boundary values, so a stable 4 → 1 drop was **missed** in testing. The complement is transparent and documented in the model card. |
| D4 | A **sustained-change rule**: the majority of the 3 most recent check-ins must be unusual. | Flag any single unusual check-in | Fewer one-off false alerts. A short-lived change may not be reflected. |
| D5 | Missed check-ins and calendar gaps are **not features**. Skipped items are imputed with the person's own median and raise uncertainty. | Time-gap features | Required by PRD FR-015 / AGENTS §2. |
| D6 | The journal-theme analyzer is a **deterministic keyword mock**, clearly labelled. The IndoBERT adapter is an interface stub raising `ModelUnavailable`. | Download an IndoBERT checkpoint | No checkpoint, licence, task definition or evaluation exists yet (PRD Open Decision #11). We do not invent one. |
| D7 | **MediaPipe endpoint exists but always returns 403.** It never reads the body. | Omit the endpoint | Lets tests prove the gate. There is no image path to leak. |
| D8 | Referral consent is **per request**: confirming the review creates a `ConsentRecord(referral_sharing)` tied to that referral. | Global toggle | Avoids a standing "share" permission. Users cannot "withdraw" it globally, and the UI says so. |
| D9 | Staff follow-up uses **fixed note categories** only. | Free-text notes (FR-061 P1) | Free text needs partner agreement on visibility, retention and clinical-record status. There is no diagnosis entry point. |
| D10 | **Postgres driver = `pg8000`** (pure Python). | psycopg (libpq) | The development machine's Windows Application Control blocks libpq DLLs. `pg8000` behaves the same for this app. |
| D11 | Tests use **SQLite** via `create_all`, plus a dedicated test that runs Alembic `upgrade head` / `downgrade base` on an empty DB. | Testcontainers Postgres | Fast and offline. The Postgres migration was also run manually against Docker Postgres. |
| D12 | Deletion is **hard delete** of private content. Referrals already opened by a service are retained and de-linked (`requester_id = NULL`). Consent and audit records are kept. | Soft delete | Matches AGENTS §8. The referral retention period is **unconfigured**, awaiting partner and legal input. |
| D13 | Staff see the requester's **display name + age band** in referrals. | Fully anonymous referrals | The service needs to contact the person. This is disclosed on the review screen. Pending partner policy (Open Decision #8). |
| D14 | Next.js `cacheComponents` disabled; private pages are client-rendered. | Server components with caching | Avoids any server-side caching of per-user data. |
| D15 | Port **3100** for the web app. | 3000 | Port 3000 is used by another local project on the development machine. |
| D16 | **No real partner contacts, hotline numbers or SLAs.** The team's proposed Healing119.id crisis route is recorded here only, pending partner verification. | Show it in the UI | AGENTS §2 forbids unverified contacts in the UI. |

## Open decisions (from PRD §19), still unresolved

Partner schools and Puskesmas; the age-verification and guardian procedure (including age 17); the Art. 19 interpretation; whether a chronological log is permitted for minors; check-in wording and scale; the safeguarding and urgent-disclosure protocol; recipient capacity; the exact share fields; retention periods; the hosting location; the IndoBERT checkpoint and taxonomy; whether MediaPipe is needed at all; accessibility priorities; and ethics review for usability research.
