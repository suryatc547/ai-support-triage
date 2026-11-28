---
applyTo: "api/src/models/**/*.py,api/src/controllers/**/*.py,api/src/scripts/**/*.py,api/src/services/imap_service.py,api/src/services/audit_service.py"
---

# Database rules (SQLite + SQLAlchemy)

## Engine and sessions

- One engine, defined in `api/src/models/database.py`. Never create another engine or session
  factory elsewhere; use `SessionLocal` or the `get_db()` FastAPI dependency.
- The `connect` listener is mandatory: `PRAGMA foreign_keys=ON`, `busy_timeout=5000`, and
  `journal_mode=WAL`. Do not remove or bypass it — the API and the IMAP sync share one file.
- `get_db()` yields a session and always closes it. Do not commit inside `get_db()`.

## Transactions

- A ticket and its lifecycle audit events are written in **one** transaction:
  `db.add(ticket)` → `db.flush()` → `record_audit_event(...)` → `db.commit()`.
- `record_audit_event` must roll back on failure so a `PendingRollbackError` never poisons the
  session; audit failures are logged and returned as `None`, never raised into the request path.
- Keep write transactions short. SQLite allows one writer; a long transaction blocks the IMAP sync
  and the API.
- For read-then-write transactions that can race, use `BEGIN IMMEDIATE` so the write lock is taken
  up front instead of failing on lock upgrade.
- Use `with db.begin()` or an explicit try/commit/rollback. Never leave a session mid-transaction.

## Schema changes

- `Base.metadata.create_all()` only creates missing tables — it never adds columns. Every schema
  change needs an idempotent, additive migration in `_run_lightweight_migrations()`:
  `ALTER TABLE ... ADD COLUMN` guarded by an `inspect(engine)` column check, plus
  `CREATE ... INDEX IF NOT EXISTS`.
- Never drop or rewrite a column/table in a migration; existing data must survive.
- Keep `models.py` and the migration in the same change. Add the field to the Pydantic schema/API
  response only when it should be exposed.
- `message_id` stays a nullable unique index (SQLite allows multiple NULLs) so duplicate mail is
  rejected without breaking legacy rows.
- Store timestamps consistently in UTC; use one column type/format per field across migrations.

## Indexing and query performance

- Add an index for columns used in `WHERE`, `ORDER BY`, and joins; put the equality column first in
  a composite index and the range/sort column last.
- Verify with `EXPLAIN QUERY PLAN` that a hot query uses the index instead of a full scan.
- Select only the columns you need; avoid `SELECT *` in raw SQL and unnecessary eager loads.
- Paginate in SQL (`limit`/`offset`), not in Python, and avoid N+1 by loading relationships in the
  same query (`selectinload`/`joinedload`).
- Do not add an index speculatively; every index slows writes.

## SQLite operations

- WAL is enabled for concurrent readers plus one writer; do not switch the journal mode in code.
- Back up with `VACUUM INTO 'backup.db'` or `sqlite3 .backup`, never by copying the file while a
  write may be in flight.
- Run `PRAGMA integrity_check` as part of operational health checks, not on every request.
- Keep large blobs out of the ticket tables; store text and file references instead.

## Queries

- Use the ORM, or `text()` with bound parameters. Never interpolate user input into SQL.
- `assigned_to` is a real foreign key; assigning an unknown user must fail, not silently store it.
- Treat constraint violations as domain errors and translate them to a clear API response.

## Tests

- Tests use fixtures or temporary databases. Never read or write the real `support.db`.
- Cover the migration path: an old schema must upgrade without losing rows.
