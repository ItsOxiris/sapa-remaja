# Release gates & feature-flag matrix

**Current state: SYNTHETIC DEMO ONLY.** No real adolescent, school or Puskesmas may be onboarded until every gate in PRD §17 is signed off.

## Feature-flag matrix (defaults)

| Flag | Default | Legal-gated | Hard-locked until `SAPA_LEGAL_GATE_CLEARED` | Effect when off |
|---|---|---|---|---|
| `DEMO_SYNTHETIC_AI_SANDBOX` | **on** (demo) | no | no | No simulated AI even for synthetic adults |
| `ALLOW_REAL_USER_REGISTRATION` | off | yes | no | Only seeded synthetic accounts exist |
| `ALLOW_UNDER18_LONGITUDINAL_PROFILING` | off | yes | **yes** | `/reflections` → `blocked: under18_legal_gate` |
| `ALLOW_UNDER18_AI_INSIGHTS` | off | yes | **yes** | Theme analysis for under-18 → 403 |
| `ALLOW_ISOLATION_FOREST` | off | yes | no | No pattern analysis for non-synthetic accounts |
| `ALLOW_JOURNAL_NLP` | off | yes | no | No theme analysis for non-synthetic accounts |
| `ALLOW_MEDIAPIPE_VISUAL_REFLECTION` | off | yes | **yes** | `/visual-reflection` → 403 |
| `ALLOW_REAL_REFERRAL_DELIVERY` | off | yes | no | Referrals stay in the demo system and the UI says so |
| `ALLOW_STAFF_JOURNAL_ACCESS` | off | yes | **yes** | No such access path exists at all |

Environment: `SAPA_DEMO_MODE=true` (local only) · `SAPA_LEGAL_GATE_CLEARED=false` · `SAPA_GUARDIAN_POLICY_17=confirmation_required`.

Enabling any legal-gated flag requires an approval reference, an approver and a review date. The change is audited. **An enabled flag is not proof of approval.**

## Status by capability

| Capability | Status |
|---|---|
| Check-in, journal, timeline, privacy, export, deletion, referral, staff workflow, admin config, audit | **Implemented & tested** (synthetic data) |
| Own-baseline pattern reflection | **Simulated** (synthetic adults only) · blocked for under-18 |
| Journal theme suggestions | **Simulated** keyword mock; IndoBERT not configured |
| MediaPipe visual reflection | **Disabled** (interface only) |
| Guardian consent workflow | **Simulated** by an admin demo toggle; the real procedure is unapproved |
| Help / urgent contacts | **Configuration-needed state**; no verified contacts |
| Real referral delivery / notifications | **Not implemented** (flag off) |

## Blockers & approvals still needed

**Legal / privacy**
- Qualified review of UU PDP and PP 17/2025.
- A written Art. 19 profiling analysis.
- An approved DPIA.
- Controller/processor roles.
- An approved age-17 and under-17 guardian pathway.
- Retention, deletion and breach procedures.
- Reviewed child-friendly notices.

**Institutional / safeguarding**
- Named partner schools and Puskesmas with written approval.
- A named project owner and safeguarding lead.
- An urgent-disclosure protocol.
- Verified contacts and service hours.
- Agreed referral capacity and statuses.
- Staff training.
- Ethics review for usability testing.

**Clinical / AI**
- Professional review of check-in wording and reflection language.
- An evaluation plan (false-alert burden, fairness).
- An IndoBERT checkpoint, licence and taxonomy decision.
- A separate MediaPipe review, or dropping the feature.

**Security / operations**
- Threat model review and pentest.
- TLS and encryption at rest.
- Managed secrets.
- Backup and restore tests.
- Monitoring.
- A production authentication provider.
