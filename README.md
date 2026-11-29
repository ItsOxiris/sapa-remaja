# SAPA Remaja AI — prototype

**Personalized Wellbeing Pattern Detection and Referral** · Team PKSMW · STACK 2026 (Case 2 — Stronger Communities and Everyday Services)

SAPA Remaja AI helps adolescents (15–19) reflect on changes in their **own** self-reported wellbeing over time and, **when they choose**, ask a school counsellor (Guru BK) or the Puskesmas PKPR team for human support, sharing only what they select.

> ⚠️ **Synthetic-data prototype.** Not a diagnostic, therapeutic, or emergency service. Do not use it with real adolescents until every gate in [docs/RELEASE_GATES.md](docs/RELEASE_GATES.md) is signed off. Under-18 AI profiling is hard-locked off (PP 17/2025 Art. 19).

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 16 (App Router, TypeScript), Tailwind CSS 4, installable PWA (static-only service worker) |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic |
| Database | PostgreSQL 17 (Docker) · SQLite for automated tests |
| AI | scikit-learn Isolation Forest + robust-deviation check (own baseline only, fitted per user at request time) · keyword journal-theme prototype behind an IndoBERT interface · MediaPipe Face Landmarker + a small expression-resemblance MLP, both **on-device** (the student confirms or corrects the estimate; nothing is uploaded or stored) |

## Run locally

Prerequisites: Docker Desktop, Python 3.12, Node.js 20+.

```bash
# 1. Database
docker compose up -d db                      # Postgres on 127.0.0.1:5433

# 2. Backend
cd backend
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt     # macOS/Linux: .venv/bin/python
cp .env.example .env
.venv/Scripts/python -m alembic upgrade head
.venv/Scripts/python -m app.seed --reset                    # synthetic DEMO data (rebuilds the DB)
.venv/Scripts/python -m uvicorn app.main:app --port 8000    # API docs: http://127.0.0.1:8000/docs

# 3. Frontend (new terminal)
cd web
npm install
npm run dev -- -p 3100                       # or: npm run build && npm start -- -p 3100
```

Open **http://localhost:3100** → *Masuk* → pick an account.

On Windows, `start-sapa.bat` (repo root) does steps 2–3 in one go and prints the LAN address; run `start-sapa.bat rebuild` after frontend changes.

**Phone on the same Wi-Fi:** the camera needs HTTPS, so also run `cd web && npm run lan:https` and open `https://<laptop-IP>:3443` (accept the self-signed certificate warning once).

> Windows note: this machine's Application Control policy blocks some native binaries (venv `.exe` launchers, `psycopg`'s libpq DLL, Git's `libcurl`). That is why the commands use `python -m …` and the pure-Python `pg8000` Postgres driver.

### Demo accounts (all synthetic)

| Account | Who | What it demonstrates |
|---|---|---|
| `siswa18` | Raka Pratama, 18–19, SMA Mitra 1 | Full consent; 10 weeks of check-ins with a recent drop in sleep/energy/mood → pattern reflection |
| `siswa16` | Nadia Putri, 15–16 | Guardian confirmed; AI reflection **blocked by the under-18 legal gate** |
| `siswa17` | Dimas Aditya, 17 | Guardian confirmation **pending** → recording blocked (Art. 9 pathway) |
| `siswa19` | Sari Lestari, 18–19, SMA Mitra 2 | Little history → no trend is fabricated |
| `konselor_a` / `konselor_b` | Bu Rina Wulandari / Bu Dewi Lestari, Guru BK | See only their own school's referrals; agenda, profile and meeting confirmation |
| `pkpr` | Puskesmas PKPR team | Sees only PKPR referrals from schools in its catchment |
| `admin` | Project operator | Flags, orgs, staff, consent versions, contacts, audit — **no journal access** |

### Suggested 2-minute demo path

1. `siswa18` → **Beranda** → tap the centre **Check-in** button → six questions → review → save.
2. **Perjalanan → Refleksi pola** → plain-language reflection with date range, uncertainty and own-baseline chart → *Ya, sesuai / Tidak sesuai / Sembunyikan*.
3. **Refleksi visual** → separate consent → camera → 478-point face mesh → 2 s relaxed + 3 s expression → "ekspresimu tampak mirip …" with confidence → the student confirms or corrects → optional note saved to the journal.
4. **Dukungan** → Bu Rina's profile → *Minta dukungan* → tick what to share → review the exact packet → send → propose a meeting time.
5. Sign in as `konselor_a` → home agenda → open the request (only the ticked items) → record status, confirm the meeting.
6. `siswa16` shows the under-18 legal gate; `admin` → **Feature Flags** shows under-18 profiling 🔒 locked.

The 2-minute semifinal video of this path is built in [`video/`](video/README.md).

## Tests

```bash
cd backend && .venv/Scripts/python -m pytest -q        # 36 tests: consent/age gates, AI gates, IDOR, staff scope,
                                                        # payload minimisation, withdrawal/deletion, appointments, audit
cd web && npm run lint && npx tsc --noEmit && npm test  # 11 tests: service-worker cache exclusion, face patterns, expression model
```

## Repository map

```
backend/app/        config, models, gates (age/consent/AI), flags, security, services/, routers/, ml/, seed
backend/alembic/    migrations
backend/tests/      MASTER_PROMPT §14 scenarios
web/app/            (remaja)/ adolescent PWA · staff/ · admin/ · masuk/ (demo sign-in)
web/lib/            typed API client + contracts, Indonesian copy
web/public/sw.js    static-only service worker
ml/expression/      expression-model extraction, training and REPORT.md
video/              Remotion project for the semifinal video (voice, captions, score)
docs/               architecture, decisions, model cards, security & privacy, release gates, PRD, master prompt
docs/proposal-assets/  figures, phone mockups, logo elements, development plan text
```

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — components, trust boundaries, data flow
- [docs/DECISIONS.md](docs/DECISIONS.md) — choices, alternatives, open risks
- [docs/AI_MODEL_CARDS.md](docs/AI_MODEL_CARDS.md) — intended and prohibited use, limitations
- [docs/SECURITY_PRIVACY.md](docs/SECURITY_PRIVACY.md) — threat model, data map, retention
- [docs/RELEASE_GATES.md](docs/RELEASE_GATES.md) — feature-flag matrix, blockers, approvals still needed
- [ml/expression/REPORT.md](ml/expression/REPORT.md) — expression-model data, results and limits (45.5% external-test accuracy, chance 14.3%)
- [AGENTS.md](AGENTS.md) · [docs/PRD.md](docs/PRD.md) · [docs/MASTER_PROMPT.md](docs/MASTER_PROMPT.md) — source specifications

## Rules worth showing in the demo

- **One check-in per day (WIB).** After checking in, the app offers *"Ubah jawaban hari ini"* instead of a new check-in (server returns 409 otherwise).
- **One open support request per recipient.** The support page links to the open request's status instead of letting the user send a duplicate.
- Before recording, reset the data with `python -m app.seed --reset` (from `backend/`) so Raka has a fresh day.

> The UI intentionally shows no "DEMO" labels (team decision, see `docs/DECISIONS.md` D17). All data is still synthetic and flagged `is_synthetic` in the database.
