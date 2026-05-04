---
name: s1-booking-creation
description: Receptionist creates an APPOINTMENTS row with Status=New; S1 books it in Cal.com, marks the slot Booked, and flips the patient's Has_Active_Appointment. Use when building, modifying, or testing Make.com Scenario 1.
---

# S1 — New Appointment Creation

## When to use
- Modifying or rebuilding S1 in Make.com.
- Testing the receptionist booking flow end-to-end.
- Diagnosing why a Status=New record never advanced to Pending.

## Trigger
Airtable Watch Records on APPOINTMENTS, filter `Status=New`, trigger field `Created Time`, label `Appointment_ID`. Free plan polls every 15 min.

## Steps (real execution order)
1. **Watch APPOINTMENTS** — receive new record with `Status=New`.
2. **Supabase Search Rows (SLOTS)** — filter `Status=Available AND Treatment_ID=<appointment.Treatment_ID>`, limit 1.
3. **If-else gate** — `Slot_ID exists`. Else path is empty.
4. **HTTP POST `https://api.cal.com/v2/bookings`** with body:
   ```json
   {
     "eventTypeId": <switch on Treatment_ID>,
     "attendee": {
       "name": "{{Patient.Full_Name}}",
       "email": "{{Patient.Email}}",
       "timeZone": "Africa/Casablanca",
       "language": "en",
       "phoneNumber": "{{Patient.Phone}}"
     },
     "start": "{{Appointment.Appointment_DateTime}}",
     "metadata": {
       "airtableAppointmentId": "{{Appointment.Appointment_ID}}",
       "patientId": "{{Patient.Patient_ID}}",
       "source": "receptionist"
     }
   }
   ```
   Auth: Bearer via Make keychain `Cal.com API Key`.
5. **Airtable Search PATIENTS** — `{Patient_ID}="{{appointment.Patient_ID}}"`, limit 1. (Needed for phone in step 4 body — sequence in Make is patient-search FIRST, then HTTP. Order kept as built and tested per LOG-006.)
6. **Airtable Update APPOINTMENTS** — `Cal_Booking_ID = <Cal.com uid>`, `Status = Pending`, `Updated_At = now`.
7. **Supabase Upsert SLOTS** — `Status = Booked`, `Cal_Event_ID = <uid>`, `Updated_At = now`.
8. **Airtable Update PATIENTS** — `Has_Active_Appointment = true` (Record ID = patient.id).

## Treatment → eventTypeId switch
TRT-001 → 5271359 · TRT-002 → 5271378 · TRT-003 → 5271502 · TRT-004 → 5271517 · TRT-005 → 5271525 · default → 0.

## Constraints
- `start` must come from `Appointment_DateTime`, never `Booked_At` (legacy field; LOG-006 fix).
- `phoneNumber` must be present in attendee body or Cal.com creation fails silently.
- `metadata.airtableAppointmentId` is sent but Cal.com does NOT echo it in webhooks — S11 deduplication uses `Appointment_DateTime + Patient_ID` instead.
- Module 8 PATIENTS update must use the Airtable record ID, not `Patient_ID`.

## Edge cases
- **No available slot** → Else path empty; record stays `Status=New`. Receptionist must intervene. Consider routing to ERROR or Waitlist (Phase 2).
- **Cal.com 4xx/5xx** → no error handler today; record stays `Status=New`, slot still `Available`. Tracked under recovery item "Error handler scenario".
- **S11 fires for the same booking** → S11 deduplication finds the row created here and does nothing (LOG-013, LOG-018).
- **Airtable rate limit** at peak → batch is unlikely (S1 is per-record), but other scenarios on the same base can throttle this one.

## Expected output
- APPOINTMENTS: `Cal_Booking_ID` populated, `Status=Pending`.
- Supabase SLOTS: `Status=Booked`, `Cal_Event_ID` populated.
- PATIENTS: `Has_Active_Appointment=true`.
- A Cal.com BOOKING_CREATED webhook fires; S11 sees it and exits via the "existing record" path.
