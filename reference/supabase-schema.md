# Supabase Schema

Project: `dental-clinic-mvp` · ID: `ancsftefgrymhdwwxnuz` · URL: `https://ancsftefgrymhdwwxnuz.supabase.co`
Connection: Project ID + service_role secret. Make.com connection name: `Supabase Dental MVP`.
Row Level Security: OFF.

## SLOTS  (single table, used as availability cache)
PK `Slot_ID` (text).

| Column | Type | Notes |
|---|---|---|
| Slot_ID | text PK | |
| Start_DateTime | timestamptz | |
| End_DateTime | timestamptz | |
| Duration_Minutes | int4 | |
| Treatment_ID | text | |
| Practitioner_ID | text | reserved for multi-dentist (no PRACTITIONERS table yet) |
| Status | text | default `Available`. In use: `Available`, `Booked`. `Hold` reserved. |
| Cal_Event_ID | text | mirrors Cal.com booking uid |
| Hold_Expires_At | timestamptz | unused |
| Revenue_Potential | numeric | |
| Created_At | timestamptz | default `now()` |
| Updated_At | timestamptz | default `now()` |

## Used by
- `skills/s1-booking-creation` — Search + Upsert (Booked).
- `skills/s4-response-processing` Path B/C — Upsert (Available).
- `skills/s7-no-show-detection` — Upsert (Available).
- `skills/s11-calcom-webhook-sync` — Upsert (Booked / Available).

## Cache contract
Cal.com is the authoritative lock. SLOTS is best-effort eventual consistency. Never override Cal.com state with SLOTS data. Drift > 2h on a `Booked` row is the alert threshold (pending optimization).
