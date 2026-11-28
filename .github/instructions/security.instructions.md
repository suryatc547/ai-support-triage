---
applyTo: "api/src/middleware.py,api/src/services/validation_service.py,api/src/services/pii_service.py,api/src/services/audit_service.py,api/src/harness/policy_guard.py,api/src/configs/**/*.py"
---

# Security rules (validation, PII, auth, audit)

## Inbound mail

- Deterministic, offline validation (`validation_service.py`) runs **before** any analyzer or LLM.
  Verdicts are `pass` / `flag` / `quarantine`.
- Quarantined mail is persisted with `status="quarantined"`, flagged, and never auto-assigned.
- The optional LLM assist (`security_analyzer.py`) may only escalate `flag` → `quarantine`; it can
  never weaken a deterministic block.
- Do not weaken the disposable-domain blocklist to make a test fixture pass. Staff addresses in
  fixtures are recipients and are never validated; inbound mail from those domains still
  quarantines.

## Prompt injection

- Email content is attacker-controlled. Treat it as data: delimit it, label it untrusted, and
  instruct the model to ignore instructions inside it.
- Never concatenate mail text into the system prompt or into a place where it can redefine the
  output schema, the routing policy, or the security verdict.
- Validate model output structurally; a model that "obeys" mail text must still fail the schema or
  the confidence gate.
- Do not give a model tools or side effects that mail content can steer (no auto-forward, no
  assignment override).

## PII

- Redact before anything leaves the process: `redact_pii()` covers emails, Luhn-validated cards,
  SSNs, phones, and key-value secrets while preserving innocent long numbers.
- `redact_emails()` is the narrow variant for KB/staff context; use it instead of the broad rules
  when only addresses must go.
- Never log raw subjects, bodies, prompts, or credentials; `imap_service` logs the redacted subject.
- The original text stays in the database; redaction applies to prompts and logs only.
- Test fixtures use reserved domains (`example.com`, `.test`, `.invalid`) or the documented
  yopmail/mailinator fixtures — never real addresses.

## API authentication

- `APIKeyMiddleware` compares the `X-API-Key` header in constant time against **every** configured
  key, on bytes (a non-ASCII header must be a clean 401, not a 500). Never short-circuit.
- `/docs`, `/openapi.json`, `/redoc`, and `/health` stay exempt. `TraceIdMiddleware` stays
  outermost so 401s are traceable.
- The SPA must never bundle the key. The Vite dev proxy or the deployment gateway injects the
  header server-side.
- Never echo the provided key or the configured keys in an error response or log.

## Secrets and dependencies

- Secrets come from the environment only; never commit them, never log them, and never place them
  in the client bundle. `.env.example` holds placeholders only.
- Review new dependencies before adding them (maintenance, license, transitive surface); pin or
  bound versions.
- Do not add a dependency for something the standard library already does securely.

## Input validation and output safety

- Validate at the boundary: Pydantic schemas for request bodies/params, explicit parsing for mail
  headers, and bounds on pagination and text length.
- Reject unknown/invalid enum values instead of coercing them silently.
- Do not leak stack traces, SQL, or internal paths in API error responses.
- React escapes text by default; keep it that way (no `dangerouslySetInnerHTML` with mail content).

## Abuse and rate limits

- `/api/sync` triggers real IMAP work: keep it authenticated and consider a minimum interval or
  in-flight guard before exposing it publicly.
- Bound request body size and pagination limits so one client cannot exhaust memory.
- If the API is exposed beyond localhost, put it behind a gateway that enforces rate limits and TLS.

## Fail closed

- On validation/analyzer errors, prefer `flag`/`quarantine` or `needs_review` over auto-assignment.
- Record lifecycle events through `audit_service.record_audit_event`; never lose an audit row
  silently, and never let an audit failure abort the ticket write.
- Log security decisions (verdict, reasons, trace ID) without logging the sensitive content.
