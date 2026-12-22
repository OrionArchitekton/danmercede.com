---
title: "What 44 of 50 Public LLM Schemas Left Out"
slug: why-llm-schemas-get-rejected
date: 2026-06-28
modified: 2026-12-22
reviewed: 2026-09-29
category: Agent Engineering
description: "In 44 of 50 public LLM schemas, at least one object lacked additionalProperties: false. This was a static check against five providers' published strict-mode rules, and I sent no schema to a provider. Here is the shape of the fix, and how to run a check like this in CI."
lead: "In 44 of the 50 schemas I checked, at least one object lacked additionalProperties: false. Across five providers' published strict-mode rules, my corrected checker flagged 45 schemas with errors. Five had no findings. I chose the sample by hand, and many examples were written for ordinary tools. I sent none to a provider."
---

**Corrected December 22, 2026.** I previously said providers would reject 44 schemas. My rules had errors, and I hadn't tested provider responses. The corrected count comes from the code under review in [PR 12](https://github.com/OrionArchitekton/schemafit/pull/12).

**Using schemafit 0.5.1?** Avoid `schemafit repair` for Anthropic. It can remove supported constraints. For OpenAI, Mistral, and Cohere, check that a known valid answer still passes after repair. Version 0.6.0 is under review and not released.

I built [schemafit](https://github.com/OrionArchitekton/schemafit), a small tool that compares a JSON Schema with each provider's written rules for structured output. The check does not call the provider.

## 1. One real schema

Here is a real tool schema from the archived Slack MCP server, `slack_get_channel_history`, about as simple as schemas get (I shortened one description):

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

Two properties. The static check against OpenAI's written strict-mode rules reports **two** errors:

- no `additionalProperties: false` on the object,
- `limit` is optional (not in `required`).

It also warns about `default`. Against Anthropic's rules it reports one error, the missing `additionalProperties: false`. Mistral's rules give two warnings. Gemini's and Cohere's give nothing.

This is not a contrived edge case. It is the *default shape* of a hand-written tool schema, and the default output of most Pydantic models (`additionalProperties` simply isn't emitted, and optional fields stay out of `required`).

---

## 2. The shape of the fix

This version of the Slack schema has no findings in the static check against all five sets of rules:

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

## 3. How I checked the 50

The corpus was 50 schemas, each traceable to a public source:

- **15** from the OpenAI and Anthropic cookbooks and SDKs.
- **17** from popular agent frameworks, Instructor, LangChain, Pydantic-AI, CrewAI, Guidance, LlamaIndex, and lm-format-enforcer.
- **18** tool `inputSchema`s from official Model Context Protocol servers.

I checked each one against the written strict-mode rules of OpenAI, Anthropic, Gemini, Mistral, and Cohere, with the corrected rules in [PR 12](https://github.com/OrionArchitekton/schemafit/pull/12). The static check found:

| Provider | Schemas with an error in the static check | Notes |
|---|---|---|
| **OpenAI** | 44 of 50 | Strict Structured Outputs. Its docs state the rules outright |
| **Anthropic** | 45 of 50 | Its docs say every object must be closed to extra fields (see the honesty notes) |
| **Cohere** | 13 of 50 | 8 have an object without a required field, 2 have no object at the top, 3 only use keywords its docs list as unsupported |
| **Mistral** | 0 of 50 | 44 get a warning: its one example uses the strict shape, its docs never require it |
| **Gemini** | 0 of 50 | 7 get a warning (recursive `$ref`, `oneOf`, keywords it ignores) |

In total, 45 of the 50 have an error for at least one provider. In 44 of them, at least one object lacks `additionalProperties: false`. The other one sets it everywhere, but it is recursive, and Anthropic's docs rule that out.

This compares each schema with what the providers wrote down. No schema was sent to any provider, and many of the 50 are ordinary tool schemas that were never written for strict mode.

The main finding is about portability. A schema is not "valid" or "invalid" in general. It follows *one provider's* written rules or it does not, and the rules differ.

---

## 4. The most common finding: OpenAI strict Structured Outputs

OpenAI's strict mode has the firmest, best-documented rules. It asks for two things that ordinary JSON Schema does not:

1. **Every object must set `additionalProperties: false`.**
2. **Every property must be listed in `required`.** (To make a field "optional," you make it nullable, `["string", "null"]`, and keep it required.)

Plus a restricted keyword set: `allOf` and `not` are unsupported, `oneOf` is not on the list of supported keywords, and only nine `format` values are.

In the static check of the 50, the first rule alone gave **67 findings** against OpenAI's written rules and the same count against Anthropic's.

---

## 5. Why you often see it late

The rules are written down, so why do people miss them? Because nothing checks them until you make the call. If a provider refuses a schema, you see an HTTP 400 at request time, and only for the provider you called. A 400 can have other causes, too. So the loop can become: ship, get a 400, read the error to see if the schema is the problem, then look for a missing `additionalProperties` three levels deep in a nested object.

Multiply that by five providers, each with different rules, and "just hand-port the schema" becomes a recurring cost instead of a one-time fix.

---

## 6. The cross-provider trap

This part is for anyone who uses structured outputs, tool calls, or `response_format` with more than one LLM provider, directly or through a framework like Instructor, LangChain, or an MCP server.

OpenAI is the clearest case, but the deeper problem is that **the five sets of rules disagree**, so a fix for one can break a rule of another:

- **Anthropic**'s docs say that `minimum`, `maximum`, `oneOf` and recursion through `$defs` return a 400 in structured outputs and strict tools. They say `minLength` is accepted but not enforced. A schema you tightened for OpenAI can break an Anthropic rule.
- **Gemini**'s docs support `anyOf`, but say it is ignored beside `type`. They say length limits and `allOf` are ignored too, and they limit recursion, a common shape when a Pydantic model references itself. In the static check these are warnings, but a limit that is silently ignored is still a risk at run time.
- **Cohere**'s docs want at least one required field on every object.
- **Mistral**'s one structured-output example sets `additionalProperties: false`, like OpenAI. Its docs never require it.

There is no single "correct" schema. Each provider has its own written rules, and a schema that ships to several providers has to satisfy the *intersection*.

---

## 7. Catch it in CI, before you call

The fix for a constraint with several rule sets that is easy to break again is the same fix we use for every other class of "works on my machine" bug: **a static check that stops the build.**

That's the entire premise of schemafit, the tool I ran this study with. It stores each provider's documented rules as a versioned rule pack and checks your schema statically: exact JSON-Pointer path, the keyword, and why, with a non-zero exit code so CI can stop the pull request. It makes no model calls, needs no API key, and has zero runtime dependencies.

```bash
pip install schemafit
schemafit lint my-schema.json --provider openai,anthropic,gemini,mistral,cohere
```

This installs 0.5.1, which still has the old rules.

**Using schemafit 0.5.1?** Avoid `schemafit repair` for Anthropic. It can remove supported constraints. For OpenAI, Mistral, and Cohere, check that a known valid answer still passes after repair. Version 0.6.0 is under review and not released.

In some cases, nothing fits the repaired schema any more, so do not skip that check. `lint` in 0.5.1 is off, too. On the same 50 schemas it still prints the June result: an error for 44 and a clean pass for 3. In the Anthropic check it reports errors for `pattern`, `format` and `minLength`, which Anthropic's docs accept, and it does not report a missing `additionalProperties: false`. In the Mistral check it reports errors that rest on one example. Read its findings next to the provider's docs.

It ships a GitHub Action and a pre-commit hook, and emits SARIF for GitHub code-scanning. But the tool is incidental to the lesson: **treat provider schema rules as a CI concern, the way you treat types or lint.** Whether you adopt a linter, a test, or a checklist, the point is to see the problem *before* you call a provider.

---

## 8. Honesty notes (because the numbers will get scrutinized)

- **This is a static check, not a test of the APIs.** A finding means that a schema breaks a rule a provider wrote down. It does not prove that the provider refuses the schema, and a clean check does not prove that the provider accepts it.
- **OpenAI's count is the best supported.** Its docs state the `additionalProperties: false` and all-required rules outright, and the schemas that passed the check carried both.
- **Anthropic's count rests on one reading.** The docs say the field must be `false`, not what happens when it is missing. The total for all five providers does not depend on it.
- **Mistral has no errors with the corrected rules.** Its docs show the strict shape in one example and never require it, so those are warnings.
- **Gemini's findings are warnings, not errors.** Recursion is a real risk, but I'm not claiming a guaranteed 400.
- **The corpus is provider-mixed by design.** Cookbook examples skew already-strict; framework and MCP schemas skew permissive. The sample is hand-picked, so do not read the result as an estimate for all schemas.

The source URL of every schema, the June breakdown, and the script are in the repo's [`benchmarks/`](https://github.com/OrionArchitekton/schemafit/tree/main/benchmarks). The corrected rules and their breakdown are in [PR 12](https://github.com/OrionArchitekton/schemafit/pull/12). The README and the June files there still show the old claim. They change with PR 12.

---

## The takeaway

LLM schemas aren't portable by default. The rules are documented but scattered, and easy to break when you fix a schema for one provider and forget another. The result isn't an indictment of anyone's schemas. It's a reason to put a static check in CI, next to your other checks, instead of reading a traceback at 2am.

Run one on your own schemas and see where you land. If a provider refuses a schema that the check passed, or a rule is wrong for your setup, that's exactly the feedback worth sharing.
