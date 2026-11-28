# AI model cards

All three components are **experiments**. None has been validated on real data. **Do not claim accuracy, clinical validity or benefit.** Synthetic test results say nothing about real-world performance.

---

## 1. WellbeingPatternAnalyzer — `iforest-v1-synthetic-0.1`

**Code:** `backend/app/ml/pattern.py` · **Gate:** `gates.ai_gate(user, "pattern")`

**Intended use.** Tell a person, in plain tentative language, that their *own* recent self-reported answers differ from their *own* earlier answers, so they can reflect. The person can confirm it, mark it as not matching, or hide it.

**Prohibited use.**
- Diagnosis, screening, risk scoring, or a probability of any condition.
- Peer or population comparison, or ranking.
- Staff dashboards.
- Automatic referral, alert or notification.
- Any access-control decision.
- Under-18 accounts unless the legal gate is formally cleared.

**Inputs.** The six domains (sleep, mood, energy, concentration, interest, social), each 1–5 or skipped, taken from the person's own submitted check-ins in time order. Only check-ins with at least 3 answered items are "usable".

**Method.**
1. Baseline = all usable check-ins except the most recent 3. Recent window = the most recent 3.
2. Warm-up: the baseline must contain at least `SAPA_PATTERN_MIN_BASELINE` (default 6) check-ins, otherwise the status is `insufficient_history`. **This is an engineering gate, not a clinical threshold.**
3. Skipped values are imputed with the person's own baseline median. The fraction of missing values is recorded and raises uncertainty.
4. Fit `IsolationForest(n_estimators=200, contamination=0.1, random_state=42)` on the baseline.
5. A recent point is unusual if IF predicts −1 **or** its robust z-score `|x − median| / (1.4826·MAD + 0.5)` is ≥ 2.5 on any domain. The second check exists because IF cannot score values outside the training range as more anomalous than boundary values (see DECISIONS D3).
6. The result is reported only if most recent points are unusual (sustained change). Explanations list domains where the recent mean differs from the baseline mean by at least 1 point and by at least one baseline-std+0.5 unit. Domains skipped across the whole recent window are never mentioned.

**Outputs.**
- `status`: one of `ok`, `no_notable_change`, `insufficient_history`, `unavailable`, `blocked`.
- Observation text, observation window, the domains involved (baseline mean vs recent mean), and uncertainty (`sedang` or `tinggi`; never "low").
- Model version and input metadata, stored in `model_runs`.
- **Raw anomaly scores are never stored or returned.**

**Explicitly not used.** Time gaps and missed check-ins; other people's data; journal text.

**Validation status.** Synthetic unit tests only:
- stable values with long gaps → no change;
- skipped domains → no claim about them;
- an abrupt drop in seeded demo data → observation;
- failure or timeout → honest `unavailable`.

Still needed: an evaluation design with professionals, false-alert burden, subgroup and fairness review, and real-data protocol approval.

**Known limitations.**
- A 1–5 scale is coarse.
- Small baselines are unstable.
- Gradual drift is absorbed into the baseline.
- Contextual changes (exam weeks, holidays) look like "change".
- The thresholds are arbitrary engineering values.
- Reporting "no notable change" could create false reassurance. The UI therefore always says this does not mean everything is fine and keeps the support option visible.

---

## 2. JournalThemeAnalyzer — `keyword-demo-0.1` (mock) / IndoBERT (interface only)

**Code:** `backend/app/ml/themes.py` · **Gate:** `ai_gate(user, "journal_nlp")` + separate `journal_nlp` consent

**Intended use.** Optionally suggest broad, non-diagnostic *topics* that appear in an entry the user chose to analyse. The user accepts, rejects or deletes each suggestion.

**Taxonomy (draft, needs review):** tugas_sekolah, tidur_istirahat, pertemanan, keluarga_rumah, kegiatan_harian.

**Prohibited.** Emotion or sentiment inference as a proxy for mental state; personality labels; diagnosis; any self-harm or suicide classifier; sending text to third-party APIs; sharing suggestions with staff; building a durable profile.

**Current implementation.** A deterministic keyword matcher, labelled **SIMULASI · Dibuat mesin · Bukan diagnosis**. It returns the matching sentence as the evidence span. `IndoBertThemeAnalyzer` raises `ModelUnavailable` until a licensed checkpoint, task definition and evaluation exist.

