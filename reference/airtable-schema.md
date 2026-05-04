# Airtable Schema

Base: `Dental Clinic MVP` · ID: `appPu5Fa8awKIu1IY`
Connection: OAuth (Make.com `Airtable OAuth DC V2`); Twilio Function uses Personal Access Token `Twilio Studio Integration` (scope: `data.records:read`).
Rate limit: 5 req/sec per base.
All datetime fields UTC. All single-select options pre-defined.

## Table IDs (for Make.com column-ID mode)
| Table | ID |
|---|---|
| PATIENTS | tbliHSruuqEtalIni |
| APPOINTMENTS | tblnABJDAkqF6SfsJ |
| TREATMENTS | (look up) |
| WAITLIST_ENTRIES | (look up) |
| STATUS_LOG | (look up) |
| CONTACT_LOG | (look up) |
| TREATMENT_PLANS | (look up) |

## PATIENTS
PK `Patient_ID`. Fields: Full_Name, Phone, Email, Preferred_Channel (WhatsApp · SMS), Patient_Tier (VIP · Reliable · Standard · At-risk), Total_Appointments, No_show_Count, Late_Cancel_Count, On_time_Cancel_Count, Raw_Reliability_Score, Created_At, Last_Seen_At, Notes, Has_Active_Appointment.
Automation: `Created_At = now()` on new record.

## TREATMENTS  (5 records, populated)
PK `Treatment_ID`. Fields: Name, Category (Preventive · Hygiene · Restorative · Endodontic · Prosthodontic), Duration_Minutes, Base_Price, Revenue_Weight, Clinical_Urgency, Active, Sessions_Required, Inter_Session_Interval_Days.

| ID | Name | Sessions | Interval (days) |
|---|---|---|---|
| TRT-001 | Routine Checkup | 1 | 0 |
| TRT-002 | Full Scale & Polish | 1 | 0 |
| TRT-003 | Composite Filling | 1 | 0 |
| TRT-004 | Root Canal | 3 | 7 |
| TRT-005 | Porcelain Crown | 2 | 14 |

## APPOINTMENTS
PK `Appointment_ID`. Fields: Patient_ID, Treatment_ID, Slot_ID, Estimated_Revenue, Actual_Revenue, Status (New · Pending · Awaiting Confirmation · Confirmed · Cancelled · No-show · Reschedule Requested · Completed · Error), Source (Phone · WhatsApp · SMS), Cal_Booking_ID, Recovery_Source (Waitlist · Direct · Rebook), Booked_At, Confirmation_Timestamp, Cancellation_Reason (Patient · Clinic · No-show · Reschedule), Checked_In, Checked_In_At, Created_At, Updated_At, Reminder_24h_Sent, Confirmation_Requested, Appointment_DateTime, Treatment_Plan_ID, Session_Number.
Automation: `Created_At = now()` on new record.

## WAITLIST_ENTRIES
PK `Waitlist_ID`. Fields: Patient_ID, Treatment_ID, Preferred_From, Preferred_To, Flexible_On_Time, Priority_Score, Waitlist_Status (Waiting · Offered · Accepted · Expired · Removed), Offer_Count, Added_At, Last_Offered_At, Offer_Expires_At, Notes.
Automation: `Added_At = now()` on new record.

## STATUS_LOG
PK `Log_ID`. Fields: Appointment_ID, From_Status, To_Status, Triggered_By, Transitioned_At, Notes.

## CONTACT_LOG  ⚠️ currently only S4 unrecognized + S5/S6 write here
PK `Contact_ID`. Fields: Patient_ID, Appointment_ID, Channel (WhatsApp · SMS · Phone), Direction (Inbound · Outbound), Message_Type, Body_Preview, Delivery_Status (Delivered · Failed · Pending · Received), Sent_At.

## TREATMENT_PLANS  (schema only, no automation)
PK `Plan_ID`. Fields: Patient_ID, Treatment_ID, Total_Sessions, Sessions_Completed, Sessions_Remaining, Session_Interval_Days, Plan_Status (Pending · Active · Paused · Completed · Abandoned · Cancelled), Assigned_Practitioner, Plan_Start_Date, Expected_End_Date, Created_At, Updated_At, Notes.

## Interfaces
- **Front Desk Dashboard** — appointment calendar, "Manage Available Slots in Cal.com" button, today's grid.
- **Waitlist Management** — Active queue, Expiring offers, History.
- **Appointment Control** — counts (Confirmed/Cancelled/Revenue today), All Appointments grid, Status Log grid.
- **Patient Profile** — Directory, At-Risk, Communication History, VIP.
- **Metrics Dashboard** — monthly counts, revenue recovered via waitlist, 5 charts.

## Forms
- **New Patient Intake** → PATIENTS (Patient_ID, Full_Name, Phone, Email, Preferred_Channel, Notes).
- **Book New Appointment** → APPOINTMENTS (Appointment_ID, Patient_ID, Treatment_ID, Slot_ID, Source, Appointment_DateTime, Estimated_Revenue).
- **Add to Waitlist** → WAITLIST_ENTRIES (Waitlist_ID, Patient_ID, Treatment_ID, Preferred_From, Preferred_To, Flexible_On_Time, Notes).
