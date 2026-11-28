# Product Requirements Document (PRD)

# SAPA Remaja AI
## Personalized Wellbeing Pattern Detection and Referral

**Team:** PKSMW  
**Product type:** Adolescent wellbeing reflection and human-referral PWA  
**Initial service context:** Up to two partner schools within one Bandung Puskesmas catchment area  
**Intended adolescent cohort:** Ages 15–19  
**Operational users:** Designated school counsellors and Puskesmas adolescent-health (PKPR) team  
**Status:** Prototype specification; synthetic-data-only until all release gates are met  
**Primary language:** Bahasa Indonesia; architecture should support English localisation  
**Planned stack:** Next.js PWA, Python FastAPI, PostgreSQL, Isolation Forest, IndoBERT, MediaPipe

---

## 1. Executive summary

SAPA Remaja AI is an AI-assisted wellbeing reflection and referral platform intended to help adolescents recognise changes in their self-reported wellbeing over time and voluntarily connect with appropriate human support.

The product combines recurring structured check-ins, optional private journal entries, a personal timeline, carefully constrained AI experiments, and a user-initiated referral flow. Its differentiator is attention to changes in a person's own reported patterns over time rather than reliance on a one-time screening form or a general-purpose chatbot.

The product does **not** diagnose, prescribe, provide therapy, determine whether a person is safe, or replace a professional. AI must never independently decide that a student needs referral. Professional staff determine appropriate follow-up.

The first deliverable is a high-quality prototype using synthetic data. Real adolescent use is a separate stage that requires legal/privacy assessment, safeguarding and clinical governance, institutional approval, partner readiness, and validated operating procedures.

> **Critical release constraint:** PP 17/2025 restricts profiling of children under 18. The proposed longitudinal analysis may constitute profiling. Accordingly, all child-personalised AI analysis must remain disabled for under-18 accounts until a documented legal assessment confirms a permitted basis/exception and all relevant approvals and safeguards are complete. The prototype can demonstrate the flow with synthetic records without processing real minors' data.

## 2. Background and problem

The originating project abstract identifies several related problems:

- Adolescent mental-health difficulties can develop through changes in sleep, energy, concentration, interests, and social connection.
- One-time screening may overlook patterns that emerge over time.
- Stigma and limited access to adolescent-friendly services can prevent adolescents from recognising or communicating difficulties and receiving timely support.
- Schools and Puskesmas services need an appropriate, supervised way to receive requests for support without turning an algorithm into a clinical decision-maker.

The project abstract cites Indonesian Ministry of Health screening observations, UNICEF reporting on stigma/workforce/access barriers, and research limitations involving AI-based mental-health prediction, Indonesian text classification, and emotion inference from facial expressions. Those citations motivate careful prototyping; they are not proof that this product's models will be accurate or effective.

## 3. Product vision and principles

### Vision

Make it easier for adolescents to reflect on their wellbeing and reach a trusted human support service when they choose to.

### Product principles

1. **Adolescent agency:** participation, optional journal analysis, selfie/visual features, and referral sharing are voluntary.
2. **Non-diagnostic:** the app reports self-reported information and cautiously framed patterns, not disorders or clinical risk.
3. **Human-led support:** professionals decide the follow-up; the system supports connection and administration.
4. **Privacy by default:** private journal/check-in content is not automatically exposed to school staff, guardians, or Puskesmas staff.
5. **Minimum necessary data:** collect only what is needed for a clearly explained purpose.
6. **Explainability and uncertainty:** users can see what an observation is based on and can reject it.
7. **No penalty for non-participation:** skipping or stopping is not treated as a negative signal.
8. **No peer comparison:** no ranking, public score, or comparison with classmates.
9. **Accessible and youth-friendly:** use simple Bahasa Indonesia, mobile-first layouts, accessible forms, and respectful copy.
10. **Evidence before activation:** AI capabilities remain experiments until properly evaluated and approved.

## 4. Goals, success outcomes, and non-goals

### 4.1 Product goals

- G1: Enable adolescents to complete a quick, recurring wellbeing check-in.
- G2: Give adolescents a private, understandable timeline of their own entries.
- G3: Prototype responsible, explainable longitudinal pattern analysis with synthetic data.
- G4: Allow optional journal-theme analysis as a separate, transparent experiment.
- G5: Preserve the proposed optional visual-reflection concept without inferring actual emotion or mental state from facial features.
- G6: Let adolescents initiate a referral and choose exactly what information to share.
- G7: Provide counsellors and PKPR staff with a simple, access-controlled referral workflow.
- G8: Provide a foundation for a supervised pilot only after legal, institutional, clinical, privacy, and security approval.

### 4.2 Evaluation outcomes

The project abstract proposes evaluating:

- Referral completion.
- Time to human review.
- Model performance.
- False-alert burden.
- Usability.
- Staff workload.

For the prototype, also measure:

- Check-in completion and abandonment rates using synthetic/test accounts.
- Time to complete a check-in.
- Referral form completion and payload correctness.
- Accessibility defects.
- Authorization failure tests.
- Consent/withdrawal workflow correctness.
- Number of gated AI invocations correctly blocked.

Do not set targets for clinical outcomes until a protocol and baseline are approved. Do not interpret app engagement as mental-health improvement.

### 4.3 Non-goals

