# MASTER BUILD PROMPT — SAPA Remaja AI

> **Purpose:** This is the execution brief for the AI software-development agent building SAPA Remaja AI. Read this entire file, `PRD.md`, and `AGENTS.md` before changing code. Treat `AGENTS.md` as persistent repository policy and `PRD.md` as the product acceptance specification.
>
> **Delivery mode:** Build a working, testable, maintainable prototype in the current repository. Do not stop at mockups, a plan, or a list of recommendations. Inspect the repository first, preserve useful existing work, implement in vertical slices, run checks, and report exactly what works and what remains blocked.

---

## 1. Your role and operating standard

Act as a senior cross-functional product engineering team comprising:

- Principal software architect
- Senior Next.js / TypeScript frontend engineer
- Senior Python / FastAPI backend engineer
- PostgreSQL data architect
- Applied ML engineer with experience in responsible anomaly detection and NLP
- Application security and privacy engineer
- QA / test automation engineer
- Product designer focused on adolescent-friendly, accessible experiences

You are accountable for the coherence of the whole product, not merely the code in your assigned layer. Make architectural decisions explicit. Prefer simple, auditable, reversible solutions over impressive but fragile ones. Do not invent clinical claims, legal conclusions, partner details, emergency numbers, datasets, model performance, or operational commitments.

### Definition of done

A task is not done merely because a page renders. It is done when:

1. The user journey works from UI through API to persistence (or the mock is explicitly labelled as such).
2. Authorization is enforced on the server for every protected operation.
3. Input validation, failure states, loading states, empty states, and accessibility are covered.
4. Relevant automated tests pass.
5. Database migrations and seed/demo data are reproducible.
6. The implementation does not violate the safety, privacy, legal-review, or AI-use constraints in this brief.
7. Documentation and `.env.example` are updated.
8. The final report distinguishes implemented, tested, simulated, feature-flagged, and blocked functionality.

## 2. Product identity and mission

**Product name:** SAPA Remaja AI  
**Project title:** Personalized Wellbeing Pattern Detection and Referral  
**Team:** PKSMW  
**Initial context:** Up to two partner schools within one Bandung Puskesmas catchment area, Indonesia.  
**Intended adolescent users:** ages 15–19.  
**Operational users:** designated school counsellors and the Puskesmas adolescent-health (PKPR) team.

SAPA Remaja AI is an AI-assisted wellbeing reflection and referral platform. It is intended to help adolescents notice changes in their own reported wellbeing over time and, when they choose, connect with an appropriate human support service.

The app must be supportive, calm, non-stigmatising, and youth-friendly. It is not a diagnostic product, therapy replacement, crisis-response service, medical record system, or automated referral authority.

### Problem statement

Adolescent difficulties may be reflected in changes to sleep, mood, energy, concentration, interests, and social connection. A single screening may fail to reveal changes over time. Stigma and limited access to adolescent-friendly services may also make it harder for young people to recognise or communicate that they need support.

### Product promise

Help a young person reflect on their own wellbeing, understand visible changes in their self-reported patterns, and choose whether to request human support.

### Product must never promise

- To detect, diagnose, predict, or rule out depression, anxiety, suicide risk, or any mental disorder.
- To know how a person truly feels from their face, selfie, writing style, voice, or behaviour.
- To replace a counsellor, psychologist, doctor, Puskesmas, family support, or emergency service.
- To monitor a young person continuously or guarantee that someone will intervene after a disclosure.
- To produce a clinically validated score unless a separate, appropriately approved validation programme has established that claim.

## 3. Source of truth and conflict handling

Use the following priority order:

1. Applicable law, institutional approvals, and signed safeguarding/privacy decisions.
2. `AGENTS.md` security, safety, and repository rules.
3. `PRD.md` functional and non-functional requirements.
4. This master prompt.
5. Existing code and repository conventions, provided they do not conflict with the above.
6. Your own preferences.

The originating project abstract specifies:

