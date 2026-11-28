---
trigger: glob
globs: "api/src/services/rag.py, api/src/services/security_analyzer.py, api/src/services/pii_service.py, api/src/harness/**/*.py, modelm/**/*.py"
description: "LLM routing rules: provider chain order and timeouts, output sanitization and 0.70 gate, PII-before-prompt, KB chunking/caching, ModelM deterministic guards."
---

@[LLM and routing rules](../../.github/instructions/llm.instructions.md)

If the include above is not expanded, read and follow
`.github/instructions/llm.instructions.md` directly.
