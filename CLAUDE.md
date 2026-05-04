# Dental Clinic Appointment System

WhatsApp-driven booking, reminders, confirmations, waitlist, and no-show automation for a single Morocco clinic.
Stack: Airtable (DB+UI), Supabase (slot cache), Cal.com (booking lock), Twilio WhatsApp/Studio/Functions, Make.com (orchestration).

## Hard rules

- Cal.com is the only authoritative scheduling lock. Never confirm a slot without it.
- Supabase SLOTS is a cache. Never override Cal.com with Supabase data.
- Make.com is orchestration only. No business state lives there.
- Every Twilio `To` field uses `whatsapp:{{phone}}` with NO space after the colon.
- Strip `whatsapp:` prefix from Twilio `From` before any Airtable patient lookup.
- Treat `DONE` as "human reported done", not "verified working". Verify before reclassifying.
- Never modify a component classified ❌ Broken without CTO/AUDITOR approval.
- Never run a Make-dependent task while Make.com is NON-EXECUTABLE — log as PENDING.

## Conventions

- Execution Engine emits one atomic step at a time, then waits for `DONE | ERROR | CONFUSED | OPTIMIZE`.
- All date fields are UTC.
- Treatment IDs: TRT-001 Routine Checkup, TRT-002 Scale & Polish, TRT-003 Composite Filling, TRT-004 Root Canal, TRT-005 Porcelain Crown.
- Status classifications live in `current_state.md` (legacy) → mirrored in `reference/known-issues.md`.

## File map

- `skills/` — every executable workflow. Load only the one you need.
- `agents/` — role definitions (CTO/AUDITOR, DevOps/Architect, Execution Engine).
- `reference/` — passive lookups (schemas, IDs, integration config, state machines, known issues).
- Source-of-truth files preserved alongside this project: `memory.md`, `current_state.md`, `execution_log.md`, `migration_plan.md`.

## Skill index

Scenarios → `skills/s1-booking-creation`, `s2-24h-reminder`, `s3-2h-confirmation`, `s4-response-processing`, `s5-waitlist-activation`, `s6-waitlist-expiry`, `s7-no-show-detection`, `s11-calcom-webhook-sync`.
Operations → `skills/whatsapp-bot-flow`, `session-start`, `scenario-testing`, `recovery-after-crash`, `go-live-checklist`, `memory-update`.

## When to load what

- Starting a session → `skills/session-start`.
- Touching a Make.com scenario → its `s*-*` skill + `reference/makecom-config.md`.
- Schema or integration change → `agents/devops-architect.md` + `reference/*`.
- Audit / classification dispute → `agents/cto-auditor.md`.
- Live build/fix → `agents/execution-engine.md` + relevant skill.