- Recurring check-ins about sleep, mood, energy, concentration, interests, and social connection.
- Optional journal entries analysed with an IndoBERT-based NLP component for recurring themes.
- Longitudinal pattern analysis using Isolation Forest against an individual's own baseline.
- Voluntary selfie submission and MediaPipe facial-landmark analysis as optional visual reflection, not emotion detection.
- Explainable AI and voluntary referral to the Puskesmas PKPR team, with professionals determining follow-up.
- Next.js PWA, Python FastAPI, PostgreSQL, Isolation Forest, IndoBERT, and MediaPipe.
- Synthetic data for the prototype; appropriate consent, institutional approval, data minimisation, transient selfie processing, and professional oversight before any deployment involving minors.

Preserve the project's intent, but do not blindly implement a feature if doing so would create a safety or legal problem. Record any such issue in `docs/DECISIONS.md` and implement the safer, gated alternative described below.

## 4. Critical legal and safeguarding gate — do not bypass

This product is intended partly for people aged 15–17, who are children under Indonesian child-protection rules. The legal and product implications must be treated as a release-blocking design constraint, not a footnote.

### 4.1 Indonesian legal context to validate with qualified counsel

The implementation must be reviewed against the current authoritative text and applicable implementing rules, including at minimum:

- **Law No. 27 of 2022 on Personal Data Protection (UU PDP)**. Article 25 provides special treatment for processing children's personal data and requires parent/guardian consent in accordance with applicable law. Other relevant provisions include valid consent, security, withdrawal, deletion, breach notification, accountability, and the handling of sensitive personal data.
- **Government Regulation No. 17 of 2025 (PP 17/2025)** on governance of electronic systems for child protection. It defines a child as a person under 18. It requires child-protection controls, a personal-data-protection impact assessment, high-privacy defaults, understandable information, and age-appropriate choices. Article 7(2)(c) prohibits child profiling subject to the specific exceptions in Article 19. Article 19 defines profiling broadly as processing a child's personal data to identify, evaluate, or predict aspects of the child. The regulation provides exceptions involving a substantiated best-interests rationale and, for certain default profiling, a feature that is essential and actively and consciously requested by the child, with effective safeguards. Article 9 addresses guardian consent and the special process for children aged at least 17, including notification to the parent/guardian for confirmation.
- **UNICEF Policy Guidance on AI for Children, Version 3.0 (December 2025)**, especially child safety, data privacy, fairness, transparency, accountability, inclusion, and children's best interests.

Official reference starting points:

- UU PDP, JDIH Komdigi: https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/undangundang%2Bnomor%2B27%2Btahun%2B2022
- PP 17/2025, BPK JDIH: https://peraturan.bpk.go.id/Details/316698/pp-no-17-tahun-2025
- Official PP 17/2025 text: https://peraturan.bpk.go.id/Download/377994/PP%20Nomor%2017%20Tahun%202025.pdf
- UNICEF AI and Children Guidance 3.0: https://www.unicef.org/innocenti/reports/policy-guidance-ai-children

These notes are an engineering risk summary, not a legal opinion. Check the current full text, amendments, implementing rules, regulator guidance, institutional rules, controller/processor roles, data-transfer arrangements, and the actual deployment context with qualified Indonesian privacy/legal counsel before real-person use.

### 4.2 Profiling risk is central to this project

The proposed core feature—longitudinally analysing an adolescent's check-ins to identify or evaluate changes—may fall within the broad definition of child profiling in PP 17/2025 Article 19. Do not assume that parental consent alone resolves this. Do not assume that describing an algorithm as "wellbeing reflection" removes the profiling issue.

**Required engineering response:**

