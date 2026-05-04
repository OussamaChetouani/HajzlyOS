---
name: s5-waitlist-activation
description: Receives a webhook from S4 cancel, picks the highest-priority waiting candidate for that treatment, and sends them a Cal.com link. Use when building, modifying, or testing Make.com Scenario 5.
---

# S5 — Waitlist Activation Engine

## When to use
- Building or editing S5.
- Diagnosing why a cancellation didn't activate the waitlist.

## Trigger
Custom Make.com webhook (`Waitlist Activation Trigger`). Called directly by S4 Path B step 7 — do NOT change to Watch Records (locked decision; eliminates the 15-min polling blind spot, LOG-010).

## Inbound payload
`{ Treatment_ID, Slot_ID, Appointment_ID }` from S4.

## Steps
1. **Webhook** receive payload.
2. **Airtable Search WAITLIST_ENTRIES** — formula:
   ```
   AND(
     {Treatment_ID}="{{Treatment_ID}}",
     {Waitlist_Status}="Waiting",
     {Offer_Count}<3
   )
   ```
   sort `Priority_Score DESC`, limit 1.
3. **If-else** — `Waitlist_ID exists`. Else path is empty (no candidate; scenario exits).
4. **Airtable Search PATIENTS** — `{Patient_ID}="{{waitlist.Patient_ID}}"`, limit 1.
5. **Airtable Update WAITLIST_ENTRIES** —
   - `Waitlist_Status = Offered`
   - `Last_Offered_At = now`
   - `Offer_Expires_At = addMinutes(now, 60)`
   - `Offer_Count = add(Offer_Count, 1)`
6. **Twilio Send WhatsApp** — `whatsapp:{{patient.Phone}}` (no space). Body includes the Cal.com link with the slug switch (same as S4 Path C).
7. **Airtable Create CONTACT_LOG** — Channel=WhatsApp, Direction=Outbound, Message_Type="Waitlist offer", Delivery_Status=Pending, Sent_At=now.

## Constraints
- `Offer_Count<3` is the per-candidate cap. After 3 offers without acceptance, the candidate is skipped.
- Sort by `Priority_Score DESC` is non-negotiable — defines fairness.
- Webhook trigger is locked architecture (`reference/data-ownership.md`).

## Edge cases
- **No matching waiting candidates** → Else path empty, scenario exits silently. The slot stays Available; receptionist sees it in the dashboard.
- **All candidates have Offer_Count≥3** → same as above.
- **Offered candidate ignores message** → S6 will time them out at `Offer_Expires_At` and pick the next one.
- **Two cancellations in quick succession for same Treatment_ID** → both fire S5; both could pick the same top candidate. Race risk is low at single-clinic volume; acceptable until Phase 2.

## Expected output
- Top candidate's row: `Waitlist_Status=Offered`, `Offer_Count` incremented, `Offer_Expires_At` ≈ now+60min.
- One outbound WhatsApp with a Cal.com booking link.
- CONTACT_LOG entry exists.
