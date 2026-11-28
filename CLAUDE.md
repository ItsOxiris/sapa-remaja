# CLAUDE.md: session context for SAPA Remaja AI

Read this first in every new session. Then read `AGENTS.md` (repository rules) and `docs/DECISIONS.md` (where the team has deliberately deviated from those rules).

## 1. What this is
- **SAPA Remaja AI**, "Personalized Wellbeing Pattern Detection and Referral", by team **PKSMW**.
- Competition: **STACK 2026** hackathon (GDGoC ITB), **Case 2: Stronger Communities and Everyday Services**.
- The abstract round scored **91/100**. Judge comment: pattern monitoring is the differentiator; consent and professional oversight are well handled; *direct validation with schools is still needed*.
- **Semifinal deadlines:**
  - Payment by **29 Nov 2026, 22:00 WIB**.
  - Submission on **30 Nov 2026**:
    - Proposal PDF in English: max 10 content pages, A4, 11–12 pt, 1.15 spacing, 2.5 cm margins. Required sections: Identity / Problem / Solution / Technical Design / Development Plan / Validation & Impact / References & Declaration.
    - Video: max 2 minutes, at least 1080p, English narration or subtitles. It must show team, problem, solution, the prototype flow, and what is done vs what remains.
- **Team:**
  - Muhammad Farrel Krisnanegara (leader)
  - Naufalziyadh Alif Bintang Shaeky ("falz", the person usually driving these sessions)
  - Muhammad Ismail Rizky
  - Tetah ("teta")
- Users of the product:
  - adolescents 15–19 in up to two partner schools in one Bandung Puskesmas catchment;
  - school counsellors (Guru BK);
  - the Puskesmas PKPR team.

## 2. How to work with this user (important)
- **Chat in Bahasa Indonesia**, casual and clear. Product UI copy is Indonesian; the proposal and video are English.
- **Git:**
  - Commit as the user's identity (Oxiris). **Never add a `Co-Authored-By: Claude` line or any Claude attribution** to commits or PRs.
  - **Commit and push after every finished stage.**
- Remote: `git@github.com:ItsOxiris/sapa-remaja.git` over **SSH**. HTTPS does not work on this laptop. The repo is **public**.
- The user prefers that you act rather than ask, but say so plainly when something is unsafe or not possible.
- The user wants the app to **look like a real product**: no visible "DEMO / sintetis / simulasi" labels in the UI (D17). Data is still flagged `is_synthetic` in the DB and tests check that.
- Before every recording or demo, reset the data with `cd backend && .venv/Scripts/python -m app.seed --reset`.

## 3. Laptop quirks (Windows, App Control policy)
- Windows **Application Control blocks** native binaries and DLLs:
  - venv `.exe` shims, so always use `.venv/Scripts/python -m <tool>` (e.g. `-m alembic`, `-m uvicorn`, `-m pytest`);
  - the psycopg/libpq DLL, so the Postgres driver is **pg8000**;
  - Git's `libcurl`, so use SSH for git;
  - matplotlib and greenlet DLLs, so charts are built as HTML/SVG and rendered with Edge, and Playwright uses the **Node** `playwright-core` with `channel: "msedge"`, not the Python version.
- Port **3000 is used by another project** (ColdTrack). SAPA web runs on **3100**, the API on **8000**, Postgres (Docker) on **5433**.
- `next start` leaves a child `node` process running when the background task is stopped. Before restarting, free port 3100 by killing only the process whose command line contains `sapa-remaja-ai`.
- In Python heredocs, beware `\f` in Windows paths: it becomes a form-feed character. Use raw strings or `chr(92)`.

## 4. Run it
```bash
docker compose up -d db                                   # Postgres 17 on 127.0.0.1:5433
cd backend && .venv/Scripts/python -m alembic upgrade head
.venv/Scripts/python -m app.seed --reset                  # synthetic accounts and data
.venv/Scripts/python -m uvicorn app.main:app --port 8000
cd ../web && npm run build && npx next start -p 3100      # http://localhost:3100
```

Tests:
- `cd backend && .venv/Scripts/python -m pytest -q`: **29 pass**
- `cd web && npm run lint && npx tsc --noEmit && npm test`: **11 pass**

Accounts (sign in on `/masuk`):

| Account | Who | What it shows |
|---|---|---|
| `siswa18` | Raka, 18 | Full features; 10 weeks of check-ins with a recent drop → pattern reflection |
| `siswa16` | Nadia, 16 | AI locked (under 18) |
| `siswa17` | Dimas, 17 | Guardian confirmation pending → recording blocked |
| `siswa19` | Sari | Little history |
| `konselor_a` / `konselor_b` | Guru BK, SMA Mitra 1 / 2 | Staff view, own school only |
| `pkpr` | Puskesmas Mitra Bandung | Staff view, own catchment only |
| `admin` | Admin | Configuration, no journal access |

## 5. Architecture (short)
- `backend/` FastAPI + SQLAlchemy + Alembic. Key modules:
  - `gates.py`: age, consent and AI gates (server-side). Under-18 profiling is hard-locked unless `SAPA_LEGAL_GATE_CLEARED`.
  - `flags.py`: feature flags.
  - `services/`: ai, referrals, privacy.
  - `routers/`.
  - `ml/pattern.py`: Isolation Forest plus a robust-deviation check against the student's own baseline.
  - `ml/themes.py`: keyword theme mock behind an IndoBERT interface.
- `web/` Next.js 16 (App Router, `cacheComponents` off), Tailwind 4. Key paths:
  - `lib/api.ts`: the only API client.
  - `lib/types.ts`: mirrors `schemas.py`.
  - `app/(remaja)/`: student pages.
  - `app/staff/`, `app/admin/`, `app/masuk/`.
  - `public/sw.js`: caches static files only.
