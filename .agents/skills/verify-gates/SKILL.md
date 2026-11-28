---
name: verify-gates
description: Run the full local CI gate set (Ruff, pytest api and modelm, pnpm lint and build) and triage failures before claiming a change is done.
---

# Verify gates

Run every command from the correct directory. A change is not done until all pass.

## Backend (from `api/`)

1. `python -m ruff check src tests`
2. `python -m ruff format --check src tests` (fix with `python -m ruff format src tests`)
3. `python -m pytest -q`

## ModelM (from the repo root)

1. `python -m ruff check modelm`
2. `python -m ruff format --check modelm`
3. `python -m pytest modelm/tests -q`

## Frontend (from `web/`)

1. `pnpm lint`
2. `pnpm build` (`tsc -b && vite build`)

## Triage

- Ruff import-order or format failures: run the formatter; do not hand-wrap lines.
- pytest failure in `test_e2e_routing.py`: routing changed — confirm the new team is intended and
  update the expectation and reason; never delete the case.
- `tsc` error: fix the type; do not add `any` or `@ts-ignore`.
- ESLint `react-hooks/exhaustive-deps`: fix the dependency array; do not disable the rule.
- Windows/PowerShell: if the execution policy blocks pnpm, run `cmd /c "pnpm lint"`.
- Report the exact commands and their results. Never claim a gate passed without running it.
