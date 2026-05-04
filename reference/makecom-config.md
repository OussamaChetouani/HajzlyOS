# Make.com Configuration

Zone: `eu1.make.com`
Required plan: Teams (100,000 ops/month). Estimated single-clinic load ≈ 50,000 ops/month.
Current status: ❌ PAUSED — credits exhausted (single largest blocker).

## Active scenarios
| ID | Name | Trigger | Schedule |
|---|---|---|---|
| S1 | New Appointment Creation | Watch Records (APPOINTMENTS Status=New) | poll every 15min |
| S2 | 24h Reminder Sender | Scheduler | every 60min |
| S3 | 2h Confirmation Request | Scheduler | every 15min |
| S4 | Response Processing | Webhook (Twilio inbound) | real-time |
| S5 | Waitlist Activation | Webhook (from S4 cancel) | real-time |
| S6 | Waitlist Expiry & Reassignment | Scheduler | every 20min |
| S7 | No-show Detection | Scheduler | every 30min |
| S11 | Cal.com Webhook Sync | Webhook (Cal.com) | real-time |

Each scenario has a dedicated skill in `skills/s*-*` with the real module sequence and edge cases.

## Connections
| Name | Service |
|---|---|
| Airtable OAuth DC V2 | Airtable |
| Supabase Dental MVP | Supabase |
| Cal.com API Key | Cal.com (keychain) |
| My Twilio connection | Twilio |

## Plan / cost guardrails
- Free: 1,000 ops/month, 15-min minimum poll. Insufficient.
- Core: 10,000 ops/month. Insufficient.
- **Teams: 100,000 ops/month — required.**
- No native retries: scenarios stop silently on API failure.
- No error handler modules configured today (recovery item).
- Airtable rate limit (5 req/sec) shared across all running scenarios.

## S11 module ID map
Authoritative reference for the most complex scenario. See `skills/s11-calcom-webhook-sync` for usage; the table below is the lookup.

| Module | Purpose | Notes |
|---|---|---|
| 1 | Webhook | — |
| 2 | Router | — |
| 3 | Search PATIENTS by email | Route 1 |
| 4 | Search APPOINTMENTS by Cal_Booking_ID | Route 2 |
| 6 | If-else (deduplication gate) | condition: `Appointment_ID exists` |
| 7 | Create PATIENTS | Else path |
| 15 | Update APPOINTMENTS (cancel) | Route 2 |
| 22 | Create APPOINTMENTS (If path) | EMPTIED |
| 23 | Upsert SLOTS (If path) | EMPTIED |
| 32 | Send WhatsApp (If path) | EMPTIED |
| 37 | Search APPOINTMENTS by `Appointment_DateTime + Patient_ID` | dedup |
| 38 | Update PATIENTS Has_Active_Appointment (If path) | Record ID = `3.id` |
| 39 | Create APPOINTMENTS (Else path) | `Patient_ID = 7.Patient_ID` |
| 40 | Upsert SLOTS (Else path) | — |
| 41 | Send WhatsApp (Else path) | `whatsapp:{{7.Phone}}` no space |
| 42 | Update PATIENTS Has_Active_Appointment (Else path) | Record ID = `7.id` |
