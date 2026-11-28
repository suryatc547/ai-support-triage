---
trigger: glob
globs: "api/tests/**/*.py, modelm/tests/**/*.py, web/src/**/*.test.ts, web/src/**/*.test.tsx, web/src/**/*.spec.ts, web/src/**/*.spec.tsx"
description: "Testing rules: offline pytest with fake providers, regression tests for fixes, E2E routing corpus updates, frontend lint/build gates."
---

@[Testing rules](../../.github/instructions/testing.instructions.md)

If the include above is not expanded, read and follow
`.github/instructions/testing.instructions.md` directly.
