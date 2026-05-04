# State Machines

## APPOINTMENTS.Status
```
New ──► Pending ──► Awaiting Confirmation ──► Confirmed ──► Completed
                                          ──► Cancelled  (triggers waitlist)
                                          ──► No-show    (triggers re-engagement)
                            ──► Reschedule Requested  (sends new link; pending fix: also Cancelled)
New ──► Error  (Cal.com failure)
```

## WAITLIST_ENTRIES.Waitlist_Status
```
Waiting ──► Offered ──► Accepted
                    ──► Expired  (next candidate or exhausted)
                    ──► Removed
```

## TREATMENT_PLANS.Plan_Status  (schema only — no automation today)
```
Pending ──► Active ──► Completed
                  ──► Paused
                  ──► Abandoned
                  ──► Cancelled
```

## Transition triggers
| Transition | Triggered by |
|---|---|
| New → Pending | S1 (Cal.com booking succeeds) |
| Pending → Awaiting Confirmation | S3 |
| Awaiting Confirmation → Confirmed | S4 Path A |
| Awaiting Confirmation → Cancelled | S4 Path B (also Cal.com BOOKING_CANCELLED via S11) |
| Awaiting Confirmation → Reschedule Requested | S4 Path C |
| Confirmed → No-show | S7 |
| Pending/Confirmed → Completed | manual / future automation |
