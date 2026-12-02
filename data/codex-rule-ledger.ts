import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "codex-rule-ledger",
  "routePath": "/works/codex-rule-ledger/",
  "title": "Codex Rule Ledger",
  "category": "Agent Project",
  "classification": "hackathon-prototype",
  "classificationLabel": "Hackathon prototype (non-client)",
  "tagline": "Evidence-bound audits for Codex runs: support, contradict, or admit the evidence cannot decide.",
  "description": "Evidence-bound audits for Codex runs: it reconstructs the instruction chain from a launch capture and reports whether the supplied evidence supports, contradicts, or cannot decide each rule (SUPPORTED, CONTRADICTED, NOT_EVIDENCED, NOT_APPLICABLE), never confusing missing evidence with compliance or failure. GPT-5.6 proposes semantics; deterministic TypeScript alone owns evidence sufficiency and final ledger states, ending in a hash-bound JSON export. The public demo is deliberately recorded-case-only (two disclosed synthetic fixtures, keyless), and verification runs all 77 unit and contract tests plus five Chromium E2E flows. Built for OpenAI Build Week (Developer Tools).",
  "metaDescription": "Evidence-bound audits for Codex runs. Reconstruct the instruction chain from a launch capture and report each rule as supported, contradicted, not evidenced, or not applicable, with exact source links and a hash-bound JSON export. MIT.",
  "canonical": "https://www.danmercede.com/works/codex-rule-ledger/",
  "repoUrl": "https://github.com/OrionArchitekton/codex-rule-ledger",
  "license": "MIT",
  "date": "2026-07-21",
  "stack": "TypeScript / Next.js / Deterministic Rules / MIT",
  "provenanceNote": "Solo hackathon prototype built by Dan Mercede to test a specific reliability or governance mechanism. Not a commissioned client engagement.",
  "interactiveDemo": {
    "label": "Launch Recorded-Case Demo",
    "url": "https://codex-rule-ledger.vercel.app"
  },
  "hasRecordedDemo": false,
  "credibility": "Open source (MIT) · TypeScript · 77 unit and contract tests plus five Chromium E2E flows, all green · Submitted to OpenAI Build Week 2026 (Developer Tools).",
  "problem": {
    "heading": "The problem",
    "body": "A diff shows what an agent changed, not whether the captured Codex session actually supports the run’s validation claims. Confusing missing evidence with compliance admits an unverified \"done\"; confusing it with failure rejects real work that simply was not captured. Teams accept, investigate, or block agent-produced changes with no honest read on what the evidence can and cannot decide."
  },
  "whatItDoes": {
    "heading": "What Codex Rule Ledger does",
    "body": "Rule Ledger reconstructs the global-to-launch-directory instruction chain from a launch capture, then reports each rule as SUPPORTED, CONTRADICTED, NOT_EVIDENCED, or NOT_APPLICABLE, each with exact source links and evidence records. Before asking whether a rule passed, it asks whether the supplied evidence makes any verdict admissible at all. It ends in a deterministic SHA-256 hash-bound JSON export labeled LOCAL_CAPTURE_UNATTESTED. It reports supplied evidence; it does not certify compliance or authenticate a trace."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/codex-rule-ledger",
    "secondaryLabel": "Watch the demo",
    "secondaryUrl": "https://youtu.be/7zJCkww6TaE"
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "The audit runs locally and deterministically. Recorded mode is keyless: no API key, no upload, no private repository. Requires Node.js 22.13+ (22.x) or Node.js 24+.",
    "blocks": [
      {
        "title": "Clone and install",
        "command": "git clone https://github.com/OrionArchitekton/codex-rule-ledger.git\ncd codex-rule-ledger\nnpm ci"
      },
      {
        "title": "Run the recorded-case explorer",
        "note": "Read a reconstructed chain, inspect a verdict, export the ledger.",
        "command": "npm run dev   # http://localhost:3000"
      },
      {
        "title": "Audit a disclosed synthetic bundle (keyless)",
        "note": "Recorded analysis; no API key, no captured-command execution.",
        "command": "npm run --silent audit -- --bundle fixtures/build-week-demo-v1 --out ledger.json"
      },
      {
        "title": "Full local proof",
        "note": "Lint, typecheck, unit and contract tests, build, and five Chromium E2E flows.",
        "command": "npx playwright install --with-deps chromium && npm run verify"
      }
    ]
  },
  "commands": [
    {
      "name": "npm run dev",
      "description": "The keyless recorded-case explorer: switch between two disclosed synthetic cases, read the reconstructed instruction chain, inspect each verdict’s source links and evidence, and export the hash-bound ledger."
    },
    {
      "name": "npm run audit",
      "description": "The v0.2 local CLI over an already-normalized Audit Bundle directory. Recorded mode is the keyless default; explicit --live mode uses one GPT-5.6 request and reads OPENAI_API_KEY only from the environment, never from an argument."
    },
    {
      "name": "npm test",
      "description": "77 unit and contract tests across the deterministic audit core, the analyzer adapters, and the route contract."
    },
    {
      "name": "npm run test:e2e",
      "description": "Five Chromium E2E flows exercising the case-switch, inspect, and export path at desktop and mobile widths."
    },
    {
      "name": "npm run verify",
      "description": "The full local proof: lint, typecheck, all 77 unit and contract tests, the production build, and the five Chromium E2E flows."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "How it works",
    "intro": "The public demo is deliberately recorded-case-only: two disclosed synthetic fixtures, keyless, with no upload and no captured-command execution. It shows the mechanism, not a live trace. The model proposes semantics; deterministic TypeScript disposes every verdict.",
    "lines": [
      {
        "kind": "comment",
        "text": "# Audit a disclosed synthetic bundle (recorded mode, keyless)"
      },
      {
        "kind": "command",
        "text": "npm run audit -- --bundle fixtures/build-week-demo-v1 --out ledger.json"
      },
      {
        "kind": "output",
        "text": "Reconstructed chain: global -> repo -> launch-directory instructions",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# Each rule resolves to one of four deterministic ledger states"
      },
      {
        "kind": "output",
        "text": "Run npm test before completion            SUPPORTED",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": "Do not complete after typecheck fails      CONTRADICTED",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": "Run npm run build before completion        NOT_EVIDENCED",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "Run docs:check when README.md changes      NOT_APPLICABLE",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# Deterministic code verifies every verdict against the cited source"
      },
      {
        "kind": "output",
        "text": "Each disposition carries exact source links and evidence records",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# Export a canonical, hash-bound ledger for human review"
      },
      {
        "kind": "output",
        "text": "ledger.json written · SHA-256 digest bound · LOCAL_CAPTURE_UNATTESTED",
        "tone": "ok"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "Evidence sufficiency comes first",
        "body": "Before asking whether a rule passed, Rule Ledger asks whether the supplied evidence makes any verdict admissible. NOT_EVIDENCED is neither pass nor fail: it means only that the capture lacks sufficient evidence, and it is never treated as proof of non-action."
      },
      {
        "title": "Deterministic TypeScript owns every verdict",
        "body": "GPT-5.6 only proposes semantics, and its output is treated as untrusted data. Deterministic code checks that every exact command, conditional path, polarity, and trigger is entailed by the cited quote. An unknown source anchor, a refusal, malformed semantics, or a timeout fails closed. The model never owns a ledger state, instruction discovery, or a hash."
      },
      {
        "title": "Four honest states, plus a human lane",
        "body": "Results are SUPPORTED, CONTRADICTED, NOT_EVIDENCED, or NOT_APPLICABLE. Subjective, unbounded, or non-observable instructions are declined and routed to human review rather than forced into a mechanical pass or fail."
      },
      {
        "title": "Hash-bound, keyless, recorded-case-only",
        "body": "Every audit ends in a canonical SHA-256-bound JSON export labeled LOCAL_CAPTURE_UNATTESTED. The public demo exposes exactly two disclosed synthetic fixtures with no upload, no key, and no captured-command execution. Hashes bind the supplied bytes; they do not certify compliance or authenticate a trace."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/codex-rule-ledger",
      "primary": true
    },
    {
      "label": "Demo video",
      "url": "https://youtu.be/7zJCkww6TaE",
      "primary": true
    },
    {
      "label": "Try it live",
      "url": "https://codex-rule-ledger.vercel.app",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede for OpenAI Build Week 2026 (Developer Tools).",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=codex-rule-ledger",
    "fallbackHref": "/connect?topic=implementation&work=codex-rule-ledger"
  }
};

export default showcase;
