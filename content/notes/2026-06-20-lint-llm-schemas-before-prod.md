---
title: Lint LLM Schemas Before Prod
slug: 2026-06-20-lint-llm-schemas-before-prod
date: '2026-06-20T09:30:00-07:00'
type: thought-snippet
content: 'A JSON Schema or tool definition that follows one LLM provider''s written rules can break another''s. In strict mode, OpenAI''s docs want additionalProperties:false on every object and every property in required. Anthropic''s docs say minimum, maximum, oneOf and recursive $defs return a 400 in structured outputs. Gemini''s docs say it ignores allOf and length limits. Without a check, you find out only when you call the provider. The durable fix is a static, provider-aware check in CI. It stops the PR and names the JSON-Pointer path, the keyword, and why, before the schema ships. The rules are documented, so check them before you ship instead of meeting them at runtime. A static check reads the written rules. It does not prove that a provider accepts the schema. Corrected December 22, 2026: the first version called some keywords rejected that the docs accept.'
tags:
- failure-modes
- execution
- infra
context: execution
externalContext:
  whyItMatters: 'A JSON Schema or tool definition that follows one LLM provider''s written rules can break another''s. In strict mode, OpenAI''s docs want additionalProperties:false on every object and every property in required. Anthropic''s docs say minimum, maximum, oneOf and recursive $defs return a 400 in structured outputs. Gemini''s docs say it ignores allOf and length limits. Without a check, you find out only when you call the provider.'
  plainTermsNote: schema validation means enforcing required structured fields at parse time so malformed inputs fail before execution; CI runner means the automated build machine running tests and checks before changes merge.
  guideUrl: https://www.danmercede.com/guides/why-llm-schemas-get-rejected
  guideLabel: 'Guide: "What 44 of 50 Public LLM Schemas Left Out" on danmercede.com'
---
