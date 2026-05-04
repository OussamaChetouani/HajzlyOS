# Cal.com Configuration

Username: `hajzly`
API: v2 (`2024-08-13`) · Base: `https://api.cal.com/v2` · Auth: Bearer token via Make keychain `Cal.com API Key`.
Webhook target: Make.com S11 custom webhook URL.
Webhooks registered: BOOKING_CREATED, BOOKING_CANCELLED, BOOKING_RESCHEDULED.

## Event Types  (5, immutable per locked decision)
| Treatment | Event Type ID | Slug | Duration |
|---|---|---|---|
| Routine Checkup | 5271359 | routine-checkup | 30min |
| Full Scale & Polish | 5271378 | full-scale-polish | 60min |
| Composite Filling | 5271502 | composite-filling | 45min |
| Root Canal | 5271517 | root-canal | 90min |
| Porcelain Crown | 5271525 | porcelain-crown | 75min |

All five share identical config: `Airtable Patient ID` custom question with identifier `patientId`, `disable-if-prefilled=ON`, optional. Phone Number required. Minimum booking notice: 1 minute.

## Endpoints used
| Endpoint | Method | Caller |
|---|---|---|
| /v2/bookings | POST | S1 |
| /v2/bookings/{uid}/cancel | POST | S4 cancel path |
| /v2/slots | GET | (not yet used) |

## Cancel call shape
Header `cal-api-version: 2024-08-13`. Body: `{ "cancellationReason": "<reason>" }`.

## Booking link format (Twilio Studio)
`https://cal.com/hajzly/{slug}?patientId={WaId}`

## Known issue — webhook payload
Cal.com does NOT echo `metadata.airtableAppointmentId` back. S11 deduplication keys on `Appointment_DateTime + Patient_ID`. The current S11 treatment switch uses `1.payload.eventTitle` (display title); slug-style matching via `1.payload.type` is the verified target — confirmation pending (LOG-PENDING-003).