- **Visual reflection** (`app/(remaja)/refleksi-visual/page.tsx`): MediaPipe Face Landmarker **on-device**. It shows a 478-point mesh, observes 52 blendshapes for 5 seconds, then shows:
  - (a) the observed facial movements (`lib/face-patterns.ts`);
  - (b) an expression-resemblance estimate from `public/models/expression.json` via `lib/expression-model.ts`.

  The user confirms or corrects it. It is 18+ only, needs separate consent, uploads and stores nothing, and the server endpoint always returns 403.
- **Expression model** (`ml/expression/`): `extract.mjs` (MediaPipe in headless Edge) → `train.py` (scikit-learn) → `REPORT.md`.
  - Training data: Kaggle `fahadullaha` (CC BY 4.0).
  - External test only: Kaggle `tapakah68` (CC BY-NC-ND, never trained on or redistributed).
  - Raw datasets live in `C:\STACK\datasets\`, outside the repo.
  - Deployed MLP 64-32: **external accuracy 45.5%** (chance 14.3%). With the **personal baseline** (2 s relaxed face → 3 s expression, D23), non-neutral accuracy rises from 40.7% to **50.4%**; mirror averaging + peak frames (D25) raise overall to **48.5%** and non-neutral to **52.2%**. Recall: happy 89, neutral 74, surprise 74, disgust 33, sad 32, angry 11, fear 5.
- Design: **SAPA Remaja pastel preset** (from the user's `pastel-mobile-uiux` skill, D28): Lavender `#F3F0FF` canvas, Periwinkle `#D9DFFC`, Violet `#9C91E8`, Sky `#59BBD4`, Midnight `#141B35` text and hero cards. Primary CTA = violet→sky gradient pill; white text only on the deeper stops `#6C5FD6 → #247A93` (AA). Font: Plus Jakarta Sans. Token names in `globals.css` are kept: sea = violet (primary), sand = lavender neutrals, ink = midnight, dusk = sky, sun = violet accent; utilities `.bg-sapa` / `.bg-sapa-soft`. Earlier palettes (MP076 green, neon lime, soft mint) are retired.

## 6. Team decisions that override AGENTS.md / PRD (see docs/DECISIONS.md)
- **D17:** no visible demo labels in the UI.
- **D18:** one check-in per WIB day; editing today's entry is allowed.
- **D19:** one open referral per recipient.
- **D28:** pastel lavender/violet/sky rebrand from the user's skill.
- **D25–D27:** mirror averaging + peak frames; no streaks (rotating optional note prompt, radar of today's answers); check-in is the raised centre nav button, home shows no duplicated nav tiles.
- **D21 / D22:** the camera shows facial-movement observations **and** an expression-resemblance estimate with confidence and accuracy, which the user validates.
  - Never say "emotion detection" or "depression detection"; say "expression resemblance".
  - No label is shown below 40% confidence.
  - Never stored, never sent to staff, never used in referrals.
- The early-warning differentiator is **pattern reflection on check-ins** (Isolation Forest), **not** the face feature. The camera is a "sweetener".

## 7. Proposal and video assets
- `docs/PROPOSAL_PROMPT.md`: a complete prompt for Claude web + Canva. It edits a Canva copy of the old "ColdTrack AI" proposal into the SAPA proposal (palette, ≤ 10 pages, full English draft, `[FILL]` placeholders, figure placement, GitHub links).
- `docs/proposal-assets/figures/fig1–fig7.png`:
  - fig1: accuracy
  - fig2: recall
  - fig3: confusion matrix
  - fig4: pattern example
  - fig5: architecture
  - fig6: journey
  - fig7: key numbers
- Regenerate them with `PW_CORE=<playwright-core path> node docs/proposal-assets/make_figures.mjs <raka.json>`. Export `raka.json` from the DB using only `source == synthetic_seed` rows.
- `docs/proposal-assets/screenshots/01–26-*.png`: app screenshots at phone size (390×844 @2x) in journey order, regenerated with the SAPA pastel palette. Re-take them with the Playwright script after UI changes (reset the seed first).
- Reference proposal: `C:\Users\offic\Downloads\ColdTrack AI - Proposal COMPFEST 18.pdf` (evidence-based style, honest metrics, "evidence-based decisions" boxes).
- Original context: `C:\STACK\_context\` (handoff pack: MASTER_PROMPT/AGENTS/PRD; the WhatsApp export with the abstract history and judge screenshots).

## 8. Honest status (what to say is done vs not)
**Done (prototype, synthetic data):**
- Student app: check-in, journal, history, pattern reflection, visual reflection, support request, privacy and consent.
- Staff inbox and status workflow.
- Admin: flags, organisations, staff, consent versions, contacts, audit, retention view.
- Server-side gates and scoping.
- 38 automated tests.
- Trained and evaluated expression model.

**Not done:**
- Isolation Forest accuracy and false-alert evaluation (a synthetic-scenario eval script would be the next quick win).
- IndoBERT: no labelled Indonesian journal dataset.
- Real users and usability testing.
- Partner schools and Puskesmas, verified help contacts, legal review (UU PDP / PP 17/2025).
- Real notifications (SMS/WA).
- Expression accuracy on real phone cameras: unmeasured. The face-mesh flow with a **real face** was only tested with a fake camera.

## 9. Likely next tasks
1. The user tests visual reflection with a real face; tune `MIN_CONFIDENCE` / thresholds if needed.
2. Optional: an Isolation Forest synthetic evaluation (stable / gradual / sudden / missing / noisy), adding a figure and numbers to the proposal.
3. Help with the 2-minute English video script and the demo order (README "Suggested 2-minute demo path").
4. Fill the proposal `[FILL]` items: roles, contributions, Final Day tasks, AI-assistance declaration.
