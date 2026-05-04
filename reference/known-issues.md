# Known Issues & Component Status

Mirror of `memory.md` §4 + `current_state.md`. Update via `skills/memory-update`.

## Component classification snapshot (2026-04-29)
| Component | Classification |
|---|---|
| Airtable schema (7 tables) | ✅ Stable |
| Supabase SLOTS | ✅ Stable |
| Cal.com 5 event types | ✅ Stable |
| Airtable interfaces (5) | ✅ Stable |
| Airtable forms (3) | ✅ Stable |
| Twilio Function | ✅ Stable |
| Twilio Studio flow | ✅ Stable |
| TREATMENT_PLANS table | ✅ Stable (unused) |
| S1 / S2 / S3 / S5 / S6 / S7 / S11 | ⚠️ Risky (configured, non-executable) |
| S4 | ⚠️ Risky (reschedule path broken) |
| S4 reschedule closure | ❌ Broken |
| CONTACT_LOG writes (S4 confirm/cancel/reschedule) | ❌ Broken |
| Error handling | ❌ Broken |
| Make.com execution | ❌ Broken (credits exhausted) |

## Critical issues
| Issue | Impact | Status |
|---|---|---|
| Make.com credits exhausted | System non-executable | ❌ Blocker |
| S4 reschedule never closes original record | Orphaned `Reschedule Requested` rows | ❌ Not fixed (LOG-PENDING-002 / migration 1.1) |
| CONTACT_LOG empty (S4 confirm/cancel/reschedule, S2, S3, S7 don't write) | No audit trail / channel analytics | ❌ Not fixed (migration 1.3) |
| S11 `eventTitle` vs `payload.type` | All Treatment_IDs may silently default to TRT-001 | ⚠️ Unverified (LOG-PENDING-003 / migration 1.2) |
| S11 dedup race (S1 + S11 concurrent) | Possible duplicate APPOINTMENTS | ⚠️ Partially fixed; tested, monitor post-launch |

## Structural issues
| Issue | Impact | Status |
|---|---|---|
| No error handler in any scenario | Silent failures invisible | ❌ Not fixed (migration 2.1) |
| No Make.com failure alerts | Outages invisible to clinic | ❌ Not fixed (migration 2.1) |
| `Raw_Reliability_Score` non-atomic increment | Race under load | ⚠️ Known |
| Make.com ~50k ops/month vs Core 10k | Plan upgrade required | ❌ Confirmed |

## Minor issues
| Issue | Impact | Status |
|---|---|---|
| S11 `Has_Active_Appointment` set twice on Else path (modules 7 + 42) | Redundant write | ⚠️ Known, harmless |
| S2/S3 timezone sensitivity | Wrong reminder timing | ⚠️ Partially mitigated (UTC enforced) |
| No PRACTITIONERS table | Multi-dentist routing impossible | ❌ Not built |
| No Clinic_ID field | Multi-clinic expansion blocked | ❌ Not built |
| GDPR / consent infrastructure | Legal liability | ❌ Not built (migration 3.1) |

## Recovery items (in priority order)
1. Restore Make.com credits / upgrade to Teams. Verify all 8 scenarios active.
2. Fix S4 Path C — close original record on reschedule.
3. Verify S11 treatment switch field path; correct all 4 switch functions if needed.
4. Add CONTACT_LOG writes to S4 Paths A/B/C (D already does it).
5. Build error handler scenario + ERROR_LOG table; wire S1, S4, S11 to it.
6. Full regression — all 8 scenarios PASS via `skills/scenario-testing`.
7. GDPR / consent (Patient Intake checkbox + `Consent_Given` / `Consent_Date`).
8. CTO/AUDITOR sign-off (`skills/go-live-checklist` G8).