**Failure behaviour.** The journal is saved normally. Analysis returns `unavailable` with no themes.

---

## 3. VisualReflectionProcessor — MediaPipe (disabled)

**Code:** `backend/app/ml/visual.py`, `POST /api/v1/visual-reflection` · **Flag:** `ALLOW_MEDIAPIPE_VISUAL_REFLECTION` (default off, hard-locked)

**Only permitted future scope.** On-device landmark overlay or framing check, with the reflection written by the user.

**Never allowed.** Emotion recognition, mental-state inference, identity matching, demographic inference, attractiveness or risk scoring; persisting images, thumbnails, landmarks or embeddings. Facial movement does not reliably reveal emotion (Barrett et al., 2019).

**Current behaviour.** The endpoint returns 403 `feature_disabled` without reading the request body. The consent toggle is refused. A test verifies that no image bytes reach the logs.

### Update (28 Nov 2026): on-device visual reflection implemented

- `web/app/(remaja)/refleksi-visual/page.tsx` runs **MediaPipe Face Landmarker** (`@mediapipe/tasks-vision` 1.2.3, Apache-2.0; model `face_landmarker.task` float16 v1, vendored under `web/public/mediapipe/`) **in the browser**.
- What it shows:
  - a 478-point face mesh overlay;
  - technical framing checks (face visible, centred, distance, average frame brightness);
  - a reflection prompt that the **user** answers. The answer can be saved as a journal entry, text only.
- What it never does:
  - request blendshapes or expression coefficients;
  - classify emotion or mental state;
  - send any frame or landmark to the server, or store them.

  `POST /api/v1/visual-reflection` always returns 403.
- Gate:
  - under-18 users are locked out (`under18_legal_gate`);
  - adults need separate `visual_processing` consent;
  - real (non-synthetic) accounts additionally need `ALLOW_MEDIAPIPE_VISUAL_REFLECTION`, which remains hard-locked.
- **Why there is no "depression detection from the face":** facial movement does not reliably indicate emotion (Barrett et al., 2019, cited in the team abstract). The public datasets available are FER2013 and AffectNet, which contain posed emotion labels rather than depression labels, and DAIC-WOZ, which is research-licensed adult interview data. None of them supports a valid adolescent depression screen. The team abstract also states that the feature "does not claim to determine actual emotions or diagnose conditions".

### Update: observable facial-pattern prompts (team decision, see DECISIONS D21)

- The feature now requests MediaPipe **blendshapes** (pretrained by Google; we train nothing) and averages them over a 5-second on-device window.
- `web/lib/face-patterns.ts` turns the averages into **physical descriptions of movement** with a reflection question, for example "Alismu tampak sedikit berkerut." → "Ada yang sedang kamu pikirkan…?". Inputs used:
  - mouthSmile
  - browDown
  - browInnerUp
  - eyeSquint/eyeBlink
- It never produces an emotion or mental-state label or a score. `web/tests/face-patterns.test.mjs` fails if any emotion word appears.
- The user then marks the suggestion **Cocok**, or **Kurang cocok** and names their own feeling. Gentle next steps follow, and a support link is always offered.
- Raw scores are discarded when the camera stops. Only text the user chooses to save goes to the journal.
- The thresholds (0.30–0.40) are UI heuristics and are not validated.

### Update: personal baseline (DECISIONS D23)
- The live flow records 2 s of relaxed face, then 3 s of expression.
- Features are shifted by (frame − own relaxed face + training neutral mean).
- Predictions are made per frame and averaged.
- External test, non-neutral photos: **40.7% raw vs 50.4% with personal baseline** (`ml/expression/REPORT.md`).
- Safeguard: if the relaxed window already shows a deliberate smile or surprise, raw and baseline predictions are blended and the user is told the baseline was not ideal.

### Update: mirror averaging and peak frames (DECISIONS D25)
- Each frame is predicted with its mirror image (left/right blendshapes swapped) and the probabilities are averaged. No retraining.
- External test: **45.5% → 48.5%** overall; non-neutral with personal baseline **50.4% → 52.2%**. Small test set (n=132), so treat it as a modest gain.
- Training on mirrored copies was tried and was worse (40.9%), so it was rejected.
- Only the most expressive half of the expression window is used; the relaxed baseline is a per-feature median after 0.4 s.
