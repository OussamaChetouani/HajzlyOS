# Data Ownership & Locked Architectural Decisions

These decisions are immutable without joint CTO/AUDITOR + DevOps/Architect approval.

## Data ownership
| Domain | Authoritative owner | Derived copies |
|---|---|---|
| Slot availability + booking lock | Cal.com | Supabase SLOTS (cache) |
| Patient identity + history | Airtable PATIENTS | Cal.com attendee (input only) |
| Appointment lifecycle state | Airtable APPOINTMENTS | Cal.com booking status (trigger) |
| Treatment catalog | Airtable TREATMENTS | none |
| Messaging history | Airtable CONTACT_LOG | Twilio (transient) |
| Waitlist demand | Airtable WAITLIST_ENTRIES | none |

## Locked decisions
- **Cal.com = scheduling lock.** Only system that can atomically prevent double-booking. Verified by race-condition test (LOG-003).
- **Supabase SLOTS = cache only.** Eventual consistency with Cal.com. Never override Cal.com state with SLOTS data.
- **Airtable = ops DB + UI.** Not a transactional engine. All Airtable writes flow through Make.com.
- **Make.com = orchestration only.** No business state lives in Make.com.
- **Twilio Function = Studio→Airtable middleware.** Studio cannot authenticate to Airtable directly.
- **S5 = webhook-triggered**, not polled. Eliminates the 15-min waitlist activation blind spot.
- **5 separate Cal.com event types preserved.** Duration accuracy is non-negotiable. The patient-facing intake flow funnels them into one of the five.

## Integration map
```
Airtable ────────── Make.com (read/write, OAuth)
Supabase ────────── Make.com (read/write, API key)
Cal.com  ────────── Make.com (HTTP API + inbound webhooks)
Twilio   ────────── Make.com (outbound WhatsApp)
Twilio Studio ──── Twilio Function (HTTP)
Twilio Function ── Airtable (REST, PAT)
Twilio Studio ──── Make.com S4 (HTTP POST)
Cal.com  ────────── Make.com S11 (BOOKING_CREATED, BOOKING_CANCELLED, BOOKING_RESCHEDULED)
```
