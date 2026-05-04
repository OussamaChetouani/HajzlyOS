---
name: s6-waitlist-expiry
description: Expires unanswered waitlist offers and either offers the next candidate (Route 1) or alerts the receptionist (Route 2). Use when building, modifying, or testing Make.com Scenario 6.
---

# S6 — Waitlist Expiry & Reassignment

## When to use
- Building or editing S6.
- Diagnosing offers that expired without a follow-up message.

## Trigger
Scheduler, every 20 minutes (raised from 10 min for ops efficiency, LOG-011).

## Steps
1. **Airtable Search WAITLIST_ENTRIES** — formula:
   ```
   AND(
     {Waitlist_Status}="Offered",
     IS_BEFORE({Offer_Expires_At}, NOW())
   )
   ```
   limit 10.
2. **Router** — 2 routes.

### Route 1 — expired offer found, next candidate exists
1. Airtable Update WAITLIST_ENTRIES — current row `Waitlist_Status=Expired`.
2. Airtable Search WAITLIST_ENTRIES — same Treatment_ID, `Status=Waiting`, `Offer_Count<3`, sort Priority_Score DESC, limit 1.
3. Airtable Search PATIENTS — by next candidate's Patient_ID.
4. Airtable Update WAITLIST_ENTRIES — next row `Status=Offered`, `Last_Offered_At=now`, `Offer_Expires_At=addMinutes(now,60)`, `Offer_Count+1`.
5. Twilio Send WhatsApp — offer to next candidate.
6. Airtable Create CONTACT_LOG.

### Route 2 — fallback (no next candidate, or all exhausted)
1. Airtable Update WAITLIST_ENTRIES — current row `Waitlist_Status=Expired`.
2. Airtable Create CONTACT_LOG — exhausted entry.
3. Twilio Send WhatsApp — alert receptionist.
   No Supabase Upsert here — the slot was already released by S4 Path B (LOG-011).

## Constraints
- Route 2 must NOT touch Supabase (incorrect Slot_ID logic was removed; do not re-add).
- 20-min cadence is the cost/latency balance; do not return to 10 min on the current Make plan.
- Max 10 expired rows per run keeps the scenario inside Airtable rate limits.

## Edge cases
- **No expired offers** → search empty, scenario exits via router default.
- **Next candidate also has `Offer_Count≥3`** → search returns empty; falls into Route 2 logic on the next run (this run still marks current Expired).
- **Clock skew** → expiry compares against `NOW()` in Airtable; ensure Make.com and Airtable agree on UTC.

## Expected output
- Each expired offer is marked `Expired`.
- Either next candidate is now `Offered`, or receptionist gets a WhatsApp alert.
- CONTACT_LOG written on every branch.
