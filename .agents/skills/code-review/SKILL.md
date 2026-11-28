---
name: code-review
description: Review your own or a subagent's change before commit or PR. Use after finishing a feature, before merging, or when a diff touches routing, auth, PII, or the DB.
---

# Code review

Review the diff against the requirement, not against your memory of writing it. The reviewer reads
the change cold.

## 1. Prepare

- `git status` and `git diff --stat` — confirm only intended files changed.
- `git diff` — read the whole diff once before judging any line.
- Identify the requirement: the ticket, the failing test, or the stated behavior.

## 2. Checklist

**Correctness**

- [ ] The change does what the requirement says, including the failure path.
- [ ] Tests fail without the change and pass with it; no test was weakened.
- [ ] No unrelated refactor, formatting churn, or dead code left behind.

**Repo invariants**

- [ ] Routing still fails closed: low confidence -> `needs_review`; all providers down ->
      `unclassified`; BM25 cannot force-assign `unclassified` mail.
- [ ] Quarantine still wins; the LLM assist only escalates.
- [ ] PII is redacted before any remote prompt and before any log line.
- [ ] API key is constant-time, byte-safe, and absent from the bundle.
- [ ] Ticket + audit events share one transaction; audit failure does not abort the write.
- [ ] Schema changes include an idempotent additive migration and a model update.

**Quality**

- [ ] Public functions are typed; no `Any` at a boundary; no mutable default args.
- [ ] No bare `except`, no `assert` for validation, no `print()`.
- [ ] Frontend: `apiFetch` only, no `any`, stable keys, three UI states, accessible controls.
- [ ] Names match the surrounding code; the diff reads like the codebase.

**Risk**

- [ ] New dependency is justified, bounded, and licensed.
- [ ] No secret, `.env`, raw subject/body, or stack trace in the diff.
- [ ] Migrations and index changes are safe on existing data.

## 3. Independent reviewer

For a large or security-sensitive change, dispatch a subagent with only:

- the requirement,
- the base and head SHAs (`git merge-base origin/main HEAD`, `git rev-parse HEAD`),
- the checklist above.

Do not pass your session history or your conclusions; let it find issues independently. Fix
critical and important findings before merging; record accepted nits with a reason.

## 4. Evidence

- Run the full gate set (`verify-gates`) on the final diff.
- Summarize: what changed, what was verified, what remains open.
- Never claim "reviewed" without reading the diff and running the gates in this turn.
