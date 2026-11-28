# AGENTS.md — SAPA Remaja AI Repository Rules

These rules apply to every AI agent, coding assistant, subagent, and human contributor working in this repository. Read this file before changing code. `PRD.md` defines product requirements; `MASTER_PROMPT.md` defines the implementation handoff.

## 1. Project context

SAPA Remaja AI is a youth wellbeing reflection and referral PWA for an intended cohort aged 15–19 in up to two partner schools in one Bandung Puskesmas catchment area. Operational users are designated school counsellors and the Puskesmas PKPR team.

The planned stack is Next.js PWA + TypeScript, Python FastAPI, PostgreSQL, Isolation Forest for longitudinal pattern experiments, IndoBERT for optional Indonesian journal-theme analysis, and MediaPipe for an optional visual-reflection experiment.

The current prototype must use synthetic data only. It is not a diagnostic, therapeutic, emergency-response, or production clinical system.

## 2. Non-negotiable product and safety rules

- Never present the product as diagnosing, screening for, predicting, or ruling out a mental-health condition.
- Never claim to know a user's true emotions or mental state from a selfie, facial movement, writing, voice, or behaviour.
- Never use a model output as a diagnosis, clinical risk score, automatic referral, emergency alert, access-control decision, school assessment, or disciplinary signal.
- Human professionals make decisions about follow-up. AI outputs, if approved, are advisory and uncertain.
- No chatbot therapist, treatment plan, prescription, or unreviewed clinical advice.
- Journal content is private by default. Staff see only specifically selected content the user has chosen to share through an approved workflow.
- Referrals are user-initiated/explicitly approved and disclose only selected data.
- No peer comparison, ranking, student leaderboard, classroom-level mental-health score, or school-level identifiable risk ranking.
- A missed check-in is not a symptom and must never be treated as a negative signal.
- Never create fake partner names, clinicians, addresses, operating hours, hotline numbers, SLAs, or clinical protocols. Use explicit unconfigured states until verified partner data is supplied.

## 3. Critical under-18 profiling gate

Users under 18 are children under PP 17/2025. Article 19 defines child profiling broadly as processing a child's personal data to identify, evaluate, or predict aspects of the child, and restricts such profiling subject to specific exceptions. The proposed longitudinal AI analysis may overlap with that definition.

Therefore:

- Synthetic data only in the prototype.
- Every person-level AI/profile/anomaly/risk endpoint must enforce a **server-side** feature gate.
- Under-18 profiling flags default to `false` in every environment, including development and test.
- Do not enable under-18 longitudinal scoring, AI-generated profiles, AI risk tiers, or staff risk dashboards until documented legal review, any required DPIA, institutional approval, a best-interests assessment where relevant, and clinical/safeguarding sign-off are recorded.
- Do not assume parent/guardian consent alone resolves the Article 19 issue.
- If a low-automation check-in/timeline is used for minors in a pilot, it still requires review and approval.
- Model flags must be checked in the backend service layer, not only hidden in the UI.
- Include automated tests proving direct API calls are rejected while flags are off.

For consent state, account for the age bands and processes in the approved legal policy. In particular, PP 17/2025 contains a specific process for children aged at least 17 that includes parent/guardian notification and confirmation. Never improvise the final workflow; encode the version approved by counsel and the institution.

## 4. Privacy by design

Treat the following as sensitive by default: wellbeing check-ins, journal content, referrals, consent evidence, and any image/face-derived data.

- Collect the minimum data necessary for the stated purpose.
- Keep check-ins, journal entries, referral data, and account identifiers logically separated where practical.
- Do not put sensitive values in URLs, analytics, logs, exception messages, browser notifications, or page titles.
- Do not add third-party analytics, session replay, ad SDKs, or unapproved trackers.
- Do not send journal content to an external model API without documented vendor/security/legal review and separate informed consent.
- Do not use production user records as ML training/evaluation data without a separately approved protocol.
- Enforce a documented retention policy, withdrawal, export, and deletion flow.
- Do not retain uploaded selfies, thumbnails, facial landmarks, embeddings, or biometric templates in the initial prototype.
- Service-worker caches must contain only static assets. Never cache authenticated API data or private pages.
- Do not add geolocation collection. Do not use precise geolocation for child accounts.

## 5. Authentication, authorization, and tenancy

- The backend is the authority for identity, role, consent, feature access, and tenant scope.
- Never trust client-supplied `role`, `school_id`, `puskesmas_id`, `student_id`, `owner_id`, or `is_admin` fields.
- Derive actor identity and permitted organisation scope from the authenticated server-side session.
- Enforce object-level authorization for every read, update, delete, export, and referral action.
- A counsellor must not access another school or a student who is outside their approved assignment.
- PKPR staff must be scoped to the configured catchment and referral assignment.
- Administrators do not automatically receive access to journal text or image data.
- Use least privilege and deny by default.
- Add tests for IDOR, cross-user access, cross-school access, privilege escalation, and stale/revoked sessions.

## 6. Referral and safeguarding rules