- Diagnosis, treatment, prescription, psychotherapy, or crisis intervention.
- A conversational therapist or generic chatbot.
- Automated suicide/self-harm prediction or crisis triage.
- Automatic referral/notification generated only by AI.
- Facial emotion recognition or inferring mental state from appearance.
- School surveillance, student ranking, discipline, performance evaluation, or peer comparison.
- Advertising, monetisation of sensitive data, social sharing, or public profiles.
- Live use with minors or connection to real school/Puskesmas records in the initial prototype.
- Model training using real adolescent records in the initial prototype.

## 5. Users, roles, and permissions

### 5.1 Adolescent user

**Needs:** a safe, non-judgemental place to check in; understandable explanations; privacy; control over sharing; a simple way to ask for human support.  
**Permissions:** manage own profile/consent; create/read/update/delete own check-ins and journal; view own timeline; select optional analysis where permitted; create and view own referral; request export/deletion.  
**Must not:** see another user's records or any peer ranking.

### 5.2 School counsellor

**Needs:** receive authorised referrals, see selected information, acknowledge and document follow-up.  
**Permissions:** access referrals assigned to their school/role; view only data included in the referral; update permitted referral statuses; add operational follow-up notes under the approved policy.  
**Must not:** browse all student journals, inspect unshared entries, access unrelated schools, or view unapproved model-risk profiles.

### 5.3 Puskesmas PKPR staff

**Needs:** receive referred cases within the agreed catchment, understand the adolescent's stated request, record acknowledgement/follow-up.  
**Permissions:** access referrals within the configured catchment and assignment; view explicitly shared data; update permitted statuses.  
**Must not:** browse unrelated schools/accounts or receive all underlying journals/check-in histories by default.

### 5.4 System administrator / project operator

**Needs:** configure school and Puskesmas entities, staff access, consent versions, safe feature flags, and demo data.  
**Permissions:** manage accounts and configuration; view audit/operational metadata; access content only through a separately approved and audited break-glass process, if such a process is justified.  
**Must not:** have default unrestricted access to journal text or image content.

### 5.5 Parent or guardian

A parent/guardian is part of the legally required consent workflow for child accounts where applicable. This does not automatically make them a reader of the adolescent's private journal or check-ins. Any guardian-facing data access must have a separately justified, disclosed, and approved purpose. The consent workflow must follow the applicable legal pathway and approved institutional policy.

## 6. Scope and release phases

### Phase 1 — prototype (current scope)

- Synthetic data only.
- Responsive Next.js PWA.
- FastAPI backend and PostgreSQL persistence.
- Demo authentication and role/tenant scoping.
- Check-in, optional journal, personal timeline, privacy settings, support information state, and user-initiated referral.
- Staff referral inbox and referral status workflow.
- Model adapters, synthetic examples, evaluation scripts, and feature flags.
- AI insight outputs labelled simulated or disabled.
- MediaPipe experience disabled or synthetic-only.

### Phase 2 — controlled usability testing

- Usability testing with approved participants and appropriate research/institutional review.
- No clinical conclusions.
- Use of real adolescent data only if approved protocol, consent, DPIA, data-processing agreements, security controls, and safeguarding arrangements are complete.
- Evaluate usability and workflow, not diagnostic accuracy.

### Phase 3 — supervised pilot consideration

Requires written sign-off for each gate in Section 17. The pilot must be limited to the partner cohort and service capacity actually approved. Any AI profiling of under-18 users additionally requires a specific PP 17/2025 Article 19 legal assessment and documented exception analysis.

## 7. Core user experience and information architecture

### 7.1 Adolescent application navigation

- Beranda
- Check-in
- Jurnal (optional)
- Perjalanan Saya / Riwayat
- Cari Dukungan
- Privasi & Persetujuan
- Bantuan

Do not show an AI risk score in the main navigation or use a red/amber/green label implying clinical status.

### 7.2 Staff application navigation

- Ringkasan
- Permintaan Dukungan
- Detail Permintaan
- Riwayat Tindak Lanjut
- Profil & Akses

Only aggregate operational summaries may be shown, and small groups must be suppressed or combined where they could expose identities.

### 7.3 Admin navigation

- Organisasi
- Pengguna & Peran
- Persetujuan
- Feature Flags
- Kontak Dukungan
- Audit Log
- Konfigurasi Retensi

## 8. Functional requirements

Priority guide: **P0** = required for prototype; **P1** = important / gated; **P2** = future enhancement.

### 8.1 Onboarding, age, and consent

**FR-001 (P0):** The app shall provide a plain-language welcome screen that describes its purpose, limitations, and who may use it.  
**FR-002 (P0):** The app shall distinguish synthetic demo accounts from real users. Every demo view and demo record must be labelled as synthetic.  
**FR-003 (P0):** The system shall record an age band/eligibility state sufficient to apply the approved consent workflow without collecting unnecessary birth-date detail.  
**FR-004 (P0):** The system shall maintain versioned consent records with purpose, scope, version, timestamp, actor, and status.  
**FR-005 (P0):** Consent shall be granular: service account, structured check-ins, journal storage, optional journal NLP, optional visual processing, and referral data sharing.  
**FR-006 (P0):** The system shall block restricted processing when the required consent/approval state is absent, withdrawn, expired, or refused.  
**FR-007 (P0):** The age-17 guardian notification/confirmation pathway and under-17 guardian workflow shall be configurable according to a written legal/institutional decision. The app must not allow a user to bypass a pending or refused state.  
**FR-008 (P0):** Users shall be able to review current consent, withdraw optional consent, and see the effects of withdrawal.  
**FR-009 (P1):** The system shall support a guardian confirmation link or a manual verified workflow, selected after partner and legal approval. The guardian must not receive automatic access to journal contents.

