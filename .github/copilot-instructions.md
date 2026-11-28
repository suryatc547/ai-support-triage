# Copilot instructions — AI Support Triage

Support ticket system: IMAP ingestion → deterministic security validation → AI/RAG routing →
assignment plus optional SMTP forwarding. Backend is FastAPI/SQLAlchemy/SQLite in `api/`, the
local classifier is `modelm/`, and the SPA is React 19 + TypeScript + Vite in `web/`.

**Read `AGENTS.md` first.** It is the always-on contract shared by OpenCode, Copilot, and
Antigravity. Topic rules:

| Topic | Rule file |
| --- | --- |
| Python | `.github/instructions/python.instructions.md` |
| Frontend | `.github/instructions/frontend.instructions.md` |
| Database | `.github/instructions/database.instructions.md` |
| LLM / routing / ModelM | `.github/instructions/llm.instructions.md` |
| Security / PII / auth | `.github/instructions/security.instructions.md` |
| Testing | `.github/instructions/testing.instructions.md` |

## Non-negotiables

- **Privacy**: never read, print, or modify `.env` files or secrets. `.env.example` is the tracked
  template.
- **Fail closed**: quarantine suspicious mail, hold low-confidence or content-free mail for human
  review, and leave tickets unassigned when every LLM provider fails. Never guess an assignment.
- **PII**: redact before any remote LLM call; staff email addresses never go into a prompt.
- **Human override**: quarantined mail is never auto-assigned, and only
  `POST /api/tickets/{id}/assign` can override a needs-review ticket.
- **API key**: it never enters the browser bundle; the Vite dev proxy or deployment gateway
  injects `X-API-Key`. Keep `TraceIdMiddleware` outermost and the docs/`/health` exemptions.
- **Dependencies**: `langchain-community` is sunset — do not add it back.
- **Python**: module-scoped loggers only, no `print()`; Ruff lint/format and pytest must pass.
- **Frontend**: pnpm only; `pnpm lint` and `pnpm build` must pass; components live in
  `src/components/<Name>/<Name>.tsx`.

## Verification

CI (`.github/workflows/ci.yml`) runs, in order: backend `ruff check` + `ruff format --check` +
`pytest`, ModelM Ruff + pytest, then frontend `pnpm lint` + `pnpm build`. Run the same commands
locally before declaring a change done.
