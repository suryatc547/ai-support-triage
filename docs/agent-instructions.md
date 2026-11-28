# Agent instructions and skills

This repo keeps one shared set of rules that OpenCode, VS Code Copilot, and Google Antigravity all
read. Edit the canonical file once; the agent-specific wrappers point at it.

## Layout

| Path | Role |
| --- | --- |
| `AGENTS.md` | Always-on contract: architecture invariants, privacy rules, naming, topic and skill index. |
| `.github/copilot-instructions.md` | Repo-wide Copilot summary; points at the topic files. |
| `.github/instructions/*.instructions.md` | Canonical topic rules, each with `applyTo` frontmatter. |
| `.agents/rules/*.md` | Antigravity wrappers (`trigger: glob`) that inline the canonical rule. |
| `.agents/skills/<id>/SKILL.md` | Shared skills, auto-discovered by all three agents. |
| `opencode.json` | OpenCode `instructions` globs. |
| `.cursorrules` | Thin pointer to `AGENTS.md`. |

Canonical topics: `python`, `frontend`, `database`, `llm`, `security`, `testing`.

## How each agent loads the rules

- **OpenCode** reads `AGENTS.md` plus every file matched by `instructions` in `opencode.json`
  (`.github/instructions/*.instructions.md`). Skills are discovered from `.agents/skills`.
- **VS Code Copilot** reads `.github/copilot-instructions.md`, then applies each
  `.github/instructions/*.instructions.md` whose `applyTo` glob matches the file being edited.
- **Antigravity** reads `AGENTS.md`, then each `.agents/rules/*.md` whose `globs` match. The rule
  body inlines the canonical file with `@[label](../../.github/instructions/x.instructions.md)`.
- **Codex / Cursor / others** read `AGENTS.md` and the skills.

## Add a topic rule

1. Create `.github/instructions/<topic>.instructions.md` with frontmatter:

   ```markdown
   ---
   applyTo: "api/src/services/**/*.py"
   ---
   ```

   Use explicit comma-separated globs. Copilot does not expand brace patterns, so write
   `web/src/**/*.ts,web/src/**/*.tsx` rather than `web/src/**/*.{ts,tsx}`.
2. Add the Antigravity wrapper `.agents/rules/<topic>.md`:

   ```markdown
   ---
   trigger: glob
   globs: "api/src/services/**/*.py"
   description: One line on when this rule applies.
   ---

   @[Python rules](../../.github/instructions/python.instructions.md)
   ```

   `trigger` must be one of `always_on`, `model_decision`, `glob`, `manual`. A missing or invalid
   `trigger` is silently dropped, and Antigravity scans `.agents/rules/` one level deep only.
3. Add the topic to the `AGENTS.md` topic index.

## Add a skill

1. Create `.agents/skills/<kebab-case-id>/SKILL.md` with `name` and `description` frontmatter. The
   directory name is the skill ID.
2. Write the trigger in the description ("Use when ...") so the agent can decide when to load it.
3. Keep it short and repo-specific: reference real paths, real commands, and real invariants.
4. Add it to the `AGENTS.md` skills index.

## Validate

Run the local validator (frontmatter, includes, and config):

```powershell
python C:\Users\ELCOT\AppData\Local\Temp\opencode\validate_agent_rules.py
```

Then run the `verify-gates` skill. Instruction-only changes still must leave the code gates green.

## Sources and attribution

Parts of the topic rules and the `tdd-change`, `debug-issue`, and `code-review` skills are adapted
from these MIT-licensed projects. The text is rewritten for this repo; nothing is copied verbatim.

- **obra/superpowers** — `test-driven-development`, `writing-good-tests`, `systematic-debugging`,
  `verification-before-completion`, `requesting-code-review`.
  Copyright (c) 2025 Jesse Vincent. MIT License.
  <https://github.com/obra/superpowers>
- **vercel-labs/agent-skills** — `react-best-practices` (declares `license: MIT`),
  `composition-patterns`, `web-design-guidelines`. The repository has no root `LICENSE` file, so
  only the ideas were adapted for skills without an explicit license.
  <https://github.com/vercel-labs/agent-skills>

Skills catalog: <https://www.skills.sh/>.

## Maintenance

- One source of truth: change the canonical `.github/instructions` file, not the Antigravity
  wrapper (it only inlines the canonical file).
- When a gate command changes in `.github/workflows/ci.yml`, update `verify-gates` and the testing
  rules in the same commit.
- When an invariant changes in code (threshold, quarantine behavior, redaction scope), update
  `AGENTS.md` and the matching topic rule in the same commit.
