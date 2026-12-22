---
title: "Why 90% of 50 Public LLM Schemas Fail a Strict-Mode Check (and the `additionalProperties` Trap Behind It)"
slug: why-llm-schemas-get-rejected
date: 2026-06-28
modified: 2026-12-23
reviewed: 2026-09-29
category: Agent Engineering
description: "I ran a JSON-Schema linter across 50 real LLM tool and structured-output schemas from the OpenAI/Anthropic cookbooks, popular agent frameworks, and official MCP servers. 90% break a strict-mode rule for at least one provider. Here's the one field behind most of it, and how to catch it in CI instead of production."
lead: "A schema that works on OpenAI can 400 on Anthropic. I checked 50 real schemas against five providers' strict-mode rules: 90% break one somewhere, and one field is behind most of it."
---


I shipped a small tool that lints JSON Schemas against each LLM provider's structured-output constraints, then did the obvious thing: I pointed it at **50 real, public schemas**, the kind developers actually feed to these APIs, to check whether the problem I'd built for was real or imagined.

It was real. **45 of the 50 (90%) break a strict-mode rule for at least one provider. Only 5 pass all five.** And the single biggest cause is one field almost nobody sets by hand.

**Corrected on December 23, 2026.** This guide first said that 44 of the 50 would be rejected and only 3 passed, from a run in June. Several of the rules behind that run were wrong, and I had not sent any schema to a provider, so "rejected" was too strong. I have corrected the rules against the providers' own docs and rerun the same 50 schemas.

This guide walks through what breaks, why it's invisible until production, the one-line shape of the fix, and how to make it a CI check instead of a runtime surprise. Every number here comes from a reproducible run you can repeat on your own schemas (link at the end).

**Who this is for:** anyone shipping structured outputs, tool calls, or `response_format` to more than one LLM provider, directly or through a framework like Instructor, LangChain, or an MCP server.

---

## 1. The experiment

The corpus was 50 schemas, each traceable to a public source:

- **15** from the OpenAI and Anthropic cookbooks and SDKs.
- **17** from popular agent frameworks, Instructor, LangChain, Pydantic-AI, CrewAI, Guidance, LlamaIndex.
- **18** tool `inputSchema`s from official Model Context Protocol servers.

Each was linted against the strict structured-output rules of OpenAI, Anthropic, Gemini, Mistral, and Cohere. The result:

| Provider | Schemas with an error | Notes |
|---|---|---|
| **OpenAI** | **88%** | Strict Structured Outputs, firm, documented |
| **Anthropic** | 90% | Its docs say every object must set `additionalProperties: false` (see the honesty notes) |
| **Cohere** | 26% | Needs ≥1 required field per object |
| **Mistral** | 0% | 88% warn: its one example uses the strict shape, its docs never require it |
| **Gemini** | 0% | 14% warn (recursive `$ref`, keywords it ignores) |

Read these as strict-mode results. They are static checks against each provider's docs. No schema was sent to a provider, and many of the 50 are ordinary tool schemas that were never written for strict mode.

The portability story is the real headline: **only 5 of 50 schemas were clean across all five providers.** A schema isn't "valid" or "invalid", it's valid *for a specific provider*, and the surfaces don't agree.

---

## 2. The dominant failure: OpenAI strict Structured Outputs

OpenAI's strict mode is the firmest, best-documented constraint surface, and most schemas violate it. It enforces two rules that ordinary JSON Schema does not:

1. **Every object must set `additionalProperties: false`.**
2. **Every property must be listed in `required`.** (To make a field "optional," you make it nullable, `["string", "null"]`, and keep it required.)

Plus a restricted keyword set: no `oneOf`, `allOf` or `not`, and only nine `format` values.

Here's a real MCP tool schema, `get_channel_history`, about as simple as schemas get:

```json
{
  "type": "object",
  "properties": {
    "channel_id": { "type": "string", "description": "The ID of the channel" },
    "limit": { "type": "number", "description": "Number of messages", "default": 10 }
  },
  "required": ["channel_id"]
}
```

Two properties. It passes Gemini and Cohere. Anthropic's structured outputs want `additionalProperties: false`. Against OpenAI strict mode it fails **two** ways at once:

- no `additionalProperties: false` on the object,
- `limit` is optional (not in `required`).

