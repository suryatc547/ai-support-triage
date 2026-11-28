---
trigger: glob
globs: "api/src/models/**/*.py, api/src/controllers/**/*.py, api/src/scripts/**/*.py, api/src/services/imap_service.py, api/src/services/audit_service.py"
description: "SQLite + SQLAlchemy rules: single engine, WAL/FK pragmas, single-transaction ticket + audit writes, additive idempotent migrations."
---

@[Database rules](../../.github/instructions/database.instructions.md)

If the include above is not expanded, read and follow
`.github/instructions/database.instructions.md` directly.