### 8.2 Structured wellbeing check-ins

**FR-010 (P0):** Users shall be able to submit recurring self-reported wellbeing check-ins.  
**FR-011 (P0):** The check-in shall cover these six domains from the project abstract:

- Sleep.
- Mood.
- Energy.
- Concentration.
- Interests / enjoyment / usual activities.
- Social connection.

**FR-012 (P0):** Each domain shall use understandable labels and an accessible response control. The exact scale and wording shall be configurable after adolescent/stakeholder consultation. Do not label responses with clinical severity terms.  
**FR-013 (P0):** The user may skip optional questions, add an optional note, review answers, and cancel before submission.  
**FR-014 (P0):** Successful submissions shall appear in the user's personal timeline.  
**FR-015 (P0):** The app shall not treat a missed or delayed check-in as a negative indicator.  
**FR-016 (P0):** The app shall explain that check-ins are self-reflection entries and not medical tests.  
**FR-017 (P1):** The system may support a configurable reminder only after user opt-in. Notifications must not reveal sensitive content on a lock screen.

### 8.3 Optional journal

**FR-018 (P0):** Users shall be able to create, edit, and delete an optional private journal entry.  
**FR-019 (P0):** The journal interface shall clearly state who can and cannot see an entry.  
**FR-020 (P0):** Journal entries shall not be visible to counsellors, PKPR staff, or guardians by default.  
**FR-021 (P0):** Journal storage shall remain functional when NLP analysis is disabled or declined.  
**FR-022 (P1):** If journal NLP is approved/enabled, it shall be separately consented, produce only reviewed non-diagnostic theme suggestions, and let the user accept/reject them.  
**FR-023 (P1):** An NLP result shall not become a durable user profile or be shared with staff unless the user explicitly selects it for sharing and the underlying processing is approved.  
**FR-024 (P0):** If the model is unavailable, the app shall save the journal normally and disclose that analysis was unavailable; it must not fabricate an analysis.

### 8.4 Personal timeline and reflection

**FR-025 (P0):** The user shall be able to view their own check-in and journal timeline.  
**FR-026 (P0):** The timeline shall distinguish user-entered values from machine-generated annotations.  
**FR-027 (P0):** The user shall be able to filter by date/type and open an entry.  
**FR-028 (P1):** If legally and clinically approved, a reflection card may describe a change relative to the user's own baseline, using specific supporting self-report variables and a clearly stated observation window.  
**FR-029 (P1):** Reflection cards must show uncertainty, must not use diagnostic labels, and must support dismissal/correction.  
**FR-030 (P0):** Until profiling clearance exists for under-18 users, their live-account timeline shall remain a chronological display without algorithmically generated evaluations or predictions. Synthetic demo accounts may display simulated model output with a persistent simulation label.

### 8.5 Longitudinal pattern analysis — Isolation Forest

**FR-031 (P1, gated):** Provide an Isolation Forest adapter for experiments against synthetic longitudinal check-in data.  
**FR-032 (P1, gated):** The adapter shall use an individual's own historical baseline, not peer or population rankings.  
**FR-033 (P1, gated):** The implementation shall define and document feature transformations, windows, missing-data handling, warm-up/minimum-history requirement, model version, and threshold configuration.  
**FR-034 (P1, gated):** No result shall be emitted when history is insufficient or data quality is inadequate.  
**FR-035 (P1, gated):** Raw anomaly scores shall not be presented as mental-health probability, diagnosis, or risk level.  
**FR-036 (P1, gated):** Any enabled observation shall explain which self-reported dimensions contributed, state that it is not a diagnosis, and allow the user to dismiss it.  
**FR-037 (P0):** Model output shall never create an automatic referral, emergency notification, account restriction, school alert, or staff task.  
**FR-038 (P0):** The backend shall enforce age-based and legal feature gates. Under-18 profiling remains disabled until documented legal and institutional sign-off addressing PP 17/2025 Article 19.

### 8.6 Optional visual reflection — MediaPipe

**FR-039 (P1, gated):** Provide an interface for a MediaPipe-based visual reflection experiment.  
**FR-040 (P0):** Visual processing shall be off by default and shall never be required to use the app.  
**FR-041 (P0):** The system shall not infer emotion, mental state, diagnosis, risk, identity, or demographic characteristics from a face.  
**FR-042 (P1, gated):** The only permitted prototype behaviour is a transparent technical/visual function such as landmark overlay or image-framing feedback, paired with a self-reflection prompt authored by the user.  
**FR-043 (P0):** The prototype shall not persist selfie files, thumbnails, face embeddings, facial templates, or derived landmarks.  
**FR-044 (P0):** Upload/processing must be blocked unless the user has separately consented and all approvals/feature flags are active.  
**FR-045 (P0):** If processing fails, the app shall explain the failure and continue to offer the normal check-in/journal workflow.

### 8.7 User-initiated referral