This isn't a contrived edge case, it's the *default shape* of a hand-written tool schema, and the default output of most Pydantic models (`additionalProperties` simply isn't emitted, and optional fields stay out of `required`). In 44 of the 50 schemas at least one object leaves `additionalProperties: false` out. That alone accounted for **67 findings** on OpenAI and the same 67 on Anthropic.

---

## 3. Why it's invisible until production

The constraints are documented, so why does everyone hit them? Because nothing checks them until you make the call. When a provider rejects a schema you get a 400 at request time. OpenAI and Anthropic say what is wrong, but only after you ship, and only for the provider you called. So the loop becomes: ship → 400 in production (or in a flaky eval) → read the error → find a missing `additionalProperties` three levels deep in a nested object.

Multiply that by five providers, each with a different surface, and "just hand-port the schema" becomes a recurring tax instead of a one-time fix.

---

## 4. The shape of the fix

For the Slack example, OpenAI-strict-valid looks like:

```json
{
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "channel_id": { "type": "string", "description": "The ID of the channel" },
    "limit": { "type": ["number", "null"], "description": "Number of messages" }
  },
  "required": ["channel_id", "limit"]
}
```

`additionalProperties: false` added, `limit` made nullable and moved into `required`, `default` dropped (OpenAI's guide does not say whether it is accepted). The intent is preserved (pass `null` for `limit` and let your code apply the default), and now it satisfies strict mode.

The mechanical part is easy *once you know which rule fired and where*. The hard part is knowing, before the 400.

---

## 5. The cross-provider trap

OpenAI is the loudest case, but the deeper problem is that **the five surfaces disagree**, so fixing for one can break another:

- **Anthropic** rejects `minimum`/`maximum`, `oneOf` and recursion through `$defs` in structured outputs and strict tools. It accepts `minLength` but does not enforce it. A schema you tightened for OpenAI can trip Anthropic.
- **Gemini** supports `anyOf`, but ignores it beside `type`. It ignores length limits and `allOf`, and limits recursion, a common shape when a Pydantic model references itself. In the corpus these showed up as warnings, not hard errors, but a limit that is silently ignored is still a runtime risk.
- **Cohere** wants at least one required field on every object.
- **Mistral**'s one structured-output example sets `additionalProperties: false`, like OpenAI. Its docs never require it.

This is why only 5 of 50 schemas passed all five. There is no single "correct" schema, there's a per-provider constraint surface, and a schema that ships to multiple providers has to satisfy the *intersection*.

---

## 6. Catch it in CI, not in prod

The fix for a multi-surface, easy-to-regress constraint is the same fix we use for every other class of "works on my machine" bug: **a static check that fails the build.**

That's the entire premise of [schemafit](https://github.com/OrionArchitekton/schemafit), the tool I ran this study with. It encodes each provider's documented constraint surface as a versioned rule pack and lints your schema statically: exact JSON-Pointer path, the keyword, and why, with a non-zero exit code so CI fails the PR instead of prod. It makes no model calls, needs no API key, and has zero runtime dependencies.

```bash
pip install schemafit
schemafit lint my-schema.json --provider openai,anthropic,gemini,mistral,cohere
```

It ships a GitHub Action and a pre-commit hook, and emits SARIF for GitHub code-scanning. But the tool is incidental to the lesson: **treat provider schema constraints as a CI concern, the way you treat types or lint.** Whether you adopt a linter, a test, or a checklist, the move is to surface the 400 *before* it reaches a provider.

---

## 7. Honesty notes (because the numbers will get scrutinized)

- **OpenAI's 88% is the firm case.** Strict Structured Outputs *documents* the `additionalProperties: false` and all-required requirements; the schemas that passed OpenAI genuinely carried both. That number is solid.
- **Anthropic's 90% rests on one reading.** The docs say the field must be `false`, not what happens when it is missing. The headline does not depend on it.
- **Mistral has no errors in this rerun.** Its docs show the strict shape in one example and never require it, so those are warnings.
- **Gemini's hits were warnings, not errors**, recursion is a real risk, but I'm not claiming a guaranteed 400.
- **The corpus is provider-mixed by design**, cookbook examples skew already-strict; framework and MCP schemas skew permissive. The sample is hand-picked, so do not read the percentage as an estimate for all schemas.

The full per-provider breakdown, the provenance for all 50 schemas (every source URL), and a script to reproduce the run on your own schema directory are in the repo's [`benchmarks/`](https://github.com/OrionArchitekton/schemafit/tree/main/benchmarks).

---

## The takeaway

LLM schemas aren't portable, and the providers tell you only after you call them. The constraint surfaces are documented but scattered, and easy to regress when you fix for one provider and break another. The 90% number isn't an indictment of anyone's schemas; it's evidence that this belongs in CI, next to your other static checks, not in a production traceback at 2am.

Run it on your own schemas and see where you land. If you hit a rejection a linter *doesn't* catch, or a rule that's wrong for your setup, that's exactly the feedback worth sharing.
