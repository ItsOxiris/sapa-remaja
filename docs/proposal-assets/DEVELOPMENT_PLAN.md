# Development Plan: text for proposal page 9

Replaces the leftover ColdTrack timeline ("Kontrak Data / GRU / Intel Berkeley / 700 perjalanan") and the "EMANG BELUM ADA" overlay. English, ready to paste into Canva. Keep the existing green layout: table on top, five-step timeline below.

## CURRENT PROGRESS (table, corrected)

| Area | Status |
|---|---|
| Student app: check-in, journal, history, pattern reflection, visual reflection, Moments, support request, privacy/consent | Done (prototype) |
| Staff inbox and status workflow; admin configuration, feature flags, audit log | Done (prototype) |
| Server-side consent, age and feature gates; school/Puskesmas scoping | Done, covered by tests |
| Automated tests | **40 passing** (29 backend + 11 frontend): consent and age gates, cross-student and cross-school access, referral minimisation, withdrawal and deletion, caching, and "no emotion words" in camera observations |
| Expression-resemblance model | Trained and evaluated (Section 4) |
| Isolation Forest pattern model | Working on synthetic data. **Detection and false-alert rates not yet evaluated** |
| IndoBERT journal themes | Interface only. No labelled Indonesian journal dataset yet |
| Real users, partner schools, legal review | **Not started** |

## DEVELOPMENT ROADMAP (five-step timeline)

Section heading: **Development roadmap** (replaces "Alur pengembangan umum").

1. **Prototype (done)**
   Student, staff and admin flows on synthetic data. Server-side gates and 40 automated tests.

2. **Pattern-model evaluation (next, before the Final)**
   Synthetic students with five patterns: stable, gradual decline, sudden drop, missing days, noisy answers. Measure detection rate, false-alert rate and days to detect.

3. **Stakeholder validation**
   Interviews with Guru BK and Puskesmas PKPR staff on referral workflow, capacity and check-in wording. Partner-verified help contacts.

4. **Usability testing (adults 18–19 first)**
   Task completion and SUS score. First measurement of the expression estimate on real phone cameras.

5. **Governance and pilot**
   Legal review (UU PDP, PP 17/2025), DPIA and guardian-consent process. Then a pilot in one Puskesmas catchment with up to two partner schools.

## OPTIONAL one-line note under the timeline

AI stays assistive at every stage: no step adds automatic referral, risk scoring or alerts to staff. Under-18 AI analysis stays locked until the legal review in step 5 is complete.

## Small fixes elsewhere in the PDF (spotted while reading)

- p.5: "A reflection never **contracts** anyone by itself" → "**contacts**".
- p.6: "the camera model runs in the browser and **the nothing** is uploaded" → "and nothing is uploaded".
- p.7: "EXPRESSION **RESSEMBLANCE**" → "RESEMBLANCE".
- p.9: "**corss**-school" → "cross-school"; "Indonesian **journey** dataset" → "journal dataset"; "38 passing (29 backend + 9 frontend)" → "40 passing (29 backend + 11 frontend)".
- p.10 "Early tests already done": "38 automated tests" → "40 automated tests". Validation-plan item 3 (synthetic-scenario evaluation) matches roadmap step 2.
- Missing spaces from the PDF export: "cannotread", "supportrequests", "nevertreated", "orthe", "thatthey", "Ministry of Health ofIndonesia", "Externaltest".