**FR-046 (P0):** The user shall be able to find configured school counsellor or Puskesmas PKPR support options.  
**FR-047 (P0):** If partner contacts are not configured and verified, the app shall show a configuration-needed state, not invented contacts or response promises.  
**FR-048 (P0):** The user shall initiate the referral and choose the recipient where more than one approved recipient exists.  
**FR-049 (P0):** Before submission, the app shall display the exact information to be shared, including selected check-ins or journal entries.  
**FR-050 (P0):** The default referral payload shall contain no journal entry and no full history. The user must actively select specific additional items.  
**FR-051 (P0):** The system shall create a referral record and audit event transactionally.  
**FR-052 (P0):** The user shall be able to view referral status and a plain-language explanation of each status.  
**FR-053 (P0):** AI scores or model outputs shall not automatically trigger referral creation.  
**FR-054 (P1):** The partner may configure acknowledgement expectations, but the app shall not display an SLA until the partner formally supplies and approves it.

### 8.8 Staff referral workflow

**FR-055 (P0):** Staff shall authenticate and be assigned an explicit role and organisation scope.  
**FR-056 (P0):** Staff shall see only referrals within their authorised school/catchment/assignment.  
**FR-057 (P0):** Staff shall see only the data explicitly shared for that referral.  
**FR-058 (P0):** Staff shall be able to acknowledge, mark contact attempted, schedule/record a follow-up, and close a referral using a controlled status set approved by the partner.  
**FR-059 (P0):** Every staff access and status change shall be auditable.  
**FR-060 (P0):** Staff UI shall state that AI is not a diagnosis and professionals determine follow-up.  
**FR-061 (P1):** Staff may add operational notes, but note visibility, retention, and clinical-record status must be agreed with the partner before activation.

### 8.9 Administration and configuration

**FR-062 (P0):** Admins shall manage schools, catchment, partner contacts, and staff role assignments in demo mode.  
**FR-063 (P0):** Admins shall configure consent text versions and record which version applies to each user.  
**FR-064 (P0):** Feature flags shall be centrally controlled and server-enforced.  
**FR-065 (P0):** Feature flags for child profiling and selfie processing shall default off.  
**FR-066 (P0):** Admins shall be able to disable an account/session and revoke staff access.  
**FR-067 (P0):** Admin users shall not have default unrestricted access to journals.  
**FR-068 (P1):** Aggregate operational reporting shall suppress small groups and avoid school/class rankings.

### 8.10 Privacy, data rights, and audit

**FR-069 (P0):** Users shall be able to read a plain-language privacy explanation.  
**FR-070 (P0):** Users shall be able to request a copy of their data through an approved export workflow.  
**FR-071 (P0):** Users shall be able to request account/data deletion and withdraw optional processing consent.  
**FR-072 (P0):** The system shall stop new optional processing when consent is withdrawn.  
**FR-073 (P0):** The system shall maintain a retention schedule and document any legally required retention exception.  
**FR-074 (P0):** Audit events shall record actor, action, object reference, timestamp, reason/context where required, and outcome without copying sensitive payload content into the audit log.  
**FR-075 (P0):** No sensitive data shall be included in frontend telemetry, application logs, or analytics.

## 9. AI and data requirements

### 9.1 Data sources

| Data source | Required? | Purpose | Default visibility | Prototype status |
|---|---:|---|---|---|
| Structured check-ins | Yes for check-in flow | User reflection and synthetic longitudinal experiments | User only | Synthetic records only |
| Journal text | No | Optional self-expression; optional theme analysis | User only | Synthetic/test text only |
| Selfie/image | No | Optional visual interaction experiment | User only; transient if ever enabled | Disabled or synthetic-only |
| Referral request | No | Connect user with human support | User and authorised recipient | Demo workflow |
| Staff operational note | No | Follow-up administration | Authorised staff under partner policy | Demo only |

### 9.2 Check-in feature model

The check-in should cover sleep, mood, energy, concentration, interests/usual activities, and social connection. Exact item wording and response scales require adolescent and professional consultation. Do not present the scales as diagnostic instruments.

The data model should support:

- User identifier.
- Timestamp and timezone.
- Check-in schema version.
- A value for each domain, including an explicit missing/skipped state.
- Optional user-entered note.
- Consent/purpose context.
- Source (`user_entry` or synthetic seed).

Avoid collecting precise location, school schedule, contacts, or device telemetry unless a documented necessity exists.

### 9.3 Isolation Forest experiment

The purpose is to experiment with identifying unusual changes in a person's own self-reported pattern—not to predict a mental-health condition.

Required engineering documentation:

- Feature definitions and transformations.
- Baseline/window selection.
- Minimum-history rule and warm-up behaviour.
- Missing-data handling.
- Contamination/threshold settings and rationale.
- Model version and reproducibility metadata.
- Known limitations and expected failure modes.
- Synthetic test scenarios including normal variation, missing data, gradual shifts, abrupt shifts, and noise.

Do not invent a clinically valid threshold. The minimum-history value and anomaly threshold are engineering parameters until evaluated. Keep them configurable and label all early output experimental.

### 9.4 IndoBERT journal-theme experiment

Use IndoBERT only if an appropriate model/checkpoint, licence, documented task, and evaluation approach are available. Do not invent a training dataset or claim Indonesian-language performance. The initial task should be limited to a reviewed non-diagnostic theme taxonomy (for example, school workload, sleep, friendships/social connection, family context, or general daily activities) if validated as appropriate by the project team.

Do not run sentiment/emotion inference as a proxy for a user's true mental state. Do not implement an unvalidated suicide/self-harm classifier. Users must be able to reject suggestions. Journal text must not be automatically disclosed to staff.

