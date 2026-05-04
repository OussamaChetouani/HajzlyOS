---
name: go-live-checklist
description: 8-gate sequence that must all pass before the first real patient touches the system. Use for pre-launch sign-off and any "are we ready" question.
---

# Go-Live Checklist

## When to use
- Pre-launch validation by CTO/AUDITOR.
- Anyone asks "can we let real patients in".

## Gates (all must be ✅ before launch)
| # | Requirement | Source skill / file |
|---|---|---|
| G1 | Make.com credits restored, all 8 scenarios active | `migration_plan.md` Stage 0 |
| G2 | S4 reschedule path closes original record (LOG-PENDING-002) | `skills/s4-response-processing` (Path C fix) |
| G3 | S11 eventTitle vs `payload.type` verified, switch corrected (LOG-PENDING-003) | `skills/s11-calcom-webhook-sync` (treatment switch) |
| G4 | CONTACT_LOG writes added to S4 confirm/cancel/reschedule (LOG-PENDING-004) | `skills/s4-response-processing` |
| G5 | Error handler scenario active + ERROR_LOG table + S1/S4/S11 wired to it (LOG-PENDING-005) | `reference/known-issues.md` |
| G6 | Full regression: all 8 scenarios PASS | `skills/scenario-testing` |
| G7 | GDPR/consent: Patient Intake form has consent checkbox; `Consent_Given` + `Consent_Date` on PATIENTS; DPAs verified | `migration_plan.md` Stage 3.1 |
| G8 | CTO/AUDITOR written sign-off entry in `execution_log.md` | `agents/cto-auditor.md` |

## Steps
1. For each gate, verify the source artifact and record ✅ or ❌ with evidence reference.
2. If any ❌ → STOP. Block launch. Log the blocking gate in `execution_log.md`.
3. If all ✅ → CTO/AUDITOR appends sign-off entry; system is launchable.

## Constraints
- No partial launches. The gate set is atomic.
- G7 is non-negotiable — health data without consent is unacceptable legal exposure.
- No agent other than CTO/AUDITOR may close G8.

## Edge cases
- **A gate flips back to ❌ after sign-off** → CTO/AUDITOR re-runs the full set; sign-off is invalidated.
- **Twilio sender suspension during launch** → declare incident, suspend bookings, rerun G6.

## Expected output
A populated checklist with evidence per gate, and either a launch authorization entry in `execution_log.md` or a clearly-named blocker.
