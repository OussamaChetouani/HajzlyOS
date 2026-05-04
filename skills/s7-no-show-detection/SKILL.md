---
name: s7-no-show-detection
description: Marks confirmed appointments as No-show 45 min past start when patient never checked in, increments their counter, releases the slot, and sends a re-engagement message. Use when building, modifying, or testing Make.com Scenario 7.
---

# S7 — No-show Detection

## When to use
- Building or editing S7.
- Diagnosing why a missed appointment never moved off `Confirmed`.

## Trigger
Scheduler, every 30 minutes.

## Grace period
45 minutes past `Appointment_DateTime`.

## Steps
1. **Airtable Search APPOINTMENTS** — formula:
   ```
   AND(
     {Status}="Confirmed",
     {Checked_In}=0,
     IS_BEFORE({Appointment_DateTime}, DATEADD(NOW(),-45,'minutes'))
   )
   ```
   limit 10.
2. **If-else** — `Appointment_ID exists`.
3. Airtable Update APPOINTMENTS — `Status=No-show`, `Updated_At=now`.
4. Airtable Search PATIENTS — by Patient_ID.
5. Airtable Update PATIENTS — `No_show_Count = add(No_show_Count, 1)`, `Last_Seen_At = now`.
6. Airtable Create STATUS_LOG — `From_Status=Confirmed`, `To_Status=No-show`, `Triggered_By="Scenario 7"`, `Transitioned_At=now`.
7. Twilio Send WhatsApp — re-engagement message.
8. Supabase Upsert SLOTS — `Status=Available`, `Cal_Event_ID=<empty>`, `Updated_At=now`.
9. Airtable Update PATIENTS — `Has_Active_Appointment = false`.

## Constraints
- Search uses `Appointment_DateTime`, NOT `Booked_At` (legacy bug, fixed LOG-012).
- 45-min grace is intentional — covers late check-ins without false positives.
- `No_show_Count` increment is non-atomic; concurrent S7 runs are unlikely at single-clinic volume but acknowledged risk (`reference/known-issues.md`).

## Edge cases
- **Patient walked in but receptionist forgot to flip Checked_In** → false no-show. Receptionist must reverse manually. UI hint: surface `Checked_In` clearly on Front Desk Dashboard.
- **Patient cancelled but Cal.com webhook was lost** → row stayed Confirmed; S7 flips to No-show — wrong reason but correct end state.
- **Twilio re-engagement fails** → patient gets no message; status still updates.

## Expected output
- APPOINTMENTS: `Status=No-show`.
- PATIENTS: `No_show_Count` incremented, `Has_Active_Appointment=false`.
- STATUS_LOG: one new transition row.
- Supabase SLOTS: `Status=Available`.
- One outbound re-engagement WhatsApp.
