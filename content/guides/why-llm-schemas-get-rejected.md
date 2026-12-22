---
title: "A Static Check of 50 Public LLM Schemas: Most Leave Out the Same Field"
slug: why-llm-schemas-get-rejected
date: 2026-06-28
modified: 2026-12-23
reviewed: 2026-09-29
category: Agent Engineering
description: "I ran a static check on 50 public LLM tool and output schemas against five providers' written strict-mode rules. Most leave out one field: additionalProperties: false. No schema was sent to a provider. Here is the shape of the fix, and how to run the same check in CI."
lead: "I checked 50 public schemas against the written strict-mode rules of five providers. This was a static check: no schema was sent to any provider. Most break at least one rule, and one missing field is behind most of the errors."
---


I built a small tool that checks JSON Schemas against each LLM provider's written rules for structured output. Then I pointed it at **50 public schemas**, the kind developers feed to these APIs, to see whether the problem I had built it for was real.

It was. **In a static check against five providers' written strict-mode rules, 45 of the 50 schemas break a rule for at least one provider, and 5 pass all five checks. No schema was sent to any provider.** The biggest cause is one field almost nobody sets by hand.

**Corrected on December 23, 2026.** This guide first said that 44 of the 50 would be rejected and only 3 passed, from a run in June. Several of the rules behind that run were wrong, and I had not sent any schema to a provider, so "rejected" was too strong. I have corrected the rules against the providers' own docs and run the static check again on the same 50 schemas.

**The version you can install today still has the old rules.** `pip install schemafit` gives you version 0.5.1. On the same 50 schemas, its static check still prints the June result: an error for 44 and a clean pass for 3. Its Anthropic and Gemini rules are partly wrong. **Do not run `schemafit repair` for Anthropic with 0.5.1.** It removes keywords that Anthropic's docs list as supported, such as `pattern` and `format`. For any other provider, check the repaired schema with one answer you know is valid: in some cases, nothing fits it any more. A corrected version is in public review in [pull request 12](https://github.com/OrionArchitekton/schemafit/pull/12). It is not released.

This guide shows what the static check finds, why you often see the problem late, the shape of the fix, and how to run a check like this in CI. The numbers come from the corrected rules in that pull request.

**Who this is for:** anyone who uses structured outputs, tool calls, or `response_format` with more than one LLM provider, directly or through a framework like Instructor, LangChain, or an MCP server.

---

## 1. The experiment

The corpus was 50 schemas, each traceable to a public source:

- **15** from the OpenAI and Anthropic cookbooks and SDKs.
- **17** from popular agent frameworks, Instructor, LangChain, Pydantic-AI, CrewAI, Guidance, LlamaIndex.
- **18** tool `inputSchema`s from official Model Context Protocol servers.

I checked each one against the written strict-mode rules of OpenAI, Anthropic, Gemini, Mistral, and Cohere. The static check found:

| Provider | Schemas with an error in the static check | Notes |
|---|---|---|
| **OpenAI** | 44 of 50 | Strict Structured Outputs. Its docs state the rules outright |
| **Anthropic** | 45 of 50 | Its docs say every object must set `additionalProperties: false` (see the honesty notes) |
| **Cohere** | 13 of 50 | Its docs want at least one required field per object |
| **Mistral** | 0 of 50 | 44 get a warning: its one example uses the strict shape, its docs never require it |
| **Gemini** | 0 of 50 | 7 get a warning (recursive `$ref`, keywords it ignores) |

This compares each schema with what the providers wrote down. No schema was sent to any provider, and many of the 50 are ordinary tool schemas that were never written for strict mode.

The main finding is about portability. A schema is not "valid" or "invalid" in general. It follows *one provider's* written rules or it does not, and the rules differ.

---

## 2. The most common finding: OpenAI strict Structured Outputs

OpenAI's strict mode has the firmest, best-documented rules. It asks for two things that ordinary JSON Schema does not:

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

Two properties. It passes the static checks for Gemini and Cohere. The check against Anthropic's rules reports one error, the missing `additionalProperties: false`. The check against OpenAI's strict-mode rules reports **two**:

- no `additionalProperties: false` on the object,
- `limit` is optional (not in `required`).

