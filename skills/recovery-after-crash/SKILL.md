---
name: recovery-after-crash
description: Resumes a session after a crash, interruption, or Make.com pause without losing progress. Use the moment a session is reopened on an unfinished task.
---

# Recovery After Crash

## When to use
- Session reopened after disconnect.
- Make.com credits restored after a pause.
- Multiple agents handed off mid-task.

## Steps
1. **Find the last `COMPLETED` entry in `execution_log.md`.** That is the floor.
2. **Read `current_state.md`** — list every ❌ Broken and ⚠️ Risky component touched after that floor.
3. **Open `memory.md` §2 (Pending — Immediate)** — this is the recovery priority order. Do not reorder.
4. **Run `skills/session-start` gates G1–G4** before resuming any item.
5. **Hand off to Execution Engine** with one specific recovery item. One step, then wait.

## Constraints
- Never start a new feature mid-recovery.
- Never skip an item in the Immediate list.
- Make.com NON-EXECUTABLE → log every blocked item as `[LOG-PENDING-NNN]` and stop.

## Edge cases
- **`execution_log.md` last entry is FAILED or PARTIAL** — treat the prior COMPLETED entry as the resume floor; the failed work needs re-planning, not retry.
- **Session crashed mid-step** — re-issue the same atomic step verbatim; do not assume the partial action took effect.
- **Memory contradicts current_state** — escalate to CTO/AUDITOR before resuming.

## Expected output
A one-line resume notice naming the exact recovery item, the agent claiming it, and the next atomic step.