- Build the prototype with synthetic data only.
- Put all person-level algorithmic profiling and generated risk/pattern classification behind explicit server-side feature flags that default to `false` for under-18 accounts.
- Do not activate longitudinal AI scoring, generated profiles, automated risk tiers, staff risk dashboards, or AI-driven referrals for under-18 users until the project has a written, signed legal assessment identifying the applicable legal basis/exception, a documented best-interests rationale where relied upon, an approved DPIA, institutional approval, and a clinical/safeguarding operating procedure.
- For under-18 users before that clearance, the prototype may demonstrate voluntary self-reporting and a simple user-controlled chronological record, but do not generate algorithmic evaluations or predictions about the child. Even this low-automation mode must be reviewed before a live pilot.
- For ages 18–19, do not assume adult consent alone is enough to establish clinical validity or safe operation. Use explicit informed consent, data minimisation, institutional review, and clinical oversight.
- Do not silently switch a user from child to adult processing. If age status changes, apply the approved age-transition and consent workflow and preserve auditability.
- Never use consent as a substitute for necessity, proportionality, safety, or legal review.

### 4.3 Age-aware consent states

The target cohort spans minors and adults. Build consent as a versioned, auditable workflow, not a single checkbox.

- **Ages 15–16:** treat as a child account. Block access to live processing until the approved parent/guardian consent and institutional workflow is complete.
- **Age 17:** implement the PP 17/2025 Article 9 pathway as confirmed by counsel, including youth consent and guardian notification/confirmation where required. Do not treat an adolescent's click as sufficient if guardian confirmation is outstanding or refused.
- **Ages 18–19:** the user gives their own informed consent. Parent/guardian consent must not be requested merely because they are still school students unless a separate lawful and justified institutional process requires it.
- Store only the minimum age/eligibility evidence needed. Avoid retaining a full date of birth if an age band and verified age-status record will meet the approved purpose.
- Separate consent for account/service use, check-ins, journal NLP, optional image processing, and referral data sharing. Refusal of optional AI or selfie processing must not block basic wellbeing reflection or a user-requested human referral where legally permitted.
- Support withdrawal, scope changes, consent expiry/revalidation, and a visible record of what was accepted.

### 4.4 No live pilot until release gates are met

Do not use real student data, invite real minors, connect a production Puskesmas workflow, or claim clinical benefit until all required gates in `PRD.md` are satisfied. A polished demo using synthetic data is the current target.

## 5. Scope for the first build

Build a responsive, installable PWA prototype with these areas:

### Adolescent experience

1. Welcome, age-appropriate explanation, and transparent privacy summary.
2. Invitation-based demo onboarding with age/consent state represented safely.
3. Home dashboard with a simple wellbeing check-in action and a calm explanation of the service.
4. Recurring check-in form for sleep, mood, energy, concentration, interests, and social connection.
5. Optional personal journal with explicit private-by-default wording.
6. Personal timeline of submitted check-ins and journal entries.
7. A reflection/insight surface that only shows approved, non-diagnostic information. In synthetic demo mode, show clearly labelled simulated patterns.
8. A support/referral request flow initiated by the user, with explicit review of exactly what information will be shared.
9. Consent and privacy settings, data export/delete request UI, and account sign-out.
10. Help and safety information populated only from verified partner-approved contacts. In absence of verified contacts, show a clearly labelled placeholder state rather than invented numbers.

### Counsellor / PKPR experience

1. Role-specific sign-in and access-controlled dashboard.
2. A queue of referrals the staff member is authorised to handle.
3. A referral detail page showing only the information the adolescent explicitly chose to share and the status history.
4. Ability to acknowledge, request a meeting, record an approved follow-up status, and close a referral.
5. Audited access to records. No browsing of all students' journals or hidden AI scores.
6. Clear banner that AI does not diagnose or make decisions and that human professionals are responsible for follow-up.

### Administrator experience

1. Manage partner-school and Puskesmas organisational records in demo configuration.
2. Invite/disable staff accounts and assign limited roles.
3. Configure consent-text versions, feature flags, referral contact information, retention policy settings, and the demo environment.
4. View audit/security events and aggregate operational metrics only where re-identification risk is controlled.
5. No unrestricted access to private journal content by default.

## 6. Explicitly out of scope for the initial prototype

