# Build progress & resume notes (SAPA Remaja AI prototype)

Source context: `c:\STACK\_context\handoff\sapa_remaja_ai_agent_pack\` (MASTER_PROMPT.md, AGENTS.md, PRD.md)
and the team chat `c:\STACK\_context\wa\_chat.txt`. Deadline: STACK 2026 semifinal video by 29 Nov 2026 night,
submission 30 Nov 2026. Video (≤2 min, English) must show user flow / early prototype + what's done vs remaining.

## Decisions taken
- Monorepo: `backend/` (FastAPI, SQLAlchemy 2, Alembic, scikit-learn) + `web/` (Next.js App Router, TS, Tailwind) + `docs/`.
- DB: PostgreSQL via `docker-compose.yml` (host port 5433) for running; SQLite for automated tests.
- Python venv: `backend/.venv` (deps already installed). Next.js scaffolded in `web/`.
- Next.js proxies `/api/v1/*` -> `http://127.0.0.1:8000` (same-origin cookies).
- Auth: demo-session only (DEMO_MODE), HttpOnly SameSite=Strict cookie `sapa_session`, token hashed in DB,
  CSRF via required header `X-SAPA-CSRF: 1` on mutating requests.
- Feature flags in DB (seeded), server-enforced. Legal-gated flags (ALLOW_UNDER18_*, MEDIAPIPE, STAFF_JOURNAL_ACCESS,
  REAL_REFERRAL_DELIVERY, REAL_USER_REGISTRATION) need approval ref + approver + review date, AND under-18 flags
  additionally need env `SAPA_LEGAL_GATE_CLEARED=true` (default false) -> cannot be enabled in prototype.
- `DEMO_SYNTHETIC_AI_SANDBOX` (on in demo): synthetic ADULT (18-19) accounts get simulated AI output labelled SIMULASI.
  Under-18 accounts: AI blocked even when synthetic (shows legal-gate state).
- Demo accounts: siswa18 (Raka, 18-19, has drift in recent check-ins -> reflection), siswa16 (Nadia, 15-16, guardian
  confirmed, AI blocked), siswa17 (Dimas, 17, guardian pending -> service blocked), konselor_a, konselor_b, pkpr, admin.
- Orgs: "Sekolah Mitra A (DEMO)", "Sekolah Mitra B (DEMO)", "Puskesmas Mitra (DEMO)". No real names/hotlines;
  help contacts show "belum dikonfigurasi" (team proposed Healing119.id — needs partner verification).
- Referral statuses per PRD Appendix A; staff notes = fixed categories only (free text gated, FR-061).
- IDs are uuid hex strings. Times stored naive UTC, serialized with `Z`.
- ML: IsolationForest on person's own baseline (last 3 vs earlier), min history configurable, missing = uncertainty;
  mock keyword theme analyzer (labelled simulation, not IndoBERT); visual processor disabled (403).

## Status
- [x] Context studied, env checked, venv + deps, Next scaffold, compose file
- [x] backend app (models, gates, routers, ml, seed, alembic) — Postgres driver = pg8000 (psycopg DLL blocked by Windows App Control); use `python -m alembic`, not .exe shims
- [x] backend tests (25 pass; test_16b needs web/public/sw.js)
- [x] web UI (adolescent / staff / admin) + PWA + static-only SW — runs on port 3100 (3000 taken by coldtrack)
- [x] docs (README, ARCHITECTURE, DECISIONS, AI_MODEL_CARDS, SECURITY_PRIVACY, RELEASE_GATES, flag matrix)
- [x] pushed to github.com/ItsOxiris/sapa-remaja via SSH (remote = git@github.com:ItsOxiris/sapa-remaja.git; HTTPS libcurl is blocked). Commits authored as user, NO Claude co-author line (user request). Push after every stage.
- Next ideas: screenshot pass in a real browser, Playwright e2e, record demo video (≤2 min, English)
- [x] Round 2 (28 Nov): one check-in/day + one open referral/recipient (server-enforced, tested), MP076 palette restyle,
      visible DEMO labels removed per team (DECISIONS D17). Screenshots via playwright-core + installed Edge (scratchpad).
