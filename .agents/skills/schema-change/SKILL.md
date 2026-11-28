---
name: schema-change
description: Add or change a SQLite column or table safely with an idempotent additive migration and matching model, schema, seed, and tests.
---

# Schema change

## Steps

1. Edit `api/src/models/models.py` (SQLAlchemy column/relationship).
2. Add an idempotent migration in `api/src/models/database.py:_run_lightweight_migrations()`:
   - check `inspect(engine).get_columns(...)` before `ALTER TABLE ... ADD COLUMN`;
   - use `CREATE ... INDEX IF NOT EXISTS` for indexes;
   - never drop or rename data.
3. Expose the field only if the API needs it: `api/src/schemas.py` and `_serialize_ticket`.
4. Update `api/src/scripts/seed_data.py` if seeded rows need a value.
5. Add a test in `api/tests/test_ticket_controller.py` or a database-focused test.
6. Run the `verify-gates` skill.

## Rules

- Existing `support.db` files must upgrade without data loss.
- Keep `message_id` nullable-unique (duplicate-mail rejection without breaking legacy rows).
- Foreign keys are enforced (`PRAGMA foreign_keys=ON`); assigning an unknown user must fail.
- Do not write raw string-interpolated SQL.
