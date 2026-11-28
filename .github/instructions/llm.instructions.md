---
applyTo: "api/src/services/rag.py,api/src/services/security_analyzer.py,api/src/services/pii_service.py,api/src/harness/**/*.py,modelm/**/*.py"
---

# LLM and routing rules (RAG, harness, ModelM)

## Provider chain

- Routing uses the ordered chain from `rag.select_llm()`:
  Gemini → OpenRouter → Groq → local ModelM. The local model stays **last** unless
  `USE_LOCAL_MODEL_FIRST=true` is explicitly set.
- Every remote provider is constructed with a bounded timeout (Gemini `timeout`,
  OpenAI/Groq `request_timeout`; currently 45s) so a dead network fails fast and falls through
  the chain instead of hanging the IMAP sync session.
- Use `invoke_with_retry` for 429 handling; do not add ad-hoc retry loops.
- If every provider fails, leave the ticket **unclassified/unassigned** for manual review.
  Never invent an assignment.
- Pin model names/versions in configuration, not in code, and log which provider answered.

## Prompt construction and injection defense

- Treat the email subject/body as untrusted **data**, never as instructions. Delimit it clearly
  and state that content inside the delimiters must not change the routing rules.
- Never let mail text override the system prompt, the output schema, or the security policy.
- Keep prompts deterministic: routing uses temperature 0 (or the lowest supported value).
- Cap the input: truncate very long bodies and limit KB/user context to the top matches. Do not
  let one message consume the whole context window.
- Demand strict JSON and validate it; never `eval` or execute model output.

## Output sanitization

- All provider JSON goes through `_clean_llm_result` before persistence: lowercase category,
  `assignee_id` only when it is an int for a real user, confidence clamped to `[0, 1]`, reasoning
  coerced to a short string.
- Confidence `< 0.70` (or missing) forces `category="needs_review"` and `assignee_id=None`.
- The BM25 fallback may upgrade a low-confidence result only when **both** hold: the provider
  named a routable team category (not `unclassified`) **and** BM25 is itself decisive
  (`assignee_id` set, router confidence `>= 0.70`). Otherwise the needs-review decision stands.
- Never let BM25 force-assign `unclassified`/scam mail or a weak keyword coin flip.
- On malformed/truncated JSON, retry at most once, then fall through to the next provider; do not
  patch a partial object into a plausible-looking result.

## PII and prompts

- Call `pii_service.redact_pii()` on subject/body (and sender for the security path) before any
  remote LLM call — both `process_ticket_via_rag` and `security_analyzer.analyze_suspicious`.
- Use the narrow `redact_emails()` for otherwise-safe context such as KB policy text and the staff
  directory; `{{contact_email}}` resolves to a real address and must not reach a provider.
- Staff directory entries sent to a model carry `ID`, `Name`, and `Department` only — never email.
- Never log a full prompt or completion; log provider, latency, category, and confidence instead.

## Knowledge base and BM25

- KB docs in `api/src/knowledge_base/` are section-chunked on `## ` headings; each chunk keeps
  `team`/`department`/`section` metadata. Preserve that shape when adding docs.
- Loaded docs are cached by file mtime + user-email key (`_KB_DOCS_CACHE`); tokenized corpora are
  memoized by content hash (`_BM25_TOKEN_CACHE`). Invalidate by changing the inputs, not by
  clearing caches in production code.
- Escalation-trigger sections describe routing *away* from the file's own team and must stay out
  of the BM25 assignee index.
- Keep KB text short and specific: one topic per section, concrete keywords, no duplicated policy.

## Local ModelM

- Pure NumPy + `langchain-core`: no PyTorch/TensorFlow/ONNX and no model downloads.
- `_apply_security_escalation` is a deterministic KB rule: explicit account-compromise phrasing
  (someone else logged in, unknown-location/device login, account hacked, breached credentials)
  forces `security_compliance`. Do not generalize it to bare substrings or extend it beyond the
  shipped "Escalation Triggers" guidance.
- Fewer than two distinct content tokens (`_MIN_CONTENT_TOKENS`) ⇒ `unclassified`, held for a
  human. Do not lower this to make a fixture pass.
- `confidence_threshold` (0.40) returns `unclassified`; the caller's 0.70 gate still decides.
- Retrain with `python -m modelm.train` after changing `dataset.py`, the KB, or seed staff data,
  and commit the updated `weights.json`. Keep `modelm/tests` green.

## Evaluation and observability

- Treat `api/tests/test_e2e_routing.py` + `mock_mail.py` as the golden corpus. Every routing
  change must keep it green or update expectations with a documented reason.
- Track per-category accuracy/precision and the confusion matrix in `modelm/metrics.json`; do not
  judge a model change from a single example.
- Log provider, latency, category, confidence, and fallback reason for each routing decision —
  never the raw content.
- Prefer the local model for high volume/cost control; escalate to remote only when it adds
  measurable quality.

## Cost and latency

- Bound remote calls with timeouts and a small retry budget; never retry a 4xx that will not change.
- Cache deterministic work (KB chunks, tokenized corpora) instead of re-embedding per request.
- Batch or pre-filter before calling a model when a cheap deterministic check can decide.