### 9.5 MediaPipe experiment

Facial movement alone cannot reliably reveal a person's actual emotion or mental-health status. This feature must not be represented as emotion recognition. The only prototype function permitted is a transparent landmark overlay or technical framing/visibility interaction, with the user—not the model—providing the reflection. Do not persist image or landmark data. The feature remains disabled by default pending legal/ethical/privacy review.

### 9.6 Explainability and user language

Approved user-facing reflection language should be descriptive and tentative. Example:

> "In your last few check-ins, you reported sleeping less often than you usually do. This is only a reflection of the answers you entered—not a diagnosis. Does this match how things have felt lately?"

Prohibited language examples:

- "You are depressed."
- "AI detected anxiety."
- "Your face shows sadness."
- "Your mental health risk is 82%."
- "You need professional treatment."
- "You are safe because the model found no risk."

## 10. High-level information architecture and screens

### Adolescent screens

| Screen | Core elements | Key actions |
|---|---|---|
| Welcome | Purpose, non-diagnostic disclaimer, privacy promise, language | Continue / read privacy details |
| Eligibility & consent | Age band, applicable permission state, separate purposes | Continue / pause / withdraw |
| Home | Greeting, latest check-in date, simple next step, support entry | Check in / journal / ask for support |
| Check-in | Six domains, optional context, progress indicator | Save / go back / cancel |
| Review check-in | Submitted answers and correction controls | Confirm / edit |
| Journal | Private-by-default explanation, editor, optional NLP choice | Save / delete / analyse if approved |
| Timeline | Chronological cards, date filters, source labels | Open / edit / delete |
| Reflection | Non-diagnostic insight or disabled/simulated state | Reflect / dismiss / correct |
| Support | Verified support routes and availability disclaimer | Choose recipient / start request |
| Referral review | Recipient and exact data sharing summary | Submit / edit / cancel |
| Referral status | Status, timestamps, next-step explanation | View details / cancel if allowed |
| Privacy settings | Consent scopes, export, deletion, privacy details | Change / withdraw / request data |
| Help | Approved local contacts and immediate-help guidance | Contact configured service |

### Staff screens

| Screen | Core elements | Key actions |
|---|---|---|
| Staff sign-in | Authentication and role context | Sign in |
| Referral inbox | Assigned referrals, status, age-safe minimal identifiers | Open referral |
| Referral detail | User-selected share packet and consent provenance | Acknowledge / follow up / close |
| Referral history | State transitions and staff actions | Review |
| Staff account | Role and organisation scope | Sign out / request access change |

### Admin screens

| Screen | Core elements | Key actions |
|---|---|---|
| Organisation management | Schools, catchment, partner contacts | Create/edit/disable |
| Staff management | Staff identities, assigned roles/scopes | Invite / revoke |
| Consent management | Consent templates and versions | Publish a version |
| Feature flags | Flag state, reason, approval reference | Enable/disable where authorised |
| Audit | Searchable access/configuration events | Review/export as permitted |
| Retention config | Retention schedule and deletion job status | Review/configure |

## 11. Data model proposal

The final schema may adapt to the repository, but it must preserve these concepts and access boundaries.

### Core entities

- `User`: identity, account status, role category, age band/verification state, timestamps.
- `Organisation`: school or Puskesmas organisation.
- `OrganisationMembership`: user/staff to organisation mapping, role, scope, validity.
- `ConsentRecord`: subject, purpose/scope, version, state, actor, timestamp, evidence reference, withdrawal time.
- `CheckIn`: subject, timestamp, schema version, six self-report fields, optional note, origin/synthetic label.
- `JournalEntry`: subject, content, created/updated times, visibility, consent reference, deletion state.
- `JournalThemeSuggestion`: entry reference, taxonomy key, model version, supporting span/reference, status (`pending`, `accepted`, `rejected`), created time. No diagnostic labels.
- `ModelRun`: model key/version, feature flag and approval context, input-window metadata, result metadata, status. Do not persist raw sensitive inputs in logs.
- `PatternObservation`: user-facing descriptive output, evidence references, uncertainty, model version, visibility, dismissed/corrected state. Disabled for under-18 real users pending legal clearance.
- `Referral`: requester, target organisation/recipient, status, created time, consent/provenance reference, limited share manifest.
- `ReferralSharedItem`: explicit references to selected check-ins/journal entries and a snapshot of the approved sharing payload, with retention controls.
- `ReferralEvent`: immutable status transition/action record, actor, timestamp, safe notes/reference.
- `AuditEvent`: actor, action, object reference, timestamp, tenant, result, correlation ID; no copied sensitive payload.
- `FeatureFlag`: flag key, enabled state by environment/cohort/age group, approval reference, updated by/time.
- `PartnerContact`: verified contact route, display wording, service hours/response expectations only if officially supplied, verification date, owner.

### Data separation and classification

- **Identity data:** account handle, contact method if needed, age eligibility state.
- **Sensitive wellbeing data:** check-ins, notes, journal text, generated themes.
- **Referral data:** selected information shared with a defined human recipient.
- **High sensitivity / image data:** transient image processing only; do not persist in the prototype.
- **Operational data:** staff roles, organisation membership, referral statuses, audit events.

Use row/tenant-level scoping or equivalent service-level controls. Consider PostgreSQL row-level security only if it can be applied and tested consistently; do not rely on it as the sole authorisation layer.

