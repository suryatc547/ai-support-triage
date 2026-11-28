---
trigger: glob
globs: "api/src/middleware.py, api/src/services/validation_service.py, api/src/services/pii_service.py, api/src/services/audit_service.py, api/src/harness/policy_guard.py, api/src/configs/**/*.py"
description: "Security rules: deterministic validation before LLMs, quarantine, PII redaction, constant-time API key checks, audit trail, fail-closed behaviour."
---

@[Security rules](../../.github/instructions/security.instructions.md)

If the include above is not expanded, read and follow
`.github/instructions/security.instructions.md` directly.
