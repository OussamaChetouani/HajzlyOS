---
name: whatsapp-bot-flow
description: Twilio Studio flow that gates inbound WhatsApp, suppresses already-booked patients, forwards 1/2/3 replies to S4, and walks new patients through name → treatment → Cal.com link. Use when building, modifying, or testing the Studio flow `Dental Clinic WhatsApp Bot`.
---

# Twilio Studio — Dental Clinic WhatsApp Bot

## When to use
- Editing the Studio flow.
- Adding a new treatment to the routing menu.
- Diagnosing why an active patient still received the booking flow, or vice-versa.

## Flow identity
- Name: `Dental Clinic WhatsApp Bot`
- Flow SID: `FW85557b437468cf1cb56dd323dcdfd259`
- Sender: `whatsapp:+212767970226`

## Widget sequence (real, deployed order)
1. **Trigger** — entry for every inbound WhatsApp.
2. **Check_Active_Appointment** (Make HTTP Request)
   - URL: `https://appointment-system-1963.twil.io/check-active-appointment`
   - Method: POST
   - Param: `WaId = {{trigger.message.WaId}}`
   - Authenticate with Twilio: NO.
3. **Has_Active_Booking** (Split Based On)
   - Variable: `widgets.Check_Active_Appointment.parsed.has_active_appointment`
   - `true` → Already_Booked_Message
   - No match → Is_Confirmation_Reply
4. **Already_Booked_Message** — static suppression message instructing reply 1/2/3 if they want to act on the existing appointment.
5. **Is_Confirmation_Reply** (Split Based On)
   - Variable: `trigger.message.Body`
   - Regex: `^(1|2|3|yes|no|cancel|confirm|reschedule|sure|ok|okay|yeah|yep|nope|change|move)$` → Forward_to_Scenario_4
   - No match → Welcome_Message
6. **Forward_to_Scenario_4** (Make HTTP Request)
   - URL: S4 Make.com webhook URL
   - Method: POST
   - Body JSON: `{Body, From, To}` from trigger.message
   - Authenticate with Twilio: NO.
7. **Welcome_Message** (Send & Wait, timeout 3600s) — asks for full name.
8. **Treatment_Selection** (Send & Wait, timeout 3600s) — menu 1–5.
9. **Route_Treatment** (Split Based On)
   - Variable: `widgets.Treatment_Selection.inbound.Body`
   - Equal "1"→Link_Checkup · "2"→Link_Scale_Polish · "3"→Link_Filling · "4"→Link_Root_Canal · "5"→Link_Crown
   - No match → Link_Invalid_Treatment
10–14. **Link_*** (Send Message) — each sends `https://cal.com/hajzly/{slug}?patientId={{trigger.message.WaId}}` followed by a confirmation note. Use ACTUAL Enter line breaks; `\n` ships as literal text.
15. **Link_Invalid_Treatment** — "Reply with a number between 1 and 5."
16. **Delivery_Failed** — generic delivery-failure fallback.

## Constraints
- Studio does NOT support `{{#if}}` Liquid in message bodies or `{% case %}` in Set Variables. Conditional routing MUST go through Split widgets (`Has_Active_Booking`, `Is_Confirmation_Reply`, `Route_Treatment`).
- Studio cannot authenticate to Airtable. The active-appointment check MUST go through the Twilio Function (`reference/twilio-config.md`).
- Disconnect "No Reply" paths on Welcome and Treatment_Selection — execution ends and the patient simply restarts naturally.
- WaId is always digits only (e.g. `212706298013`); prefix with `+` before any Airtable lookup.

## Slug → Cal.com URL
TRT-001 routine-checkup · TRT-002 full-scale-polish · TRT-003 composite-filling · TRT-004 root-canal · TRT-005 porcelain-crown.

## Edge cases
- **Patient sends "1" but has no `Awaiting Confirmation` row** → routed into S4 anyway; S4 confirm path returns nothing and exits silently. Add CONTACT_LOG fallback in S4 during recovery.
- **Twilio Function returns error** → defaults to `has_active_appointment=false, patient_exists=false`. Patient enters new-booking flow even if they already have one. Acceptable degradation.
- **Patient enters menu, then types something other than 1–5** → Link_Invalid_Treatment fires; flow ends; patient must restart.
- **Patient types "yes" but never had a confirmation request** → still forwarded to S4 (regex matches). S4 exits silently.

## Expected output
- Active patient → single suppression message; nothing else.
- Confirmation-style reply → forwarded to S4 webhook.
- New patient → Cal.com link delivered for the chosen treatment, with their WaId pre-filled as `patientId`.
