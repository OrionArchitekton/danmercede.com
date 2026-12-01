import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "schemafit",
  "routePath": "/works/schemafit/",
  "title": "schemafit",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT, non-client)",
  "tagline": "Lint your LLM structured-output & JSON schemas against OpenAI, Anthropic, Gemini, Mistral, and Cohere: and fail CI before they 400 in production.",
  "description": "A local-first CLI that lints a JSON Schema, structured-output spec, or tool definition against the constraint surface of each major LLM provider (OpenAI, Anthropic, Gemini, Mistral, Cohere) and fails CI before the schema 400s in production, naming the exact JSON-Pointer path, the violated keyword, and the reason, plus a repair pass that emits a provider-valid variant. Static and offline: no API calls, runs from a fresh clone. v0.5 adds automatic rule-pack drift detection, an opt-in live-verify run that rejects a schema the static pack passed flags the pack as lagging the provider’s docs.",
  "metaDescription": "schemafit is a local-first, MIT-licensed CLI that lints a JSON Schema, structured-output spec, or tool definition against each provider’s documented constraint surface (OpenAI, Anthropic, Gemini, Mistral, Cohere) and fails CI before the schema 400s in production: naming the exact JSON-Pointer, keyword, and reason, with a repair pass. Static and offline: no API calls, no key.",
  "canonical": "https://www.danmercede.com/works/schemafit/",
  "repoUrl": "https://github.com/OrionArchitekton/schemafit",
  "license": "MIT",
  "date": "2026-06-19",
  "stack": "Python / JSON Schema / MIT",
  "provenanceNote": "Independently built open-source engineering tool by Dan Mercede. Not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "Open source (MIT) · Static & offline · Zero runtime dependencies · CI-enforceable.",
  "problem": {
    "heading": "The problem",
    "body": "A JSON Schema / tool definition / response_format that works on OpenAI can 400 on Anthropic or Gemini (and vice-versa): nested oneOf, a missing additionalProperties: false, a default in a property, Anthropic-rejected keywords (minLength, format, pattern), Gemini’s lack of anyOf. The API tells you it failed: not which constraint: so teams hand-port schemas and debug by trial-and-error at runtime."
  },
  "whatItDoes": {
    "heading": "What it does",
    "body": "schemafit encodes each provider’s documented constraint surface as a versioned, declarative rule pack and lints your schema statically: pointing at the exact JSON-Pointer path, the keyword, and why: with a non-zero exit code so CI fails the PR instead of prod. A repair pass emits a best-effort provider-valid variant. It makes no model calls, needs no API key, and has zero runtime dependencies."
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
        "note": "Static, offline CLI",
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
      "description": "Emit a best-effort provider-valid variant of a schema: stripping or rewriting the offending keywords while preserving intent."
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
    "intro": "lint statically checks your schema against each provider’s rule pack, names the exact violation, and exits non-zero so CI blocks the PR. repair emits a provider-valid variant. (Illustrative schema; the output format is the tool’s real one.)",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. Lint a schema against all three providers"
      },
      {
        "kind": "command",
        "text": "schemafit lint order.schema.json --provider openai,anthropic,gemini"
      },
      {
        "kind": "output",
        "text": "openai     PASS",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": "anthropic  FAIL  /properties/email   keyword: format"
      },
      {
        "kind": "output",
        "text": "           → Anthropic rejects `format` in tool input schemas",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "gemini     FAIL  /properties/items   keyword: anyOf"
      },
      {
        "kind": "output",
        "text": "           → Gemini does not support anyOf / union types",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "SCHEMAFIT_STATUS=FAIL  (exit 1: build blocked)",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Auto-repair to a provider-valid variant"
      },
      {
        "kind": "command",
        "text": "schemafit repair order.schema.json --provider anthropic --out fixed.json"
      },
      {
        "kind": "output",
        "text": "wrote fixed.json  (1 keyword rewritten, intent preserved)",
        "tone": "ok"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "Static, pre-ship CI lint",
        "body": "Instructor, BAML, LiteLLM and the Vercel AI SDK are excellent runtime clients: they normalize or repair at call-time. schemafit fills the gap they leave: a static lint that fails the build before the schema ever reaches a provider, over the raw schemas you already ship, with no DSL or codegen buy-in."
      },
      {
        "title": "Zero runtime deps, no API key",
        "body": "It makes no model calls and needs no key: easy to vendor, audit, and trust in a build pipeline. Runs from a fresh clone or a single pip install, fully offline."
      },
      {
        "title": "Grounded, versioned rule packs: with drift detection",
        "body": "Every rule is grounded in a real, cited provider issue. Provider constraints are encoded as declarative, versioned rule packs: so the lint stays honest and reviewable as provider APIs change. New in v0.5: automatic rule-pack drift detection: an opt-in --live-verify run that rejects a schema the static pack passed flags the pack as lagging the provider’s docs, so the packs stay honest as the APIs move."
      },
      {
        "title": "CI-enforceable, with SARIF",
        "body": "A non-zero exit fails the PR; lint --format sarif feeds GitHub code-scanning / the Security tab. An opt-in --live-verify can confirm against a real provider, but it is mock-default and never required in CI."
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
