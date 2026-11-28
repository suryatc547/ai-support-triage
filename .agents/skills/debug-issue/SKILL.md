---
name: debug-issue
description: Find the root cause of a bug, failing test, or unexpected behavior before changing code. Use when a gate is red, a sync misroutes, or an error appears in logs.
---

# Debug an issue

Find the root cause first. A fix without a cause is a guess that will come back.

## Iron law

No production change before you can state the cause in one sentence and point at the line that
produces it.

## 1. Reproduce

- Get the exact failing command and full output. For pytest: `python -m pytest -q <nodeid>`.
- Write the smallest reproduction: one test, one mail fixture, or one request.
- Confirm it fails for the stated reason, not an import error, a stale DB, or a blocked DLL.
- Windows: a transient `_uuid_utils` "Application Control policy" import error is environmental —
  retry once before treating it as a product bug.

## 2. Locate the boundary

This pipeline is the first place to look, in order:

```
IMAP fetch -> validation_service -> RAG/routing -> sanitizer -> DB transaction -> audit -> forward
```

- Add temporary logging at the boundary that is wrong, not everywhere.
- Log identifiers and decisions (message_id, verdict, category, confidence), never raw bodies.
- For routing, dump the redacted subject plus provider/model and confidence.
- For DB, check `status`, `assigned_to`, and the audit rows for the same ticket.

## 3. One hypothesis

- State: "X is wrong because Y, so changing Z should flip the observed output."
- Make the smallest change that tests it. Re-run the same reproduction.
- If it still fails, revert the guess before forming the next hypothesis. Do not stack fixes.

## 4. Fix at the root

- Fix the cause, then keep the reproduction as a regression test (see `tdd-change`).
- Never weaken a guard to make a symptom disappear: no lowered `0.70` gate, no relaxed
  blocklist, no `--no-verify`, no disabled ESLint rule.
- Check the sibling path: a bug in `process_ticket_via_rag` usually has a twin in
  `security_analyzer` or the harness prompt.

## 5. Three strikes

After three failed fixes, stop editing. The model of the system is wrong. Re-read the call path,
check the data at each boundary, and question the design (shared session, cache invalidation,
transaction scope) instead of trying a fourth patch.

## Done when

- The reproduction passes and the cause is documented in the commit or PR.
- The full gate set passes (`verify-gates`).
- You can name the production change that would make the new regression test fail.