## 12. API requirements

Use versioned REST endpoints, typed schemas, consistent error envelopes, and OpenAPI documentation. The exact route names may vary, but equivalent behaviour is required.

### Authentication and onboarding

- `POST /api/v1/auth/demo-session` — synthetic demo account only, disabled in production.
- `POST /api/v1/auth/logout`
- `GET /api/v1/me`
- `GET /api/v1/me/consents`
- `POST /api/v1/me/consents`
- `POST /api/v1/me/consents/withdraw`

### Check-ins and journal

- `POST /api/v1/check-ins`
- `GET /api/v1/check-ins`
- `GET /api/v1/check-ins/{id}`
- `PATCH /api/v1/check-ins/{id}`
- `DELETE /api/v1/check-ins/{id}`
- `POST /api/v1/journal-entries`
- `GET /api/v1/journal-entries`
- `GET /api/v1/journal-entries/{id}`
- `PATCH /api/v1/journal-entries/{id}`
- `DELETE /api/v1/journal-entries/{id}`
- `POST /api/v1/journal-entries/{id}/theme-analysis` — feature/consent gated.

### Timeline and insights

- `GET /api/v1/timeline`
- `GET /api/v1/reflections` — disabled/limited where legal gate requires.
- Internal model endpoints must not be exposed as public client endpoints without product and security review.

### Referrals

- `GET /api/v1/support-options`
- `POST /api/v1/referrals`
- `GET /api/v1/referrals`
- `GET /api/v1/referrals/{id}`
- `POST /api/v1/referrals/{id}/cancel` — only where allowed by workflow.
- `GET /api/v1/staff/referrals`
- `GET /api/v1/staff/referrals/{id}`
- `POST /api/v1/staff/referrals/{id}/events`

### Privacy and administration

- `POST /api/v1/me/data-export-requests`
- `POST /api/v1/me/deletion-requests`
- `GET /api/v1/admin/organisations`
- `POST /api/v1/admin/organisations`
- `GET /api/v1/admin/staff`
- `POST /api/v1/admin/staff/invitations`
- `GET /api/v1/admin/feature-flags`
- `PATCH /api/v1/admin/feature-flags/{key}`
- `GET /api/v1/admin/audit-events`

Every route must enforce server-side identity, consent, age, role, organisation, and feature-flag rules as applicable. Do not trust the client to supply its own scope.

## 13. Non-functional requirements

### 13.1 Security

- TLS in deployed environments.
- Secure session handling and CSRF protection where applicable.
- Password hashing using a modern, maintained password-hashing algorithm if passwords are used.
- Rate limiting and abuse protection.
- Strict request validation and output encoding.
- Least privilege and server-side object-level authorisation.
- Encryption at rest and encrypted backups in production.
- Secure secrets management.
- Redacted logs and safe error messages.
- Dependency and secret scanning.
- Audit trail for sensitive staff actions.

### 13.2 Privacy

- Privacy-high defaults for child-facing experiences.
- No precise geolocation collection.
- No ad tracking or session replay.
- Journal/check-in privacy by default.
- Granular consent and withdrawal.
- Documented retention/deletion policy.
- No private API response caching by the PWA service worker.
- No selfie retention in the initial build.

### 13.3 Performance and reliability

Prototype targets (engineering targets, not clinical outcomes):

- Common screens should feel responsive on mid-range mobile devices and ordinary Indonesian mobile connections.
- Check-in submission should return a clear success/failure state without duplicate creation on retry.
- API operations should use pagination for timelines and staff inboxes.
- Model processing must have timeouts and safe failure behaviour.
- A model timeout must not block saving a check-in or journal entry.
- Health endpoints must not expose secrets or personal data.

The agent should measure actual performance and document results rather than assert unmeasured targets were achieved.

### 13.4 Accessibility and usability

- Aim for WCAG 2.2 AA where practicable.
- Keyboard-operable controls, visible focus, semantic labels, accessible validation, sufficient colour contrast, and reduced-motion support.
- Mobile-first, responsive layout.
- Plain Bahasa Indonesia and non-stigmatising copy.
- Avoid colour-only status encoding and clinical traffic-light metaphors.

### 13.5 PWA behaviour

- Installable on supported mobile browsers.
- Cache application shell/static assets only.
- Do not cache private check-ins, journal entries, referrals, or staff pages.
- On sign-out, clear app-managed sensitive in-memory state.
- Offline mode may show a neutral offline message; do not silently queue sensitive submissions unless a separate threat model and approval explicitly allow it.

## 14. UI content and tone requirements

Use Bahasa Indonesia as the default interface language. Copy should be warm, brief, clear, and respectful. Do not shame users for missing a check-in or declining a feature.

Suggested explanatory copy (adapt with adolescent and safeguarding review):

- "SAPA membantu kamu mencatat hal-hal yang kamu rasakan dari waktu ke waktu. Ini bukan tes atau diagnosis."
- "Jurnalmu bersifat pribadi. Isinya tidak dibagikan kepada konselor kecuali kamu memilih bagian tertentu untuk dibagikan melalui permintaan dukungan."
- "Analisis otomatis bisa keliru. Kamu boleh mengabaikan atau mengoreksi saran yang muncul."
- "Kamu tidak harus mengunggah foto untuk menggunakan SAPA."
- "Kamu bisa meminta dukungan manusia kapan pun melalui pilihan yang tersedia."

