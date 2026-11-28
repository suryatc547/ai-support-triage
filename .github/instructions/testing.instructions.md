---
applyTo: "api/tests/**/*.py,modelm/tests/**/*.py,web/src/**/*.test.ts,web/src/**/*.test.tsx,web/src/**/*.spec.ts,web/src/**/*.spec.tsx"
---

# Testing rules

## TDD loop (red → green → refactor)

1. **Red**: write one minimal test for the behaviour you are about to add, and watch it fail.
2. **Verify red**: confirm it fails for the expected reason (missing behaviour, not a typo/import).
   A test that passes immediately is testing existing behaviour — rewrite it.
3. **Green**: write the smallest production change that makes it pass. No extra features.
4. **Verify green**: run the **full** suite, not just your file, and confirm the output is clean.
5. **Refactor**: remove duplication and improve names while staying green.

Bug fix? Write the failing reproduction first, then fix. Never fix a bug without a test that
would have caught it.

## Writing tests that catch breaks

- Name the break: before writing the body, answer "what production change should make this test
  fail?". If you cannot name one, redesign around an observable behaviour.
- Derive expected values by hand (literals, hand-checked fixtures), never with the code under
  test. A test whose expected value is computed by the same helper is always true.
- Assert real behaviour, not mock existence. A mock earns no assertions.
- Mirror the real response shape in fakes (all fields), so downstream code does not read a missing
  field.
- Prefer table-driven tests with literal expectations for routing/classification cases.
- Do the mutation check: mentally break a constant, a branch, a side effect, and an empty return —
  at least one test must fail for each.

## Backend (`api/tests`)

- pytest only; tests must run offline — no network, no real IMAP/SMTP, no real `support.db`.
- One test file per module: `api/tests/test_<module>.py`. Use fixtures for users and providers.
- Fake providers are small classes with `invoke(messages)` returning a `FakeResponse`; never mock
  `requests`/HTTP internals.
- Cover the failure path as well as the happy path: provider exceptions, malformed JSON, empty
  content, low confidence, quarantine, and auth rejection.
- Every bug fix gets a regression test; prove it fails without the fix (revert the fix, run, restore).
- Routing expectations live in `api/tests/test_e2e_routing.py` with `api/tests/mock_mail.py`.
  When routing changes intentionally, update the expected team **and** the reason.
- Keep assertions specific (`assert result["category"] == "it_support"`), not just truthiness.
- Freeze time and avoid `sleep`; poll for a condition or inject a clock instead.

## ModelM (`modelm/tests`)

- Training/inference tests must not download anything. Use the shipped `weights.json`.
- Assert the deterministic guards: security escalation, `< 2` content tokens ⇒ `unclassified`,
  and confidence-threshold behaviour.
- When retraining, check `metrics.json` for per-class regressions, not just overall accuracy.

## Frontend (`web/src`)

- No test runner is configured yet. Do not add one without discussing it; keep logic in pure
  helpers that are easy to test when a runner is introduced.
- When one is added, prefer Vitest + React Testing Library and assert what the user sees
  (`getByRole`), not implementation details.
- `pnpm lint` and `pnpm build` are the required checks for every frontend change.

## Debugging a failing test

- Read the error and stack trace fully; reproduce it consistently; check recent changes.
- Instrument boundaries (IMAP → validation → routing → DB) before guessing.
- Form one hypothesis, make the smallest change, and verify. Do not stack fixes.
- After three failed fixes, stop and question the design instead of trying a fourth patch.

## Verification before completion

- Evidence before claims: run the command in the current turn, read the full output, check the exit
  code, then state the result with the evidence.
- "Should pass", "looks correct", and "linter passed" are not verification.
- Report failures you saw, even if unrelated; never omit a red test from the summary.

## Commands

From `api/`: `python -m ruff check src tests`, `python -m ruff format --check src tests`,
`python -m pytest -q`.
From the repo root: `python -m pytest modelm/tests -q`.
From `web/`: `pnpm lint`, `pnpm build`.
