---
name: tdd-change
description: Implement a feature or bugfix test-first with pytest or the modelm suite. Use before writing production code for routing, validation, DB, or harness behavior.
---

# Test-driven change

Write the test first, watch it fail for the right reason, then write the smallest code that passes.

## Iron law

No production code without a failing test that names the break it catches.

## Red

1. Pick one observable behavior (a return value, a DB row, a status, a provider call).
2. Write the smallest test in the matching file:
   - API: `api/tests/test_<module>.py`
   - Routing: `api/tests/test_e2e_routing.py` with `api/tests/mock_mail.py`
   - ModelM: `modelm/tests/test_<module>.py`
3. Use literal expectations derived by hand. Never compute the expected value with the helper under
   test.
4. Run it and confirm it fails because the behavior is missing, not because of a typo or import.

## Green

1. Write the minimum production change. No extra options, no speculative refactor.
2. Re-run the single test, then the full suite for that package.
3. For providers, use a fake with a real response shape:
   ```python
   class FakeResponse:
       content = '{"category": "it_support", "assignee_id": 1, "confidence": 0.9}'

   class FakeProvider:
       def invoke(self, messages):
           return FakeResponse()
   ```
   Never mock `requests` internals or the network.

## Refactor

- Remove duplication, improve names, keep every test green.
- Do not change an assertion to make a refactor pass.

## Mutation check

Before declaring done, mentally break each of these and confirm a test fails:

- a constant (threshold, timeout, token minimum)
- a branch (quarantine vs pass, low vs high confidence)
- a side effect (audit row, forward, assignee write)
- an empty/None return

If nothing fails, the test only covers the happy path — add the failure case.

## Repo-specific rules

- Offline only: no network, no real IMAP/SMTP, no real `support.db`. Use fixtures and temp DBs.
- Cover the failure path: provider exception, malformed JSON, empty content, low confidence,
  quarantine, auth rejection.
- Routing expectations encode intent. When a team changes on purpose, update the expected team and
  the reason; never delete the case.
- A bugfix needs the reproduction committed with the fix; prove it fails without the fix.

## Done when

- The new test fails on the old code and passes on the new code.
- `python -m pytest -q` (api) and `python -m pytest modelm/tests -q` are green.
- Then run `verify-gates` for Ruff and the frontend.