- Referral submission must show the recipient and the exact data to be shared before confirmation.
- Do not share all journal entries or all historical check-ins by default.
- Save an auditable record of what was shared, with whom, when, under which consent version, and the referral status changes.
- Do not claim a real person has been notified unless the configured integration succeeds and the server records acknowledgement.
- Do not invent response-time guarantees.
- Safety/help content must use partner-verified contact information and an approved safeguarding protocol. Until supplied, display a clearly labelled configuration-needed state.
- Do not implement autonomous crisis detection or emergency escalation. Any exception must be designed and signed off by the designated safeguarding lead and qualified counsel.

## 7. AI and model boundaries

### Isolation Forest

- Use only the user's own permitted history; never compare adolescents with peers.
- No prediction of a diagnosis or clinical risk.
- No anomaly output without enough history and an approved threshold/configuration.
- Missingness is uncertainty, not evidence of deterioration.
- Model outputs must include version, input-window metadata, and human-readable reasons where possible.
- Never automatically refer or alert staff from an anomaly.
- Under-18 processing stays disabled pending the legal gate.

### IndoBERT

- Optional, separately consented, and disabled/mock by default.
- Limit outputs to a reviewed non-diagnostic theme taxonomy.
- No unvalidated suicide/self-harm risk classifier.
- Do not infer a person's true emotion, personality, or diagnosis from text.
- User can reject/delete model-suggested themes.
- Keep text within the controlled environment unless a formally approved third-party processing arrangement exists.

### MediaPipe

- Disabled by default. Never required.
- No emotion recognition, face identity, demographic inference, mental-state inference, or risk scoring.
- Prototype may use a transparent landmark overlay or technical camera/framing check only.
- Prefer on-device processing; otherwise process ephemerally in memory, never persist the image or derived face data, and never log request bodies.

## 8. Engineering conventions

### General

- Inspect the existing repository before adding frameworks, dependencies, or folders.
- Preserve established conventions unless they conflict with these rules.
- Prefer small, typed, testable modules and clear interfaces.
- Avoid overengineering and unnecessary abstractions.
- Never leave a core workflow as a non-functional visual mock while claiming it is complete.
- Never add secrets, real student data, or real credentials to the repository.
- Use descriptive names and explicit error handling.
- Keep source files focused; split large components/services when responsibilities diverge.
- Update documentation alongside behaviour changes.

### Frontend

- Use TypeScript types for API contracts; avoid `any` unless justified and isolated.
- Use semantic HTML and accessible labels.
- Provide loading, error, empty, success, and disabled states.
- Avoid exposing sensitive data in client-side logs or browser storage.
- Do not persist private content in localStorage or IndexedDB unless explicitly justified, threat-modelled, and approved.
- Do not use a frontend-only feature flag as a security boundary.
- Keep API access in a shared typed client/service layer.

### Backend

- Validate all input with typed schemas.
- Keep routers thin; move business rules into services.
- Keep model adapters separate from domain decisions.
- Use transactions for referral creation and consent state transitions.
- Use explicit database constraints and migrations.
- Return generic external errors; log safe correlation IDs, not sensitive payloads.
- Ensure queries include actor/tenant scope.

### Database

- Migrations are mandatory for schema changes.
- Include foreign keys and indexes for common scoped queries.
- Avoid soft-delete as a substitute for deletion/retention policy.
- Encrypt particularly sensitive fields or isolate them using the approved production key strategy.
- Do not persist raw selfies or biometric-derived templates.
- Store consent version, timestamp, actor, scope, and withdrawal state.

## 9. Testing policy

For every new feature, add unit and integration tests appropriate to its risk. For every protected route, test unauthorised and cross-tenant access. For every model adapter, test disabled, insufficient-data, malformed-input, timeout, and model-unavailable behaviour.

Required coverage includes:

- Consent and age-state gates.
- Server-side AI feature gates.
- Journal privacy and explicit sharing.
- Referral payload minimisation and audit trail.
- Staff role/school/catchment scopes.
- IDOR and privilege escalation.
- Deletion and withdrawal workflows.
- PWA cache exclusion for private data.
- Synthetic-data labelling.
- No automatic referral/emergency alert from model output.

Do not weaken or delete a security test merely to make a build pass. Fix the implementation or document a genuine blocker.

## 10. Documentation and change management

Update the relevant docs whenever behaviour changes:

- `README.md`: setup, scripts, environment, demo access.
- `docs/ARCHITECTURE.md`: components, trust boundaries, data flow.
- `docs/DECISIONS.md`: material choices, alternatives, consequences, and unresolved risks.
- `docs/AI_MODEL_CARDS.md`: intended use, prohibited use, inputs, outputs, validation status, limitations.
- `docs/SECURITY_PRIVACY.md`: threat model, data map, retention, access controls, incident response assumptions.
- `docs/RELEASE_GATES.md`: legal, institutional, clinical, and security blockers.

When uncertain, do not guess silently. Use a safe default, add a clearly named configuration point, document the assumption, and report the blocker.

## 11. Definition of done

A feature is complete only when it is implemented, authorised server-side, validated, covered by tests, accessible, documented, and honest about its operational status. A UI that appears functional but has no secure backend workflow is not complete. Passing automated tests does not prove legal compliance, clinical validity, or readiness for use with real adolescents.