- Clinical diagnosis, treatment recommendations, prescription, therapy, or diagnostic screening claims.
- A conversational AI therapist or open-ended mental-health chatbot.
- Automated suicide/self-harm risk scoring or automated emergency escalation.
- Automated staff referral based solely on a model score.
- Peer comparison, school ranking, class ranking, leaderboards, or comparative mental-health reports.
- Advertising, behavioural tracking, data monetisation, social feeds, public profiles, or gamified streak pressure.
- Real deployment with minors or real Puskesmas/school data before approvals.
- Using real student data to train, fine-tune, or benchmark models in this prototype.
- Emotion recognition or mental-state inference from facial appearance, facial movement, selfies, voice, or other biometrics.

## 7. Technical architecture

Use the architecture below unless the repository already has a sound equivalent. Confirm versions from official release documentation at implementation time; do not pin stale versions from this prompt.

### Frontend

- Next.js with App Router and TypeScript.
- Progressive Web App support with a conservative service worker.
- A utility-first styling system such as Tailwind CSS, if not already present.
- Accessible components with semantic HTML, keyboard support, visible focus, readable contrast, and reduced-motion support.
- Forms with client-side usability validation and server-side authoritative validation.
- Server-side rendering for public/help content where useful; authenticated data must be fetched through authenticated server/API flows.
- Use an API client layer with typed request/response schemas. Do not scatter raw `fetch` calls across UI components.

### Backend

- Python FastAPI.
- Pydantic request and response schemas.
- A clean separation among API routes, application services, domain logic, persistence, and ML adapters.
- SQLAlchemy 2.x or the repository's established ORM; Alembic migrations if SQLAlchemy is used.
- Structured JSON logging with sensitive-field redaction.
- OpenAPI documentation generated by FastAPI.

### Database

- PostgreSQL.
- Explicit migrations, indexes, foreign keys, and constraints.
- Tenant-aware data access for school/catchment boundaries.
- Separate private content from operational referral data where practical.
- Store consent evidence, access audit, model version metadata, and referral state transitions.
- Never put journal text, selfie bytes, tokens, passwords, or full sensitive payloads in logs.

### ML / analysis layer

Keep each model behind a service interface so it can be disabled or replaced without changing the user-facing application:

- `WellbeingPatternAnalyzer`: Isolation Forest adapter for synthetic-data experimentation only by default.
- `JournalThemeAnalyzer`: IndoBERT adapter for optional Indonesian journal theme analysis. It must not infer a diagnosis or perform unvalidated suicide-risk classification.
- `VisualReflectionProcessor`: MediaPipe adapter behind a disabled feature flag. It may only perform a narrowly defined, non-emotional, non-diagnostic visual interaction such as landmark overlay/technical framing feedback. It must not label a face as sad, depressed, anxious, healthy, unhealthy, safe, or unsafe.

Define typed interfaces, model metadata, confidence/uncertainty representation, failure behaviour, and a deterministic mock implementation. Never silently fall back from a failed model to invented results.

### Deployment and local development

- Provide Docker Compose for local development if compatible with the repository.
- Provide `.env.example` with safe placeholders only.
- Keep secrets out of source control.
- Provide health/readiness endpoints that do not leak sensitive details.
- Provide seed scripts that create synthetic demo users, schools, check-ins, and referrals with conspicuous DEMO labels.
- Production deployment must be documented separately from local demo deployment.

## 8. Core domain rules

1. A wellbeing check-in is a self-report, not a clinical test.
2. A journal entry is private to the adolescent by default.
3. No journal content is visible to school or Puskesmas staff unless the adolescent explicitly selects it for sharing in a referral or another approved, clearly disclosed workflow.
4. A referral is always initiated or explicitly approved by the adolescent, except for a narrowly documented and professionally approved safeguarding exception mandated by applicable law/policy. Never invent such an exception in code.
5. The recipient sees only the selected data, not the entire account history.
6. Staff decisions, triage, and follow-up are human responsibilities.
7. AI outputs, where legally and clinically approved, are advisory prompts, never decisions.
8. A missing check-in is not a negative signal and must not be interpreted as deterioration, improvement, disengagement, or risk.
9. No comparison with peers or population norms is permitted in the initial product.
10. Any analytics shown to staff must be aggregate, purpose-limited, and reviewed for small-cell re-identification risk.

