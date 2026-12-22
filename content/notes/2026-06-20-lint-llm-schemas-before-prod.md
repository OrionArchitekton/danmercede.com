---
title: Lint LLM Schemas Before Prod
slug: 2026-06-20-lint-llm-schemas-before-prod
date: '2026-06-20T09:30:00-07:00'
type: thought-snippet
content: 'A JSON Schema or tool definition that works on one LLM provider can 400 on another. In strict mode, OpenAI wants additionalProperties:false on every object and every property in required. Anthropic''s structured outputs reject minimum, maximum, oneOf and recursive $defs. Gemini accepts allOf and length limits, then ignores them. You find out only when you call the provider. The durable fix is a static, provider-aware CI lint that fails the PR: naming the JSON-Pointer path, the offending keyword, and why: before the schema reaches production. The constraint surfaces are documented; treat them as a deterministic pre-ship check, not a runtime surprise.'
tags:
- failure-modes
- execution
- infra
context: execution
externalContext:
  whyItMatters: 'A JSON Schema or tool definition that works on one LLM provider can 400 on another. In strict mode, OpenAI wants additionalProperties:false on every object and every property in required. Anthropic''s structured outputs reject minimum, maximum, oneOf and recursive $defs. Gemini accepts allOf and length limits, then ignores them. You find out only when you call the provider.'
  plainTermsNote: schema validation means enforcing required structured fields at parse time so malformed inputs fail before execution; CI runner means the automated build machine running tests and checks before changes merge.
  guideUrl: https://www.danmercede.com/guides/why-llm-schemas-get-rejected
  guideLabel: 'Guide: Why LLM Output Schemas Get Rejected on danmercede.com'
---
