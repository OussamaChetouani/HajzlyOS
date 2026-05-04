---
name: memory-update
description: Captures a system change in memory.md and propagates it to dependent files (current_state.md, integrations docs, agent issue lists, execution_log.md). Use after every completed step that changes system state.
---

# Memory Update

## When to use
- A feature moves Pending → Built.
- A Known Issue is resolved or discovered.
- A classification changes.
- An architectural decision is made.
- A Make.com module ID changes.

## Steps
1. **Update `memory.md`** in the correct section (1 Built · 2 Pending · 3 Tweaks · 4 Known Issues · 6 Architecture · 7 Field Registry · 8 Cal.com IDs · 9 Make.com modules). Add an inline `[UPDATED: <date>]` comment above the changed item with `Section`, `Change`, `Reason`.
2. **Propagate** per the table below. Anything not propagated is technically a contradiction.
3. **Append** an `[LOG-NNN]` entry to `execution_log.md` with date, agent, status, action, result, MEMORY UPDATED sections, and CLASSIFICATION CHANGE.

## Propagation table
| When this changes in `memory.md` | Also update |
|---|---|
| §1 Built Features | `current_state.md` |
| §2 Pending (Immediate) | `agents/cto-auditor.md` standing-issues block |
| §4 Known Issues | `reference/known-issues.md`, `agents/cto-auditor.md` |
| §6 Architecture Decisions | `reference/data-ownership.md` |
| §7 Field Registry | `reference/airtable-schema.md` or `reference/supabase-schema.md` |
| §8 Cal.com IDs | `reference/calcom-config.md` |
| §9 Make.com module IDs | `skills/s11-calcom-webhook-sync` (and other affected skills) |

## Constraints
- Update `memory.md` BEFORE any downstream file. Memory is the single source of truth.
- Never delete a `[LOG-NNN]` entry. Mark superseded entries `[SUPERSEDED]`.
- Never edit a skill's "real execution order" section without a corresponding `memory.md` entry justifying the change.

## Edge cases
- **Multiple changes in one session** — each gets its own `[UPDATED: <date>]` annotation; do not collapse them.
- **Conflicting prior entries** — annotate older entries `[SUPERSEDED]` rather than deleting.
- **Decision rolled back** — record both the original and the rollback as separate entries.

## Expected output
- `memory.md` updated with the inline annotation.
- All dependent files reflect the change.
- One new `[LOG-NNN]` entry in `execution_log.md`.
