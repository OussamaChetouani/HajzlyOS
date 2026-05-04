---
name: s4-response-processing
description: Routes inbound WhatsApp replies (1/2/3 family) into Confirm, Cancel, Reschedule, or Unrecognized paths. Use when building, modifying, or testing Make.com Scenario 4.
---

# S4 — Response Processing

## When to use
- Building or editing S4.
- Diagnosing a patient reply that never updated the appointment.
- Implementing the pending fixes (reschedule closure, CONTACT_LOG writes).

## Trigger
Custom Twilio webhook. Twilio Studio's `Forward_to_Scenario_4` widget POSTs `{Body, From, To}` here when the inbound message matches the confirmation regex.

## Phone-prefix rule (apply to every patient lookup in this scenario)
```
replace(From; "whatsapp:"; "")
```
Twilio's `From` arrives as `whatsapp:+212XXXXXXXXX`; Airtable PATIENTS stores `+212…` only.

## Router
1. **Webhook** — receives Body, From, To.
2. **Text parser** — normalize body (lowercase, trim).
3. **Router** — 4 paths driven by the parsed body.

---

## Path A — Confirm  (1, yes, yeah, yep, sure, ok, okay, confirm, confirmed)
1. Airtable Search PATIENTS — `{Phone}="{{stripped From}}"`, limit 1.
2. Airtable Search APPOINTMENTS — `AND({Patient_ID}="{{patient.Patient_ID}}", {Status}="Awaiting Confirmation")`, limit 1.
3. Airtable Update APPOINTMENTS — `Status = Confirmed`, `Confirmation_Timestamp = now`, `Updated_At = now`.
4. Twilio Send WhatsApp — confirmation message.

Note: `Has_Active_Appointment` is NOT cleared — the patient still has an appointment.

---

## Path B — Cancel  (2, no, nope, cancel, cancelled)
1. Airtable Search PATIENTS — by stripped phone.
2. Airtable Search APPOINTMENTS — Patient_ID + Status="Awaiting Confirmation".
3. Airtable Update APPOINTMENTS — `Status=Cancelled`, `Cancellation_Reason=Patient`, `Updated_At=now`.
4. Supabase Upsert SLOTS — `Status=Available`, `Updated_At=now`.
5. HTTP POST `https://api.cal.com/v2/bookings/{{Cal_Booking_ID}}/cancel` — body `{ "cancellationReason": "Patient cancelled via WhatsApp" }`, header `cal-api-version: 2024-08-13`, Bearer auth.
6. Twilio Send WhatsApp — cancellation confirmation.
7. HTTP POST → S5 webhook URL — body JSON `{ Treatment_ID, Slot_ID, Appointment_ID }`.
8. Airtable Update PATIENTS — `Has_Active_Appointment = false`.

---

## Path C — Reschedule  (3, reschedule, change, move, "another time")  ⚠️ partially broken
Currently built and tested:
1. Airtable Search PATIENTS — by stripped phone.
2. Airtable Search APPOINTMENTS — Patient_ID + Status="Awaiting Confirmation".
3. Airtable Update APPOINTMENTS — `Status=Reschedule Requested`, `Updated_At=now`.
4. Supabase Upsert SLOTS — `Status=Available`, `Updated_At=now`.
5. Twilio Send WhatsApp — `https://cal.com/hajzly/{{slug switch on Treatment_ID}}?patientId={{Patient_ID}}`.

**Pending fix (LOG-PENDING-002 / migration 1.1):** add a step 6 — Airtable Update APPOINTMENTS on the SAME original record:
- `Status = Cancelled`
- `Cancellation_Reason = Reschedule`
- `Updated_At = now`

Without step 6, the original record stays `Reschedule Requested` forever and orphans accumulate.

---

## Path D — Unrecognized  (anything else)
1. Twilio Send WhatsApp — "Please reply 1, 2, or 3."
2. Airtable Create CONTACT_LOG — `Channel=WhatsApp`, `Direction=Inbound`, `Message_Type="Unrecognized reply"`, `Body_Preview=<body>`, `Delivery_Status=Received`, `Sent_At=now`.

This is the ONLY path that currently writes to CONTACT_LOG. Migration 1.3 adds CONTACT_LOG writes to A/B/C as well.

---

## Slug switch (Path C)
TRT-001 → routine-checkup · TRT-002 → full-scale-polish · TRT-003 → composite-filling · TRT-004 → root-canal · TRT-005 → porcelain-crown.

## Constraints
- Phone prefix MUST be stripped before any PATIENTS lookup.
- Twilio `To` must be `whatsapp:{{phone}}` with no space.
- Cal.com cancel header `cal-api-version: 2024-08-13` is required.
- S5 webhook is fire-and-forget; do not wait on response.

## Edge cases
- **Patient replies but no `Awaiting Confirmation` row exists** (e.g. replied to 24h reminder) → search returns empty; current scenario silently exits. Add CONTACT_LOG-only fallback during recovery.
- **Cal.com cancel returns 4xx** → Airtable already updated; slot already released. Manual reconciliation needed (recovery item: error handler).
- **Reschedule before fix** → orphan record in `Reschedule Requested`. Detect by querying APPOINTMENTS with that status > 24h old.
- **Patient cancels twice** → second cancel finds nothing in `Awaiting Confirmation`, exits cleanly.

## Expected output (per path)
- Confirm → Status=Confirmed, timestamp set, WhatsApp sent.
- Cancel → Status=Cancelled, slot Available, Cal.com cancelled, S5 fires, Has_Active_Appointment=false.
- Reschedule (post-fix) → original record Cancelled (reason=Reschedule), slot Available, new Cal.com link sent.
- Unrecognized → help message + CONTACT_LOG entry.
