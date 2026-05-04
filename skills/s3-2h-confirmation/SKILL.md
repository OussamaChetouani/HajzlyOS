---
name: s3-2h-confirmation
description: Sends a WhatsApp confirmation request ~2h before each Pending appointment and flips Status to Awaiting Confirmation. Use when building, modifying, or testing Make.com Scenario 3.
---

# S3 — 2h Confirmation Request

## When to use
- Building or editing S3.
- Diagnosing why a row never reached `Awaiting Confirmation`.

## Trigger
Scheduler, every 15 minutes.

## Steps
1. **Airtable Search APPOINTMENTS** — formula:
   ```
   AND(
     {Status}="Pending",
     {Confirmation_Requested}=0,
     IS_BEFORE({Appointment_DateTime}, DATEADD(NOW(),135,'minutes')),
     IS_AFTER({Appointment_DateTime}, DATEADD(NOW(),105,'minutes'))
   )
   ```
   limit 10.
2. **If-else guard** — `Appointment_ID exists`.
3. **Airtable Search PATIENTS** — by `Patient_ID`, limit 1.
4. **Twilio Send WhatsApp** — `whatsapp:{{patient.Phone}}` (no space). Body: 2h confirmation request, "reply 1 to confirm, 2 to cancel, 3 to reschedule".
5. **Airtable Update APPOINTMENTS** — `Status = Awaiting Confirmation`, `Confirmation_Requested = true`.

## Constraints
- 105–135 min window covers one 15-min scheduler cycle on each side.
- Status flip to `Awaiting Confirmation` is what makes S4 confirm/cancel/reschedule paths able to find the row.
- Limit 10 = rate-limit guard.

## Edge cases
- **Patient already cancelled** → row is no longer `Pending`, drops out of search.
- **Patient never replies** → S7 will catch the no-show 45 min after `Appointment_DateTime`.
- **Twilio delivery failure** → status still flips; patient gets no message. Recovery item: error handler.

## Expected output
- One outbound WhatsApp per matched appointment.
- `Status=Awaiting Confirmation`, `Confirmation_Requested=true`.
- S4 is now armed to interpret the patient's next reply.
