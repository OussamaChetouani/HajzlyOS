# Twilio Configuration

## WhatsApp sender
- Number: `+212767970226` (approved Morocco business sender)
- Geo permissions: Morocco enabled
- Format: `whatsapp:{{phone}}` — **NO space after the colon**. A space causes silent delivery failure.

## Phone-number handling
- Inbound `From` arrives as `whatsapp:+212XXXXXXXXX`. Strip prefix before any Airtable lookup: `replace(From; "whatsapp:"; "")`.
- Studio provides `WaId` as digits only (e.g. `212706298013`). Prefix with `+` for Airtable: `'+' + event.WaId`.

## Twilio Studio
- Flow name: `Dental Clinic WhatsApp Bot`
- Flow SID: `FW85557b437468cf1cb56dd323dcdfd259`
- Trigger: incoming WhatsApp message to the sender above.
- Limitations:
  - No `{{#if}}` Liquid in message bodies.
  - No `{% case %}` in Set Variables.
  - `\n` in message bodies ships as literal text — use real Enter line breaks.
  - Cannot authenticate to Airtable directly (use Twilio Function middleware).

### External calls
| Widget | Target | Method |
|---|---|---|
| Check_Active_Appointment | Twilio Function `/check-active-appointment` | POST, body `WaId` |
| Forward_to_Scenario_4 | Make.com S4 webhook URL | POST, body `{Body, From, To}` |

Full widget sequence: see `skills/whatsapp-bot-flow`.

## Twilio Functions
- Service: `dental-clinic-functions`
- URL: `https://appointment-system-1963.twil.io`
- Endpoint: `/check-active-appointment` (POST, accepts `WaId`)
- Returns: `{ has_active_appointment: bool, patient_exists: bool }`. On error returns both `false`.
- Env vars: `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID` (= `appPu5Fa8awKIu1IY`).

### Function logic (deployed)
```javascript
exports.handler = function(context, event, callback) {
  const phone = '+' + event.WaId;
  const formula = encodeURIComponent(`{Phone}="${phone}"`);
  const url = `https://api.airtable.com/v0/${context.AIRTABLE_BASE_ID}/PATIENTS?filterByFormula=${formula}&maxRecords=1`;
  fetch(url, {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${context.AIRTABLE_TOKEN}`, 'Content-Type': 'application/json' }
  })
  .then(res => res.json())
  .then(data => {
    const records = data.records || [];
    if (records.length === 0) return callback(null, { has_active_appointment: false, patient_exists: false });
    const fields = records[0].fields;
    const hasActive = fields.Has_Active_Appointment === true;
    return callback(null, { has_active_appointment: hasActive, patient_exists: true });
  })
  .catch(err => callback(null, { has_active_appointment: false, patient_exists: false }));
};
```
