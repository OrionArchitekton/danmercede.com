import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "algorithm-reviews",
  "routePath": "/works/algorithm-reviews/",
  "title": "algorithm.reviews",
  "category": "Agent Project",
  "classification": "hackathon-prototype",
  "classificationLabel": "Hackathon prototype (non-client)",
  "tagline": "An algorithm that reviews, and whose reviewing is itself reviewable.",
  "description": "The Agent Trust Layer, a governed review agent that fans out across the live web, decides which sources are admissible (fail-closed), forms a verdict grounded only in admitted evidence, and ships a signed, verifiable review receipt: per-claim confidence, timestamped citations, dissent, and an ECDSA signature anyone can check. Built at the DeveloperWeek New York 2026 Hackathon.",
  "metaDescription": "A governed agent that reviews a claim, a listicle, or a URL against the live web, admits sources fail-closed, and ships a signed review receipt anyone can independently verify with an ECDSA P-256 signature. MIT.",
  "canonical": "https://www.danmercede.com/works/algorithm-reviews/",
  "repoUrl": "https://github.com/OrionArchitekton/algorithm-reviews",
  "license": "MIT",
  "date": "2026-06-06",
  "stack": "TypeScript / Vitest / Static Analyzer / MIT",
  "provenanceNote": "Solo hackathon prototype built by Dan Mercede to test a specific reliability or governance mechanism. Not a commissioned client engagement.",
  "interactiveDemo": {
    "label": "Launch Interactive Demo",
    "url": "https://algorithm-reviews.vercel.app"
  },
  "hasRecordedDemo": false,
  "credibility": "Open source (MIT) · TypeScript · 19 Vitest tests, all green · Built for DeveloperWeek New York 2026.",
  "problem": {
    "heading": "The problem",
    "body": "AI answers and online reviews are unauditable. You cannot tell a grounded verdict from a hallucinated one, sources are stale or fabricated, and the AI fact-checkers are themselves black boxes. Buyers, journalists, compliance, and due-diligence teams need a verdict they can defend: a citation trail and a timestamp, not a vibe."
  },
  "whatItDoes": {
    "heading": "What algorithm.reviews does",
    "body": "Paste a claim, a \"best X of 2026\" listicle, a vendor pitch, or a URL. A governed agent fans out across the live web, decides which sources are admissible (fail-closed) while you watch every admit and reject decision stream in real time, forms a verdict grounded only in admitted evidence, and ships a signed review receipt: verdict, per-claim confidence, timestamped citations, dissent, and an ECDSA P-256 signature anyone can check. No admissible evidence resolves to \"unverifiable\", never \"false\"."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/algorithm-reviews",
    "secondaryLabel": "Watch the demo",
    "secondaryUrl": "https://youtu.be/LTc_OkIlrck"
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "Everything runs keyless by default: no API key required. The offline demo fixtures make no external calls, so they cannot rate-limit or 500. Node with npm.",
    "blocks": [
      {
        "title": "Clone and install",
        "command": "git clone https://github.com/OrionArchitekton/algorithm-reviews\ncd algorithm-reviews\nnpm install"
      },
      {
        "title": "Run the app",
        "note": "Without a key it only shows the flow: the verdict is a fixed sample, not a check. For a real check, copy .env.example to .env.local and add a model key.",
        "command": "npm run dev   # http://localhost:3000"
      },
      {
        "title": "Zero-setup demo fixtures",
        "note": "Deterministic offline runs: no keys, no live web, no rate limits.",
        "command": "open http://localhost:3000/demo/claude-context"
      },
      {
        "title": "Run the tests",
        "note": "No API keys required.",
        "command": "npx vitest run"
      }
    ]
  },
  "commands": [
    {
      "name": "npm run dev",
      "description": "The app: paste a claim, a listicle, a pitch, or a URL, watch source admission stream in real time, and get a signed review receipt with a verdict and per-claim confidence."
    },
    {
      "name": "/demo fixtures",
      "description": "Deterministic offline runs that make zero external calls and cannot rate-limit or 500: /demo/claude-context, /demo/nimble-best, /demo/link-rot."
    },
    {
      "name": "/api/pubkey",
      "description": "Returns the ECDSA P-256 public key as a JWK so anyone can independently verify a review receipt signature without trusting the server."
    },
    {
      "name": "npx vitest run",
      "description": "19 tests across the governance policy (stale-but-high-authority override, fail-closed on no admitted content), receipt canonicalization and signing, tamper detection, and the UI reducer."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "How it works",
    "intro": "One claim becomes a fan-out, a fail-closed admission gate, a grounded verdict, and a signed receipt. The model proposes evidence; the governance layer disposes.",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. Ask once: a claim, a listicle, a pitch, or a URL"
      },
      {
        "kind": "command",
        "text": "Review: \"the best open-source vector database of 2026\""
      },
      {
        "kind": "output",
        "text": "Plan: fan out across the live web, bounded by hard caps",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Source admission is fail-closed, and you watch every decision"
      },
      {
        "kind": "output",
        "text": "admit  primary docs · reputable, dated, on-topic",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": "reject stale mirror · superseded, off-topic",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. The verdict is grounded only in admitted evidence"
      },
      {
        "kind": "output",
        "text": "Verdict formed · per-claim confidence · dissent recorded",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": "No admissible evidence resolves to \"unverifiable\", never \"false\"",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 4. It ships a signed review receipt anyone can verify"
      },
      {
        "kind": "output",
        "text": "Receipt signed · ECDSA P-256 · timestamped citations",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 5. Verify the signature against the public key, no server trust"
      },
      {
        "kind": "command",
        "text": "curl /api/pubkey   # ECDSA P-256 JWK"
      },
      {
        "kind": "output",
        "text": "Tamper the receipt by one byte and verification fails",
        "tone": "muted"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "A signed receipt, not a vibe",
        "body": "Every review ships as a receipt: verdict, per-claim confidence, timestamped citations, and dissent, sealed with an ECDSA P-256 signature. Anyone can verify it against the published public key, and one changed byte makes verification fail. The review is itself reviewable."
      },
      {
        "title": "Fail-closed source admission",
        "body": "Sources are admitted, not assumed. A glass-box policy decides which evidence is admissible while you watch every admit and reject stream in real time. When nothing clears the bar, the verdict fails closed to \"unverifiable\" instead of manufacturing a false confidence."
      },
      {
        "title": "Grounded only in what was admitted",
        "body": "The verdict is formed strictly from admitted evidence, with confidence assigned per claim and dissent kept on the record. Policy nuance is honored too: a stale but high-authority source can still override, so the check reflects real trust, not a naive freshness heuristic."
      },
      {
        "title": "Bounded and governed by construction",
        "body": "The agent runs under hard caps in code (at most three claims, two queries per claim, eight extracts, concurrency of two), so a review is bounded, reproducible, and cheap to audit. A two-plane architecture keeps the reasoning separate from the enforcement."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/algorithm-reviews",
      "primary": true
    },
    {
      "label": "Watch the demo",
      "url": "https://youtu.be/LTc_OkIlrck",
      "primary": true
    },
    {
      "label": "Try it live",
      "url": "https://algorithm-reviews.vercel.app",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede for the DeveloperWeek New York 2026 Hackathon.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=algorithm-reviews",
    "fallbackHref": "/connect?topic=implementation&work=algorithm-reviews"
  }
};

export default showcase;