Avoid statements implying live monitoring or guaranteed intervention. The final privacy/safeguarding wording must be reviewed by the partner institution and qualified counsel before live use.

## 15. Analytics and reporting

### Prototype dashboard metrics

- Number of synthetic demo check-ins.
- Check-in completion/abandonment in test sessions.
- Referral workflow completion in demo scenarios.
- Time between synthetic referral creation and demo staff acknowledgement.
- Model run counts, disabled/gated attempts, and synthetic evaluation results.
- False-alert simulation count and user-dismissal behaviour.

### Future pilot evaluation (requires approval)

- Referral completion rate.
- Time to human review.
- False-alert burden.
- Model performance against a properly approved reference/evaluation design.
- Usability and adolescent trust.
- Staff workload and referral capacity.

Do not use engagement metrics to infer that wellbeing improved. Avoid small-cell reports that could identify students. Do not create an individual student risk ranking.

## 16. Risks and mitigations

| Risk | Why it matters | Required mitigation |
|---|---|---|
| Child-profiling restrictions | Longitudinal AI may meet PP 17/2025 profiling definition | Synthetic-only prototype; under-18 AI profiling off by default; documented Article 19 legal assessment and approval gate |
| Invalid/incomplete consent | Minors and adults require different consent handling | Age-aware, granular, versioned, auditable consent workflow; block processing until complete |
| False positives | Can cause anxiety, stigma, unnecessary workload | Descriptive/non-diagnostic wording; uncertainty; human-led review; evaluate false-alert burden |
| False negatives | Could create false reassurance | Never say "safe" or "no issue"; no crisis-screening claim; provide support option regardless of model output |
| Facial-analysis harm | Appearance does not reliably reveal actual emotion | No emotion or mental-state inference; optional, disabled, transient, non-diagnostic feature only |
| Journal privacy breach | Journal may contain highly sensitive disclosures | Private by default; strict access controls; explicit selected sharing; encryption and audit |
| Staff over-access | School/clinic data can be misused | Least privilege, organisation scoping, access audit, staff training and approved policy |
| Referral capacity shortage | App may collect requests the service cannot handle | Verify capacity/contact routes before pilot; no invented SLA; pause referral intake if partner capacity is unavailable |
| Model bias | Language, culture, disability, context may affect outputs | Synthetic stress tests, subgroup evaluation when lawfully approved, transparency, human oversight, no unsupported claims |
| Data breach | Wellbeing data can cause significant harm | Threat model, encryption, access review, incident response, retention minimisation |
| Overreliance on AI | User/staff may treat suggestions as truth | Explicit AI limitations, uncertainty, no automatic referral, human determination |
| Digital access gap | Some users may have limited data/device access | Lightweight mobile PWA, low-bandwidth design, non-digital partner pathway where feasible |
| Inadequate safeguarding protocol | Sensitive disclosures need agreed handling | Named safeguarding lead, professional-approved procedure, verified local contact information before real use |

## 17. Release gates and go/no-go checklist

No real minor or live institution may be onboarded until every applicable gate is completed and recorded.

### Legal and privacy gates

- [ ] Qualified Indonesian legal/privacy review of UU PDP and PP 17/2025 in the actual deployment context.
- [ ] Written analysis of whether longitudinal AI constitutes child profiling under PP 17/2025 Article 19 and, if relied upon, which exception is applicable and why.
- [ ] DPIA / Penilaian Dampak Pelindungan Data Pribadi completed and approved as required.
- [ ] Controller/processor roles documented for the project team, schools, Puskesmas, and vendors.
- [ ] Cross-border transfer and vendor processing review completed, where relevant.
- [ ] Age-aware consent and guardian workflow approved, including the 17-year-old pathway.
- [ ] Retention, withdrawal, deletion, and breach-notification procedures approved.
- [ ] Privacy notices and child-friendly explanations reviewed.

### Institutional and safeguarding gates

- [ ] Written approval from participating school(s) and Puskesmas.
- [ ] Named project owner and named safeguarding lead.
- [ ] Professional oversight and referral acceptance criteria agreed.
- [ ] Verified contact information and service hours supplied by partner.
- [ ] Referral status workflow and operational capacity agreed.
- [ ] Procedure for urgent disclosures reviewed and approved; responsibilities and response limitations explicit.
- [ ] Staff access policy and training completed.
- [ ] Usability/research review and participant consent process approved for any real-person testing.

### Clinical and AI gates

- [ ] Clinical/professional review of check-in wording and user-facing insights.
- [ ] Model documentation and independent evaluation plan approved.
- [ ] Adequate data, validation design, fairness assessment, and limitations documented before any live AI claim.
- [ ] AI does not make diagnoses, clinical decisions, or automatic referrals.
- [ ] MediaPipe use reviewed separately; no emotion/mental-state inference.
- [ ] Explicit feature-specific go/no-go approval recorded.

### Security and operational gates

- [ ] Threat model and security assessment completed.
- [ ] Penetration testing or equivalent security review completed at a level appropriate to deployment risk.
- [ ] Backup, restore, access-revocation, and incident-response procedures tested.
- [ ] PWA cache and device-sharing risks tested.
- [ ] Production secrets, monitoring, alerting, logging, and retention configured.
- [ ] Partner staff accounts and scopes tested.
- [ ] No unresolved critical/high security defects.

