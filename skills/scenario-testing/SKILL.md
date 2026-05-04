---
name: scenario-testing
description: Runs a single Make.com scenario via "Run once", verifies every documented output, and records PASS/FAIL with a classification update. Use after any change to S1–S11 or before any reclassification from Risky to Stable.
---

# Scenario Testing

## When to use
- After Execution Engine modifies a scenario.
- Before CTO/AUDITOR reclassifies a component as Stable.
- During Stage 2.2 full regression sweep.

## Preconditions
- Make.com EXECUTABLE (else stop, this skill cannot run).
- The scenario's expected outputs known from its skill (`skills/s*-*`).
- Test data prepared that matches the scenario's filter precisely.

## Steps
1. **Read** the scenario skill — list the expected outputs that must be checked.
2. **Stage test data** in Airtable / Supabase / Cal.com / Twilio that matches the trigger filter exactly. Use a recognizable prefix (e.g. `TEST-`) so cleanup is trivial.
3. **Open the scenario in Make.com** and click **Run once**. Never activate live for a test.
4. **Inspect the operations panel** — every module must show success. Capture any module that returned an error.
5. **For each expected output** (from step 1) verify the actual value in the destination system. Record PASS or FAIL with the observed value.
6. **If all PASS** — update `current_state.md` to ✅ Stable for that component, append a `[LOG-NNN]` entry in `execution_log.md`.
7. **If any FAIL** — keep classification as Risky or Broken, append failing entry to `execution_log.md`, escalate to CTO/AUDITOR.

## Result format
```
SCENARIO TEST: <name>
Date: <date>
Make.com status: EXECUTABLE
Test data: <key fields>
Results:
  - <check 1>: PASS|FAIL — <observed>
  - <check 2>: PASS|FAIL — <observed>
Overall: PASS | FAIL | PARTIAL
Classification change: <component> → <Stable | Risky | Broken>
```

## Constraints
- Never test on real patient data.
- Never activate the scenario "live" to test it.
- Every FAIL must be added to `memory.md` §4 (Known Issues) if not already present.
- Never reclassify a component to Stable on a PARTIAL result.

## Edge cases
- **Twilio trial blocks send** — the scenario can still PASS on Airtable/Supabase outputs; mark the WhatsApp check as KNOWN-LIMITATION rather than FAIL.
- **Cal.com sandbox vs prod confusion** — confirm the keychain is pointing at production (`hajzly`) before treating outputs as authoritative.
- **Watch Records polling delay** — S1 may need up to 15 min to pick up a Status=New row on free plan; "Run once" bypasses this.

## Expected output
A populated test record matching the format above, the appropriate classification update, and a new entry in `execution_log.md`.
