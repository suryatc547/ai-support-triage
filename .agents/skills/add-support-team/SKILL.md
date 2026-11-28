---
name: add-support-team
description: Add a new support department end-to-end — seed staff, KB policy, routing aliases, training data, and the E2E routing corpus.
---

# Add a support team

Use when introducing a new department (for example Legal or Sales Ops).

## Steps

1. `api/src/scripts/seed_data.py`: add the staff member with `name`, `email`, `department`, and a
   rich `expertise` string (this is the BM25 corpus).
2. `api/src/knowledge_base/<team>.md`: add the routing policy. Use `## ` sections and
   `**Contact:** {{contact_email}}`; include scope, examples, and "Escalation Triggers" if mail
   should route away from this team.
3. `modelm/langchain_model.py`: add the category-to-department aliases to
   `CATEGORY_TO_DEPARTMENT` (multi-word aliases; never bare `"it"`-style substrings).
4. `modelm/dataset.py`: add representative tickets for the new category.
5. Retrain: `python -m modelm.train`; commit `weights.json` and `metrics.json`.
6. `api/tests/test_e2e_routing.py`: add at least one case per new category; update `mock_mail.py`.
7. Update the team list in `AGENTS.md` if the seeded IDs change.
8. Run the `verify-gates` skill.

## Invariants

- Team IDs are referenced in tests and prompts; keep them stable or update every reference.
- KB escalation sections stay out of the BM25 assignee index.
- New aliases must be order-independent and word-boundary safe.
