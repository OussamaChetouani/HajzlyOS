---
name: session-start
description: Mandatory rehydration and gate-check ritual at the beginning of every session, before any agent acts. Use first, every time.
---

# Session Start

## When to use
First action of every session, regardless of which agent is operating.

## Steps
1. **Read** in this order: `current_state.md` → `memory.md` → `migration_plan.md` (skim "Current State Summary" + active stage).
2. **Declare state**:
   ```
   SYSTEM STATE AS OF <date>:
   - Make.com: <EXECUTABLE | NON-EXECUTABLE>
   - Recovery items remaining: <count>
   - Last confirmed stable component: <name>
   - Next recovery priority: <item from memory.md §2 Immediate>
   ```
3. **Scope the task**:
   ```
   TASK: <description>
   AGENT: <CTO/AUDITOR | DevOps/Architect | Execution Engine>
   SKILLS NEEDED: <list>
   DEPENDENCIES: <prerequisites>
   ```
4. **Run gates** (below). If any gate fails → STOP, report, do not proceed.

## Gates (run in order)
**G1 — Memory check.** Is the action described or approved in `memory.md`? No → stop, request memory update first.
**G2 — Architecture check.** Does the action violate any locked decision in `reference/data-ownership.md`? Yes → stop, requires CTO/AUDITOR + DevOps/Architect approval.
**G3 — State check.** Is the target component classified Stable or Risky in `current_state.md`? Broken → stop, requires explicit recovery entry.
**G4 — Execution check.** Does the task require Make.com? If yes AND Make.com is NON-EXECUTABLE → stop, log as PENDING in `execution_log.md`.

## Constraints
- All four gates must pass before any system change.
- "Memory update first" is non-negotiable — never edit downstream files before `memory.md` reflects the intent.

## Edge cases
- **Files contradict each other** → escalate to CTO/AUDITOR; do not pick a side.
- **Make.com state unknown** → assume NON-EXECUTABLE until verified live in the Make UI.

## Expected output
A short rehydration report (state declaration + task scope + gate results), followed by either an action plan or a stop notice with the failing gate.