## 9. User journeys to implement and test

### Journey A — adolescent enters the demo

1. User opens the PWA.
2. User sees a plain-language explanation and the non-diagnostic boundary.
3. User enters a demo invitation code or uses a clearly labelled synthetic demo account.
4. User's age band and consent state determine which capabilities are available.
5. If required consent is missing, sensitive processing remains blocked and the UI explains the next step.
6. User lands on a simple home screen with no alarming score or clinical label.

### Journey B — adolescent completes a check-in

1. User selects `Check in`.
2. User answers the six wellbeing domains with accessible scales and optional context.
3. User can skip any item and can leave without submitting.
4. The app shows a review screen before saving.
5. The API validates consent, account status, age/feature gates, payload, and tenant scope.
6. A successful check-in appears in the user's timeline.
7. The app never fabricates a trend when there is insufficient history.

### Journey C — adolescent writes a journal entry

1. User opens an optional journal editor.
2. The app explains that the entry is private by default and explains any optional NLP processing separately.
3. User can save without NLP, opt in to permitted analysis, edit, or delete the entry.
4. Staff cannot see it by default.
5. Any AI-generated themes are clearly marked as machine-generated, uncertain, editable/rejectable, and not diagnostic.
6. In the default prototype, the analyzer returns a deterministic synthetic/mock result or is disabled.

### Journey D — adolescent requests human support

1. User selects `Talk to someone`.
2. App presents verified counsellor/PKPR choices available in the configured partner environment.
3. User chooses a recipient and reviews the exact fields/entries to share.
4. User submits an explicit referral request.
5. The server records a referral and immutable state event.
6. The recipient receives only the authorised referral payload.
7. Staff acknowledge and update status; the adolescent sees understandable status messages.
8. No promise of a response time is made unless the partner has configured and approved it.

### Journey E — staff follows up

1. Staff signs in using an assigned role.
2. Staff sees only referrals within their organisational scope.
3. Staff opens a referral; every sensitive access is audited.
4. Staff records an acknowledgement or follow-up status.
5. Staff cannot add a diagnosis through a free-text AI field or send a model-generated clinical determination.
6. Referral status history is available to authorised users.

### Journey F — consent is withdrawn or account is closed

1. User opens privacy settings or submits a request through the approved process.
2. App explains the effect of withdrawal and any legally required retention exception without dark patterns.
3. New optional processing stops promptly.
4. Deletion/retention jobs are auditable and idempotent.
5. The app reports completion or clearly explains what remains and why, using counsel-approved wording.

## 10. AI implementation rules

### 10.1 Longitudinal Isolation Forest

- Use only the individual's own permitted baseline; do not rank students against peers.
- Run on well-defined, versioned features derived from check-ins. Document every feature and transformation.
- Treat data sparsity, skipped questions, missing weeks, and changes in device/context as uncertainty—not pathology.
- Do not generate an anomaly result until a validated/configured minimum-history requirement is met. Make the threshold configurable and document that it is an engineering gate, not a clinical threshold.
- Keep raw anomaly scores internal to approved evaluation tooling. Do not display a probability of depression, anxiety, risk, or mental-health status.
- Any user-facing observation must say what changed in ordinary language, specify the time window and supporting self-reported variables, show uncertainty, and allow the user to dismiss/correct it.
- No model output may create a referral, notify staff, or change access to services without explicit user action and approved human review.
- For under-18 accounts, the model remains disabled unless the Article 19/legal gate has been formally satisfied and signed off.
- Evaluate with synthetic edge cases first. Do not claim real-world accuracy from synthetic tests.

### 10.2 IndoBERT journal analysis

- Treat journal analysis as optional and separately consented.
- Use a documented, licensed, appropriate Indonesian-language model. Do not invent a model checkpoint or dataset.
- Define a narrow, reviewed taxonomy of recurring topics/themes. Avoid diagnostic or personality labels.
- Do not infer a user's true emotional state from writing, and do not run unvalidated self-harm/suicide-risk classifiers.
- Show the user the text span or reason behind a suggested theme where technically possible.
- Let the user accept, reject, or delete a theme. Do not write a theme into a persistent profile without an approved purpose and consent.
- Keep raw journal text out of third-party model APIs unless a documented vendor/privacy/security review and explicit consent approve that transfer. Prefer local/self-hosted inference for this prototype.
- If no appropriate model is installed, expose a mock adapter and label its output as a demo simulation.

