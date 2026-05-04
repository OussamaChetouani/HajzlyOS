---
name: s11-calcom-webhook-sync
description: Receives Cal.com BOOKING_CREATED and BOOKING_CANCELLED webhooks. Creates/updates Airtable + Supabase state for WhatsApp-originated bookings, and deduplicates against S1-originated rows. Use when building, modifying, or testing Make.com Scenario 11.
---

# S11 — Cal.com Webhook Sync

## When to use
- Building or editing S11.
- Diagnosing duplicate APPOINTMENTS, missing WhatsApp confirmations, or orphan slot-locks.

## Trigger
Custom Make.com webhook (`Cal.com Booking Webhook`). Cal.com fires BOOKING_CREATED, BOOKING_CANCELLED, BOOKING_RESCHEDULED on this URL.

## Module ID map (do not renumber — referenced across the system)
| Module | Purpose | Notes |
|---|---|---|
| 1 | Webhook | — |
| 2 | Router | — |
| 3 | Search PATIENTS by email | Route 1 |
| 4 | Search APPOINTMENTS by Cal_Booking_ID | Route 2 |
| 6 | If-else (deduplication) | Condition: `Appointment_ID exists` → If = skip |
| 7 | Create PATIENTS | Else path |
| 15 | Update APPOINTMENTS (cancel) | Route 2 |
| 22 | Create APPOINTMENTS (If path) | EMPTIED — do nothing on dedup hit |
| 23 | Upsert SLOTS (If path) | EMPTIED |
| 32 | Send WhatsApp (If path) | EMPTIED |
| 37 | Search APPOINTMENTS by `Appointment_DateTime + Patient_ID` | Deduplication |
| 38 | Update PATIENTS Has_Active_Appointment (If path) | Record ID = `3.id` |
| 39 | Create APPOINTMENTS (Else path) | `Patient_ID = 7.Patient_ID` (NOT `7.id`) |
| 40 | Upsert SLOTS (Else path) | — |
| 41 | Send WhatsApp (Else path) | `whatsapp:{{7.Phone}}` — no space |
| 42 | Update PATIENTS Has_Active_Appointment (Else path) | Record ID = `7.id` |

## Route 1 — `triggerEvent = BOOKING_CREATED`
1. Module 3: Airtable Search PATIENTS — `{Email}="{{payload.responses.email.value}}"`, limit 1.
2. Module 37: Airtable Search APPOINTMENTS — `AND({Patient_ID}="{{module3.Patient_ID}}", {Appointment_DateTime}="{{payload.startTime}}")`, limit 1.
3. Module 6 If-else — condition `Appointment_ID exists`.
   - **If branch (existing record found)**: do nothing. Modules 22/23/32 are EMPTIED. (S1 already created this row.)
   - **Else branch (new WhatsApp booking)**:
     a. Module 7: Create PATIENTS — `Patient_ID = PAT-{{payload.uid}}`, Phone from `attendeePhoneNumber.value`, `Has_Active_Appointment=true`, plus name/email.
     b. Module 39: Create APPOINTMENTS — `Patient_ID = 7.Patient_ID`, Treatment_ID via switch (see below), `Appointment_DateTime = payload.startTime`, `Cal_Booking_ID = payload.uid`, `Source=WhatsApp`, `Status=Pending`.
     c. Module 40: Supabase Upsert SLOTS — `Slot_ID = SLT-{{payload.uid}}`, `Status=Booked`, `Cal_Event_ID=payload.uid`.
     d. Module 41: Twilio Send WhatsApp — `whatsapp:{{7.Phone}}` (no space) — booking confirmation.
     e. Module 42: Update PATIENTS — `Has_Active_Appointment=true`, Record ID = `7.id`.

   Note: 7.a already sets `Has_Active_Appointment=true` on create; module 42 is a redundant write — known minor issue, harmless.

## Route 2 — `triggerEvent = BOOKING_CANCELLED`
1. Module 4: Airtable Search APPOINTMENTS — `{Cal_Booking_ID}="{{payload.uid}}"`, limit 1.
2. If-else guard — `Appointment_ID exists` (prevents crash on unknown bookings).
3. Module 15: Update APPOINTMENTS — `Status=Cancelled`, `Cancellation_Reason=Patient`, `Updated_At=now`.
4. Supabase Upsert SLOTS — `Status=Available`, `Updated_At=now`.

## Route 3 — Other
Placeholder. No action.

## Treatment switch (modules 22, 23, 39, 40)
Map Cal.com event → Treatment_ID + slug. See `reference/calcom-config.md` for IDs.

⚠️ **Unverified field path.** The switch currently keys on `1.payload.eventTitle`. The captured webhook contained the display title (e.g. "Routine Checkup between Hajzly and Sara Mitchell"), not the slug. Until verified, treatments may silently default to TRT-001. Verification is migration 1.2: book one of each treatment, inspect the BOOKING_CREATED payload, switch to `1.payload.type` (slug field) if `eventTitle` is wrong.

## Constraints
- Cal.com does NOT echo `metadata.airtableAppointmentId` in webhooks. Deduplication MUST use `Appointment_DateTime + Patient_ID`.
- Module 38 record ID = `3.id`, module 42 record ID = `7.id`. Swapping these breaks both paths.
- Module 39 Patient_ID = `7.Patient_ID` (the field), not `7.id` (the Airtable record ID).
- Module 41 `To` must have NO space after `whatsapp:`.
- Route 2 If-else guard is mandatory — Cal.com can fire cancellations for bookings we never wrote.

## Edge cases
- **S1 + S11 race** (receptionist booking) → Module 37 deduplication finds the S1 row, Else branch never runs. Tested LOG-013 / LOG-018. Risk: deduplication is by datetime+patient — extremely unlikely to collide outside this exact race.
- **Cal.com webhook for a slot that doesn't exist yet** (e.g. patient booked, S1 hadn't run) → fully handled by Else branch creating everything from webhook payload.
- **Unknown Cal_Booking_ID on cancel** → Route 2 If-else guard exits cleanly.
- **Email mismatch between Cal.com and PATIENTS** → Module 3 returns empty; Else branch creates a duplicate PATIENT. Future fix: also search by phone.

## Expected output
- BOOKING_CREATED for an existing S1 row → no writes, deduplication held.
- BOOKING_CREATED for a new WhatsApp booking → new PATIENT (or matched), new APPOINTMENT, SLOTS=Booked, WhatsApp confirmation, Has_Active_Appointment=true.
- BOOKING_CANCELLED → APPOINTMENTS=Cancelled, SLOTS=Available.
