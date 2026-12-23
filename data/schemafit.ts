import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "schemafit",
  "routePath": "/works/schemafit/",
  "title": "schemafit",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT, non-client)",
  "tagline": "A static check of your LLM structured-output and JSON schemas against the written rules of OpenAI, Anthropic, Gemini, Mistral, and Cohere. It runs in CI, before you call a provider.",
  "description": "A local-first CLI that checks a JSON Schema, structured-output spec, or tool definition against its rule pack for each major LLM provider (OpenAI, Anthropic, Gemini, Mistral, Cohere) and can stop CI. It names the exact JSON-Pointer path, the keyword, and the reason, and a repair pass writes a best-effort variant for you to review. The check is static and offline: no API calls, runs from a fresh clone. Version 0.5 adds an opt-in live-verify run: with your API key, it sends one test request with the schema to OpenAI, Anthropic, or Gemini and reports the answer. Without a key, it sends nothing and confirms nothing.",
  "metaDescription": "schemafit is a local-first, MIT-licensed CLI that runs a static check of a JSON Schema, structured-output spec, or tool definition against its rule packs for OpenAI, Anthropic, Gemini, Mistral, and Cohere. It names the exact JSON-Pointer, keyword, and reason, and can stop CI. Offline: no API calls, no key.",
  "canonical": "https://www.danmercede.com/works/schemafit/",
  "repoUrl": "https://github.com/OrionArchitekton/schemafit",
  "license": "MIT",
  "date": "2026-06-19",
  "stack": "Python / JSON Schema / MIT",
  "provenanceNote": "Independently built open-source engineering tool by Dan Mercede. Not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "Open source (MIT) · Static & offline · Zero runtime dependencies · CI-enforceable.",
  "notice": "Using 0.5.1 or older? Update with pip install --upgrade schemafit. The Anthropic, Gemini, and Mistral rules in the old versions are partly wrong, and their repair can remove constraints that Anthropic supports or leave a schema that nothing fits. Version 0.6.0 has the corrected rules. Its repair can still change what a schema accepts, so read every change, and check that a known valid answer still passes.",
  "problem": {
    "heading": "The problem",
    "body": "A JSON Schema, tool definition, or response_format that follows one provider’s written rules can break another’s: a missing additionalProperties: false, a recursive $defs, or a minimum, which OpenAI’s docs support and Anthropic’s docs say returns a 400. Other keywords are accepted and then ignored, such as minLength on Anthropic and Gemini. Without a check, teams find out at runtime and hand-port schemas by trial and error."
  },
  "whatItDoes": {
    "heading": "What it does",
    "body": "schemafit stores rules for each provider as a versioned, declarative rule pack and checks your schema statically. It points at the exact JSON-Pointer path, the keyword, and why, with a non-zero exit code so CI can stop the PR. A repair pass writes a best-effort variant for you to review. It makes no model calls, needs no API key, and has zero runtime dependencies."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/schemafit",
    "secondaryLabel": "Read the v0.5.0 release notes",
    "secondaryUrl": "https://github.com/OrionArchitekton/schemafit/releases/tag/v0.5.0"
  },
  "recordedDemo": {
    "slug": "schemafit",
    "title": "Watch schemafit in action",
    "posterSrc": "/works/schemafit/media/schemafit-demo.jpg",
    "videoSrc": "/works/schemafit/media/schemafit-demo.mp4",
    "captionsSrc": "/works/schemafit/media/schemafit-demo.vtt",
    "disclosure": "Recorded output from schemafit v0.5.0, edited as a replay of a synthetic schema. Static versioned rules; no live provider calls or acceptance claim. Locally synthesized Dan narration.",
    "transcript": "This is schemafit, a local schema linter. This synthetic order schema fails the bundled OpenAI rule pack. The output points to two missing constraints before any model call. Repair writes a new file and flags a lossy change. Making a property required can change what your application accepts, so review the diff instead of applying it blindly. The repaired schema passes the same static pack. This is a check against versioned rules, not live provider verification. The source and quickstart are linked below.",
    "publishedVideo": null
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "On PyPI: pip install and lint your schema. No API key, no model calls; the core has zero runtime dependencies.",
    "blocks": [
      {
        "title": "Install",
        "note": "Installs 0.6.0. If you have 0.5.1 or older: pip install --upgrade schemafit",
        "command": "pip install schemafit"
      },
      {
        "title": "Lint a schema against the providers you ship to",
        "command": "schemafit lint my-schema.json \\\n  --provider openai,anthropic,gemini,mistral,cohere"
      },
      {
        "title": "Prove the spine (hermetic, no config required)",
        "command": "schemafit demo"
      }
    ]
  },
  "commands": [
    {
      "name": "lint",
      "description": "Lint one or more schemas against one or more providers; reports each violation’s JSON-Pointer, keyword, and reason, and exits non-zero so CI fails the build."
    },
    {
      "name": "repair",
      "description": "Write a best-effort variant of a schema for one provider. It can change what the schema accepts, so review every change and check that a known valid answer still passes. In 0.5.1 and older it can break a schema, so update first."
    },
    {
      "name": "providers",
      "description": "List the supported providers and the versioned rule pack backing each (OpenAI, Anthropic, Gemini, Mistral, Cohere)."
    },
    {
      "name": "demo",
      "description": "Run a hermetic, end-to-end proof from a fresh clone: no API key, no network, deterministic output."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "Demo",
    "intro": "lint is a static check of your schema against each provider’s rule pack. It names the exact finding and exits non-zero so CI can stop the PR. (The schema is an example. The output is what version 0.6.0 prints.)",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. An example schema: qty is optional, and the object is open"
      },
      {
        "kind": "command",
        "text": "echo '{\"type\": \"object\", \"properties\": {\"sku\": {\"type\": \"string\"}, \"qty\": {\"type\": \"integer\"}}, \"required\": [\"sku\"]}' > order.schema.json"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Check it against the OpenAI strict-mode rules"
      },
      {
        "kind": "command",
        "text": "schemafit lint order.schema.json --provider openai"
      },
      {
        "kind": "output",
        "text": "[openai] FAIL: 2 error(s), 0 warning(s)",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": "  ERROR   #  (openai-additional-properties-false)"
      },
      {
        "kind": "output",
        "text": "          OpenAI strict structured outputs require every object schema to set additionalProperties:false.",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "          ref: https://developers.openai.com/api/docs/guides/structured-outputs#supported-schemas",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "  ERROR   #/properties/qty  (openai-all-properties-required)"
      },
      {
        "kind": "output",
        "text": "          OpenAI strict structured outputs require every defined property to appear in 'required' (model optionality via a nullable union instead).",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "          ref: https://developers.openai.com/api/docs/guides/structured-outputs#supported-schemas",
        "tone": "muted"
      },
      {
        "kind": "comment",
        "text": "# exit code 1, so CI can stop the build"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. Close the object and make qty nullable and required, then check again"
      },
      {
        "kind": "command",
        "text": "echo '{\"type\": \"object\", \"additionalProperties\": false, \"properties\": {\"sku\": {\"type\": \"string\"}, \"qty\": {\"type\": [\"integer\", \"null\"]}}, \"required\": [\"sku\", \"qty\"]}' > order.schema.json"
      },
      {
        "kind": "command",
        "text": "schemafit lint order.schema.json --provider openai"
      },
      {
        "kind": "output",
        "text": "[openai] PASS: 0 error(s), 0 warning(s)",
        "tone": "ok"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "Static, pre-ship CI lint",
        "body": "Instructor, BAML, LiteLLM and the Vercel AI SDK are excellent runtime clients: they normalize or repair at call-time. schemafit fills the gap they leave: a static check that can stop the build before you call a provider, over the raw schemas you already ship, with no DSL or codegen buy-in."
      },
      {
        "title": "Zero runtime deps, no API key",
        "body": "It makes no model calls and needs no key: easy to vendor, audit, and trust in a build pipeline. Runs from a fresh clone or a single pip install, fully offline."
      },
      {
        "title": "Versioned rule packs with sources, and drift detection",
        "body": "Provider rules are stored as declarative, versioned rule packs, and every finding prints a link to its source, so you can review a rule as provider APIs change. Version 0.5 adds an opt-in --live-verify run. With your API key, it sends one test request with the schema to OpenAI, Anthropic, or Gemini. If OpenAI or Gemini refuses a schema that the rules passed, it reports drift. In 0.6.0, a 400 counts as a refusal only if the answer names the schema. For any other 400, read the provider’s message. A success is not proof either: it covers one request to one model. Without a key, it sends nothing and confirms nothing. So far it is tested with simulated answers only, not with a real call to a provider."
      },
      {
        "title": "CI-enforceable, with SARIF",
        "body": "A non-zero exit fails the PR; lint --format sarif feeds GitHub code-scanning / the Security tab. Leave the opt-in --live-verify out of CI: without a key it sends nothing and confirms nothing."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/schemafit",
      "primary": true
    },
    {
      "label": "PyPI package",
      "url": "https://pypi.org/project/schemafit/",
      "primary": true
    },
    {
      "label": "Pull request 12: corrected provider rules",
      "url": "https://github.com/OrionArchitekton/schemafit/pull/12"
    },
    {
      "label": "v0.5.0 release notes",
      "url": "https://github.com/OrionArchitekton/schemafit/releases/tag/v0.5.0"
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=schemafit",
    "fallbackHref": "/connect?topic=implementation&work=schemafit"
  }
};

export default showcase;
