---
name: routing-change
description: Change ticket classification or routing safely — update the KB, ModelM dataset, sanitization gates, and the E2E routing corpus together.
---

# Routing change

Use when changing categories, assignee matching, confidence gates, escalation, or KB policy.

## Read first

- `AGENTS.md` (LLM, KB, and sanitization invariants)
- `.github/instructions/llm.instructions.md`
- `api/src/services/rag.py` (`select_llm`, `_clean_llm_result`, `_fallback_bm25`, `_build_user_docs`)
- `modelm/langchain_model.py` (`_apply_security_escalation`, `_MIN_CONTENT_TOKENS`)
- `api/src/knowledge_base/*.md` and `api/src/scripts/seed_data.py`

## Workflow

1. Decide which layer owns the change: provider prompt, sanitizer, BM25 fallback, local model, or
   KB. Keep deterministic rules deterministic; do not replace them with prompt text.
2. Update the KB section (`## ...`) and, if the local model should learn it, `modelm/dataset.py`.
3. If categories or departments changed, update `CATEGORY_TO_DEPARTMENT` and `seed_data.py`
   together.
4. Retrain: `python -m modelm.train`; commit the `modelm/weights.json` and `metrics.json` changes.
5. Update `api/tests/test_e2e_routing.py` (and `mock_mail.py`) with a case for the new behaviour.
6. Add a unit test for the exact guard you changed (threshold, escalation, token count, tie-break).
7. Run the `verify-gates` skill.

## Invariants (do not break)

- `< 0.70` confidence ⇒ `needs_review`, `assignee_id=None`.
- BM25 may only upgrade when the provider named a routable team and BM25 is decisive (`>= 0.70`).
- `unclassified` is never force-assigned; all providers failing leaves the ticket unassigned.
- Security escalation fires only on explicit account-compromise phrasing from the KB.
- Fewer than two content tokens ⇒ `unclassified`.
- Staff email addresses never enter a prompt.
