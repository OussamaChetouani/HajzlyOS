---
name: s2-24h-reminder
description: Sends a WhatsApp reminder ~24h before each Pending appointment and marks it sent. Use when building, modifying, or testing Make.com Scenario 2.
---

# S2 — 24h Reminder Sender

## When to use
- Building or editing S2.
- Diagnosing missed reminders or duplicate sends.

## Trigger
Scheduler, every 60 minutes.

## Steps
1. **Airtable Search APPOINTMENTS** — formula:
   ```
   AND(
     {Status}="Pending",
     {Reminder_24h_Sent}=0,
     IS_BEFORE({Appointment_DateTime}, DATEADD(NOW(),25,'hours')),
     IS_AFTER({Appointment_DateTime}, DATEADD(NOW(),23,'hours'))
   )
   ```
   limit 10.
2. **If-else guard** — `Appointment_ID exists`. Empty result short-circuits the run.
3. **Airtable Search PATIENTS** — `{Patient_ID}="{{appointment.Patient_ID}}"`, limit 1.
4. **Twilio Send WhatsApp** — `To = whatsapp:{{patient.Phone}}` (NO space after colon). Body: 24h reminder with "reply 1/2/3" instruction.
5. **Airtable Update APPOINTMENTS** — `Reminder_24h_Sent = true`.

## Constraints
- 23–25h window is intentional — covers a full 60-min scheduler cycle without gaps.
- All time math uses UTC; Airtable date fields are configured UTC.
- Limit 10 protects Airtable's 5 req/sec base limit when combined with other scenarios.

## Edge cases
- **Twilio trial restriction** — sends fail silently for non-allowlisted numbers (LOG-007). Confirm a paid sender before go-live.
- **Patient cancelled inside the window** → Status moves off `Pending` before this fires; the row drops out of the search naturally.
- **Clock drift / timezone misconfig** → reminder fires at wrong local time. All date fields must remain UTC.

## Expected output
- One outbound WhatsApp per matched appointment.
- `Reminder_24h_Sent=true` on the row.
- No CONTACT_LOG write today (recovery item — see `reference/known-issues.md`).