This is not a contrived edge case. It is the *default shape* of a hand-written tool schema, and the default output of most Pydantic models (`additionalProperties` simply isn't emitted, and optional fields stay out of `required`). In most of the 50 schemas at least one object leaves `additionalProperties: false` out. In the static check, that one field gave **67 findings** against OpenAI's written rules and the same count against Anthropic's.

---

## 3. Why you often see it late

The rules are written down, so why do people miss them? Because nothing checks them until you make the call. If a provider refuses a schema, you see an HTTP 400 at request time, and only for the provider you called. So the loop can become: ship, get a 400, read the error, then look for a missing `additionalProperties` three levels deep in a nested object.

Multiply that by five providers, each with different rules, and "just hand-port the schema" becomes a recurring cost instead of a one-time fix.

---

## 4. The shape of the fix

For the Slack example, this version passes the static check against all five sets of rules:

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

`additionalProperties: false` added, `limit` made nullable and moved into `required`, `default` dropped (OpenAI's guide does not say whether it is accepted). The intent is preserved: pass `null` for `limit` and let your code apply the default.

The mechanical part is easy *once you know which rule applies and where*. The hard part is knowing before you make the call.

---

## 5. The cross-provider trap

OpenAI is the clearest case, but the deeper problem is that **the five sets of rules disagree**, so a fix for one can break a rule of another:

- **Anthropic**'s docs say that `minimum`, `maximum`, `oneOf` and recursion through `$defs` return a 400 in structured outputs and strict tools. They say `minLength` is accepted but not enforced. A schema you tightened for OpenAI can break an Anthropic rule.
- **Gemini**'s docs support `anyOf`, but say it is ignored beside `type`. They say length limits and `allOf` are ignored too, and they limit recursion, a common shape when a Pydantic model references itself. In the static check these are warnings, but a limit that is silently ignored is still a risk at run time.
- **Cohere**'s docs want at least one required field on every object.
- **Mistral**'s one structured-output example sets `additionalProperties: false`, like OpenAI. Its docs never require it.

There is no single "correct" schema. Each provider has its own written rules, and a schema that ships to several providers has to satisfy the *intersection*.

---

## 6. Catch it in CI, before you call

The fix for a constraint with several rule sets that is easy to break again is the same fix we use for every other class of "works on my machine" bug: **a static check that stops the build.**

That's the entire premise of [schemafit](https://github.com/OrionArchitekton/schemafit), the tool I ran this study with. It stores each provider's documented rules as a versioned rule pack and checks your schema statically: exact JSON-Pointer path, the keyword, and why, with a non-zero exit code so CI can stop the pull request. It makes no model calls, needs no API key, and has zero runtime dependencies.

```bash
pip install schemafit
schemafit lint my-schema.json --provider openai,anthropic,gemini,mistral,cohere
```

This installs 0.5.1, with the old rules described at the top. In the Anthropic check it reports errors for `pattern`, `format` and `minLength`, which Anthropic's docs accept, and it does not report a missing `additionalProperties: false`. In the Mistral check it reports errors that rest on one example. Read its findings next to the provider's docs, and leave `repair` for Anthropic alone.

It ships a GitHub Action and a pre-commit hook, and emits SARIF for GitHub code-scanning. But the tool is incidental to the lesson: **treat provider schema rules as a CI concern, the way you treat types or lint.** Whether you adopt a linter, a test, or a checklist, the point is to see the problem *before* you call a provider.

---

## 7. Honesty notes (because the numbers will get scrutinized)

- **This is a static check, not a test of the APIs.** A finding means that a schema breaks a rule a provider wrote down. It does not prove that the provider refuses the schema, and a clean check does not prove that the provider accepts it.
- **OpenAI's count is the best supported.** Its docs state the `additionalProperties: false` and all-required rules outright, and the schemas that passed the check carried both.
- **Anthropic's count rests on one reading.** The docs say the field must be `false`, not what happens when it is missing. The total for all five providers does not depend on it.
- **Mistral has no errors with the corrected rules.** Its docs show the strict shape in one example and never require it, so those are warnings.
- **Gemini's findings are warnings, not errors.** Recursion is a real risk, but I'm not claiming a guaranteed 400.
- **The corpus is provider-mixed by design.** Cookbook examples skew already-strict; framework and MCP schemas skew permissive. The sample is hand-picked, so do not read the result as an estimate for all schemas.

The source URL of every schema, the June breakdown, and the script are in the repo's [`benchmarks/`](https://github.com/OrionArchitekton/schemafit/tree/main/benchmarks). The corrected rules and their breakdown are in [pull request 12](https://github.com/OrionArchitekton/schemafit/pull/12).

---

## The takeaway

LLM schemas aren't portable by default. The rules are documented but scattered, and easy to break when you fix a schema for one provider and forget another. The result isn't an indictment of anyone's schemas. It's a reason to put a static check in CI, next to your other checks, instead of reading a traceback at 2am.

Run one on your own schemas and see where you land. If a provider refuses a schema that the check passed, or a rule is wrong for your setup, that's exactly the feedback worth sharing.