If any applicable gate is unchecked, keep the system in synthetic/demo mode and keep sensitive AI features disabled.

## 18. Acceptance criteria

The prototype is accepted when:

1. A synthetic adolescent demo account can complete onboarding and see its applicable consent/feature state.
2. A synthetic user can create, view, edit, and delete a check-in.
3. The check-in covers all six specified domains and supports skipped/optional values.
4. The synthetic user can create, edit, and delete a private journal entry.
5. Journal content is inaccessible to staff unless specifically selected for an explicit demo referral.
6. The user's timeline shows only their own records and clearly distinguishes simulated AI annotations.
7. The user can create a referral, review the exact share packet, submit it, and view its state.
8. Staff can only see referrals within their role and organisation scope.
9. Staff can acknowledge and update an authorised referral with an audit trail.
10. The API blocks under-18 profiling and selfie processing when feature flags are off, including direct requests.
11. No AI result creates a referral or emergency alert.
12. The PWA does not cache private API responses.
13. Consent withdrawal prevents future optional processing and produces an auditable deletion/retention workflow state.
14. All demo records are clearly synthetic.
15. The README supports setup from a clean checkout using documented commands.
16. Unit/integration/end-to-end tests cover the critical journeys and access boundaries.
17. The final implementation report clearly identifies simulated, disabled, and approval-blocked features.

## 19. Open decisions to resolve with stakeholders

The agent should document these as open decisions rather than inventing answers:

1. Which partner schools and which Puskesmas are participating, and who is the authorised service owner?
2. What is the exact age-verification and guardian-consent procedure for ages 15–17, including age 17?
3. What is the approved interpretation and application of PP 17/2025 Article 19 to the planned longitudinal analysis?
4. Is a chronological, user-controlled wellbeing log permissible for minors in the intended deployment context, and under what notice/consent conditions?
5. What check-in scale and Bahasa Indonesia wording will adolescents and professionals approve?
6. What is the professional-approved safeguarding and urgent-disclosure protocol?
7. Which counsellors/PKPR recipients can accept referrals, and what is their actual capacity and response expectation?
8. What exact information may be shared in a referral, and what data must remain private?
9. What retention periods apply to check-ins, journals, referrals, operational notes, consent evidence, and audit logs?
10. Will model processing be self-hosted/on-device, and where will data physically be processed/stored?
11. Which IndoBERT checkpoint and licence are acceptable, and what non-diagnostic taxonomy will be used?
12. Is the MediaPipe visual feature necessary at all for the first pilot, given its additional privacy and safeguarding burden?
13. What accessibility, disability, language, and low-connectivity needs should be prioritised in the partner cohort?
14. Which research/ethics review is needed before usability research involving minors?

## 20. References and source notes

### Project source

`PKSMW_STACK2026_Abstract_SAPA_Remaja_AI.docx` (uploaded project abstract, 2 pages). The document describes the problem, intended users, proposed solution, differences from alternatives, planned technologies, synthetic-data-first approach, risks, safeguards, and evaluation plan.

### Legal and child-centred AI references to verify before deployment

- Republic of Indonesia, Law No. 27 of 2022 on Personal Data Protection (UU PDP), official JDIH Komdigi: https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/undangundang%2Bnomor%2B27%2Btahun%2B2022
- Republic of Indonesia, Government Regulation No. 17 of 2025 on Governance of Electronic System Implementation for Child Protection, official BPK JDIH: https://peraturan.bpk.go.id/Details/316698/pp-no-17-tahun-2025
- Official text of PP 17/2025: https://peraturan.bpk.go.id/Download/377994/PP%20Nomor%2017%20Tahun%202025.pdf
- UNICEF, *Guidance on AI and children*, Version 3.0, December 2025: https://www.unicef.org/innocenti/reports/policy-guidance-ai-children

The legal summary in this PRD is a software-design warning, not legal advice. Re-check authoritative full texts and obtain qualified local review before deployment.

---

## Appendix A — Suggested status vocabulary

The exact workflow must be approved by each partner. Suggested neutral statuses:

- `submitted` — request successfully sent.
- `received` — authorised service has acknowledged receipt.
- `contact_attempted` — staff recorded an attempt to contact the user.
- `follow_up_scheduled` — a follow-up was agreed/scheduled.
- `in_progress` — human follow-up is underway.
- `completed` — the referral workflow was completed according to partner policy.
- `cancelled_by_user` — user cancelled where cancellation is allowed.
- `closed_by_service` — service closed the request with a recorded reason category.

Do not use labels such as "low risk", "high risk", "depressed", or "cleared" as referral statuses.

## Appendix B — Suggested feature-flag names

All sensitive flags default to off. Names are illustrative; use the repository's configuration pattern.

```text
DEMO_MODE=true
ALLOW_REAL_USER_REGISTRATION=false
ALLOW_UNDER18_LONGITUDINAL_PROFILING=false
ALLOW_UNDER18_AI_INSIGHTS=false
ALLOW_ISOLATION_FOREST=false
ALLOW_JOURNAL_NLP=false
ALLOW_MEDIAPIPE_VISUAL_REFLECTION=false
ALLOW_REAL_REFERRAL_DELIVERY=false
ALLOW_STAFF_JOURNAL_ACCESS=false
```

A flag being enabled is not, by itself, proof of approval. Store an approval reference, approver, scope, environment, date, and expiry/review date for any sensitive activation.