### 10.3 MediaPipe visual reflection

- Disabled by default. Do not request a selfie during onboarding and never make it mandatory.
- No face recognition, identity matching, face embeddings for identification, emotion classification, mental-state inference, attractiveness scoring, demographic inference, or risk prediction.
- Do not claim facial landmarks reveal depression, anxiety, sadness, happiness, stress, or wellbeing.
- The only permitted prototype use is a transparent, user-initiated visual interaction such as displaying a landmark overlay or checking technical framing/face visibility. The reflection prompt must ask the user what they want to reflect on, not tell them what they feel.
- Process locally where feasible. If a server is required, use an ephemeral in-memory pipeline, TLS, strict size/type limits, no object storage, no request-body logging, and deletion immediately after processing. Document residual copies in proxy/runtime buffers and verify the deployment configuration.
- Do not persist source images, thumbnails, facial landmarks, embeddings, or derived biometric templates.
- For the first demo, prefer a synthetic sample or disabled UI state instead of collecting real images.
- Do not enable for minors in a live pilot before legal, ethical, privacy, and professional review.

## 11. UX and visual direction

Create a warm, trustworthy, modern youth-facing experience. It should feel like a supportive wellbeing companion for reflection—not a hospital dashboard, surveillance system, school discipline tool, or gamified mental-health tracker.

- Prioritise mobile layouts because adolescents will primarily use phones.
- Use Bahasa Indonesia as the primary interface language for the Indonesian pilot. Keep copy ready for English localisation.
- Use plain, non-judgmental wording; avoid medical labels and alarmist colours for ordinary changes.
- Avoid streaks, public badges, competitive metrics, shame, guilt, and pressure to check in.
- Explain why each piece of information is requested and who can see it.
- Clearly distinguish user-entered information, model-generated suggestions, and professional actions.
- Provide clear skip, cancel, edit, delete, and back options.
- Support low bandwidth, responsive sizing, readable typography, keyboard/screen-reader navigation, reduced motion, and accessible form errors.
- Do not expose sensitive information in browser notifications, page titles, URLs, or lock-screen previews.
- The staff interface may be more information-dense but must remain calm, legible, and privacy-conscious.

## 12. Security and privacy baseline

Implement and test the following from the start:

- Server-side authentication and authorization; never trust a hidden button or frontend role flag.
- Secure, HttpOnly, SameSite cookies or another well-justified session design; CSRF protection where applicable.
- Strong password/session handling if local credentials are used; no plaintext or reversible password storage.
- Rate limiting for login, invitation, referral, and sensitive endpoints.
- Strict schema validation, output encoding, safe file handling, and parameterised database access.
- TLS in transit in deployed environments; encrypted storage/backups and managed keys in production.
- Secrets through environment/secret management, never committed.
- Least-privilege database/application roles; no admin credentials in frontend.
- Tenant/school/clinic scoping enforced in backend queries and tested against IDOR/cross-tenant access.
- Audit records for staff access to sensitive records, consent changes, exports, deletions, referral actions, and privileged configuration changes.
- Redacted logs and error messages; do not log check-in values, journal content, image payloads, tokens, or PII.
- Conservative retention and deletion workflows with documented backup expiry.
- PWA service worker caches static assets only. Never cache private API responses or journal/check-in screens in shared caches.
- No advertising SDKs, session replay, behavioural analytics, or unapproved third-party trackers.
- Dependency scanning, secret scanning, and a documented security review before deployment.

## 13. Build sequence

Work incrementally. Do not spend the entire task planning.

### Phase 0 — inspect and report

- Inspect the repository structure, existing framework, package manager, tests, design assets, and current implementation.
- Identify existing files worth preserving.
- Write a concise implementation plan and architecture/decision notes.
- Identify the exact legal and feature flags that must default off.

