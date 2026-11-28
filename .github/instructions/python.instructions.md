---
applyTo: "api/**/*.py,modelm/**/*.py"
---

# Python rules (`api/` and `modelm/`)

Applies to every Python file in the FastAPI backend and the local ModelM package.

## Runtime and tooling

- Target Python 3.10+ syntax (`api/pyproject.toml` sets `target-version = "py310"`); CI runs 3.12.
- Format and lint with Ruff, from the `api/` directory:
  - `python -m ruff check src tests`
  - `python -m ruff format src tests`
- Ruff is the source of truth: line length 100, double quotes, rules `E, F, I, W, UP, B, SIM`.
  Do not add `# noqa` unless the rule is genuinely wrong for that line, and say why in a comment.
- Imports are isort-ordered: standard library, third-party, first-party (`src.*`), then relative.
  Inside `api/src`, import siblings relatively (`from .pii_service import redact_pii`) and cross
  packages absolutely (`from src.services...`).

## Typing and structure

- Annotate every public function and method (parameters and return type). Use modern unions
  (`str | None`, `list[str]`, `dict[str, Any]`) — never `Optional[...]` or `List[...]`.
- Avoid `Any` at module boundaries; use `Protocol` for provider interfaces and precise models for
  data that crosses a layer.
- Prefer small, pure helpers (e.g. `_tokenize`, `_clean_llm_result`) that are easy to unit test.
- Keep API contracts in `api/src/schemas.py` (Pydantic) and persistence in
  `api/src/models/models.py`. Never return raw ORM objects from a route.
- Group code by responsibility: `controllers/` (HTTP), `services/` (domain/IO), `models/`
  (SQLAlchemy), `harness/` (agentic orchestration), `configs/` (settings).

## Pythonic idioms

- Use `pathlib.Path` for paths, `with` for every resource, and `enumerate`/`zip` instead of manual
  index loops.
- Prefer comprehensions and generator expressions for simple transforms; use an explicit loop when
  it needs branching, logging, or early exit.
- Return early with guard clauses instead of deep nesting.
- Never use a mutable default argument (`def f(items=[])`); default to `None` and create inside.
- Use `dataclass(frozen=True)` or `NamedTuple` for small value objects; keep entities as SQLAlchemy
  models.
- Use timezone-aware UTC datetimes (`datetime.now(timezone.utc)`), never `datetime.utcnow()`.
- Build strings with `"".join(parts)` in loops, not repeated `+=`.
- Use `functools.cache`/`lru_cache` only for pure functions with a bounded key space, and document
  how the cache is invalidated.

## Exceptions and error handling

- Fail closed on routing and security paths: on an unexpected provider/validation error, return a
  safe default (`unclassified` / `needs_review` / `quarantine`) instead of guessing.
- Raise specific exceptions with context; chain with `raise NewError(...) from exc`.
- Catch specific exceptions; a bare `except:` is forbidden.
- Inside `except`, use `logger.exception(...)` when the stack trace matters, otherwise
  `logger.warning(...)` with the operation and relevant IDs.
- Never use `assert` for runtime validation — it disappears under `python -O`. Raise
  `ValueError`/`TypeError` or a domain error instead.
- Do not convert an exception into a success value. Best-effort side effects (e.g. forwarding) may
  swallow failures, but must log a warning and be counted in the sync summary.

## Logging

- One module-scoped logger: `logger = logging.getLogger(__name__)`. Never `print()`.
- Log through the configured format (`logging_config.setup_logging()`); lines are
  `[<trace-id>]`-prefixed automatically. Never build the trace prefix by hand.
- Log decisions, not just failures: provider used, category, confidence, validation verdict.
- Never log secrets, raw email bodies, or unredacted PII. Log the **redacted** subject when
  referencing inbound mail.

## Security-sensitive code

- Compare secrets with `hmac.compare_digest` / `secrets.compare_digest` on bytes, never `==`.
- Generate tokens with `secrets`, never `random`.
- Never interpolate values into SQL, shell commands, or prompts; use bound parameters and explicit
  delimiters.
- Treat everything from email as untrusted input (see the security rules).

## Performance

- Avoid N+1 I/O: batch queries, use `selectinload`/`joinedload`, and make one pass over data.
- Keep per-request work bounded; no unbounded caches or module-level lists that grow forever.
- Profile before optimizing; prefer clarity unless a hot path is measured.

## Dependencies

- `langchain-core` only. `langchain-community` is sunset — do not add it back.
- New runtime dependencies go in `api/requirements.txt` and must be justified; prefer the standard
  library and what is already installed.
- Pin or bound versions and check the license before adding a dependency.

## Tests

- Add or update pytest coverage in `api/tests/test_<module>.py` for every behaviour change,
  including the failure path. Tests must run offline (no network, no real database).
- Follow the TDD loop in the testing rules: failing test first, minimal fix, then refactor.
