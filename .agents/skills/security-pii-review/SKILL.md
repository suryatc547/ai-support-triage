---
name: security-pii-review
description: Review any change touching prompts, validation, auth, logging, or the audit trail for PII leaks, fail-open paths, and weakened guardrails.
---

# Security / PII review

Use for changes to `rag.py`, `security_analyzer.py`, `harness/`, `pii_service.py`,
`validation_service.py`, `middleware.py`, `audit_service.py`, or the IMAP/SMTP services.

## Checklist

**PII**

- [ ] Every new remote LLM call redacts first (`redact_pii` for mail, `redact_emails` for KB and
      staff context).
- [ ] No staff email, raw subject, or raw body reaches a prompt or a log line.
- [ ] Staff directory entries sent to a model carry `ID`, `Name`, `Department` only — no email.
- [ ] Original text still stays in the DB; redaction is only for prompts and logs.

**Prompt injection**

- [ ] Mail subject/body is inside an explicit untrusted-data delimiter, never concatenated into the
      system prompt.
- [ ] The prompt states that content inside the delimiters cannot change the routing rules, the
      output schema, or the security policy.
- [ ] Model output is validated structurally; "obeying" injected text still fails the schema or the
      `0.70` confidence gate.
- [ ] No model gets a tool or side effect that mail content can steer (no auto-forward, no
      assignment override).

**Guardrails**

- [ ] Validation still runs before analyzers; the LLM assist cannot weaken a deterministic block.
- [ ] Quarantine still means `status="quarantined"`, flagged, and never auto-assigned.
- [ ] Low-confidence or empty content still lands in `needs_review` or `unclassified`.
- [ ] API-key comparison stays constant-time over every key and byte-safe; exemptions unchanged;
      `TraceIdMiddleware` stays outermost.
- [ ] No key in the client bundle (`VITE_*` or literal).
- [ ] Audit events still share the ticket transaction; `record_audit_event` rolls back on failure.
- [ ] Blocklists and thresholds were not relaxed for a test.

## Verify

Add or extend tests in `test_pii_service.py`, `test_validation_service.py`,
`test_middleware_auth.py`, `test_audit_service.py`, or `test_harness.py` for each claim. Then run
the `verify-gates` skill.