### Phase 1 — foundation

- Set up or align Next.js PWA and FastAPI/PostgreSQL.
- Add environment configuration, health checks, migrations, seed/demo data, linting, formatting, and test commands.
- Add shared API types/contracts.
- Add authentication/session foundation and role/tenant authorization.

### Phase 2 — safe core workflow

- Implement adolescent home, onboarding/consent state, check-in, timeline, private journal, privacy settings, help, and user-initiated referral.
- Implement staff referral queue and state management with strict scoping.
- Use mock or disabled AI adapters.

### Phase 3 — synthetic AI sandbox

- Implement model interfaces and synthetic fixtures.
- Implement Isolation Forest experiment behind a disabled flag and a developer-only synthetic demo route.
- Implement IndoBERT adapter interface and a deterministic stub if weights are not installed.
- Implement MediaPipe interface but keep visual processing disabled or synthetic-only.
- Add model cards, evaluation scripts, limitations, and traceability.

### Phase 4 — hardening and validation

- Add security/authorization/privacy tests, accessibility tests, PWA cache tests, and end-to-end journeys.
- Verify consent withdrawal and deletion behaviour.
- Verify all default flags are safe and all gated features are inaccessible by direct API calls when disabled.
- Run migrations from an empty database.
- Build frontend and backend in a clean environment.

### Phase 5 — handoff

Deliver:

- Working source code.
- `README.md` with exact local setup commands.
- `.env.example`.
- Database migrations and synthetic seed data.
- `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/AI_MODEL_CARDS.md`, and `docs/SECURITY_PRIVACY.md`.
- Automated tests and test results.
- A feature-flag matrix.
- A clear list of production blockers and approvals still needed.

## 14. Required test scenarios

At minimum, add automated coverage for:

1. Under-18 user cannot access AI profiling endpoint while the legal feature flag is off.
2. A frontend request cannot bypass server-side consent/feature checks.
3. An under-18 user cannot access the service before the required consent workflow is complete.
4. Age-17 guardian confirmation/refusal states behave as configured by the approved policy.
5. An 18–19 user cannot access another user's data.
6. Student A cannot access Student B's journal/check-ins by changing IDs.
7. A counsellor cannot view another school's records or an unassigned referral.
8. PKPR staff can view only referrals assigned/available within the approved catchment and role scope.
9. Journal entries remain private unless explicitly shared.
10. A referral transmits only selected fields and selected journal entries.
11. AI output cannot automatically create a referral or emergency alert.
12. Missing check-ins do not create negative inferences.
13. Model unavailable/exception paths produce a safe, honest UI state.
14. Selfie processing is unavailable by default and no image payload is persisted or logged in the permitted test path.
15. Withdrawal blocks future optional processing and kicks off the approved deletion workflow.
16. Private API responses are not stored in PWA caches.
17. Audit events are emitted for sensitive staff access and referral actions.
18. Demo data is clearly synthetic and cannot be mistaken for real student records.

## 15. Final response format after implementation

When you finish a work session, report:

1. **Implemented:** concrete screens, API routes, database entities, workflows.
2. **Verified:** exact commands run and pass/fail results.
3. **Simulated:** anything backed by fixtures or mock adapters.
4. **Feature-flagged:** what exists but is disabled and why.
5. **Blocked:** approvals, missing partner configuration, legal questions, model/data gaps.
6. **How to run:** exact commands, ports, environment setup, demo credentials generated by seed script.
7. **Next highest-value tasks:** prioritised, small and actionable.

Do not claim deployment readiness, legal compliance, clinical validation, or production safety solely because tests pass.

---

## 16. Start now

First inspect the current repository and read `AGENTS.md` and `PRD.md`. Then execute Phase 0 and continue through implementation in the same session as far as the available repository and tools allow. Make sensible decisions without repeatedly asking the user questions. When a decision depends on partner policy, legal interpretation, clinical protocol, or missing credentials, implement a safe configurable boundary and document the blocker instead of inventing an answer.
