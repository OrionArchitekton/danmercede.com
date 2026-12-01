import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "standing-questions",
  "routePath": "/works/standing-questions/",
  "title": "Standing Questions",
  "category": "Agent Project",
  "classification": "hackathon-prototype",
  "classificationLabel": "Hackathon prototype (non-client)",
  "tagline": "Ask the live firehose once. Get a chart that keeps watching, and reopens itself when reality changes.",
  "description": "Ask the Bluesky firehose a question once and get a living chart instead of a paragraph; pin it, and a scheduled agent keeps re-evaluating, reopening the thread in a public feed with a visual before/after delta card when the picture materially changes. Every turn runs as a durable Trigger.dev chat.agent() session, and the model never touches the database: it emits a JSON plan that a deterministic SQL gate validates before anything executes (single SELECT, allowlisted tables, re-validated at pin time and in the re-eval cron). 59 unit tests, with the honest limit stated up front: ingest is a sampled stream, a bounded 25 second Jetstream capture every 5 minutes, not the full firehose. Built for the ClickHouse and Trigger.dev Virtual Summer Hackathon 2026.",
  "metaDescription": "Turn one natural-language question about a live data stream into a living chart: a durable agent re-evaluates on a schedule and reopens the thread with a visual before/after when a deterministic delta fires. MIT.",
  "canonical": "https://www.danmercede.com/works/standing-questions/",
  "repoUrl": "https://github.com/OrionArchitekton/standing-questions",
  "license": "MIT",
  "date": "2026-07-19",
  "stack": "TypeScript / Trigger.dev / ClickHouse / MIT",
  "provenanceNote": "Solo hackathon prototype built by Dan Mercede to test a specific reliability or governance mechanism. Not a commissioned client engagement.",
  "hasRecordedDemo": false,
  "credibility": "Open source (MIT) · TypeScript · 59 unit tests plus 3 live-proof tests, all green · ClickHouse x Trigger.dev Summer Hackathon 2026.",
  "notice": "Source and architecture specimen. No public live query instance is currently running; review the repository, SQL gate tests, or 3-minute demo video below.",
  "problem": {
    "heading": "The problem",
    "body": "If you watch a live data stream, you re-run the same question over and over and re-read paragraphs just to notice when something moved. You do not want another wall of text. You want to know when to look and when to act."
  },
  "whatItDoes": {
    "heading": "What Standing Questions does",
    "body": "Standing Questions turns one natural-language question about a live stream into a rendered chart with a one-line verdict, never a paragraph. Pin it and a durable Trigger.dev agent re-evaluates it on a schedule against fresh data. When a deterministic delta rule fires, the agent reopens the thread with a visual before-and-after card instead of making you re-check. The model never touches the database: it emits a JSON plan that a deterministic SQL gate validates (a single SELECT over allowlisted tables) before anything runs."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/standing-questions",
    "secondaryLabel": "Watch the demo (3 min)",
    "secondaryUrl": "https://youtu.be/2oMPTFokXws"
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "Node with a ClickHouse and Trigger.dev setup via environment secrets. The unit tests run with no external services and no API keys.",
    "blocks": [
      {
        "title": "Clone and install",
        "command": "git clone https://github.com/OrionArchitekton/standing-questions\ncd standing-questions\nnpm install"
      },
      {
        "title": "Run the app",
        "note": "Ask a question, get a gated chart with a one-line verdict.",
        "command": "npm run dev"
      },
      {
        "title": "Run the unit tests",
        "note": "No API keys, no database required.",
        "command": "npx vitest run"
      },
      {
        "title": "Run the durable tasks locally",
        "command": "npx trigger.dev@4.5.4 dev"
      }
    ]
  },
  "commands": [
    {
      "name": "npm run dev",
      "description": "The app: ask a natural-language question, get a rendered chart with a one-line verdict, and pin it as a standing question."
    },
    {
      "name": "npx vitest run",
      "description": "59 unit tests across question compilation, the SQL gate, chart geometry, delta snapshots, plan evaluation, verdicts, rate limiting, and the OLAP join."
    },
    {
      "name": "npx trigger.dev dev",
      "description": "Runs the durable agent locally: scheduled ingest and re-evaluation tasks, plus the chat run that opens and reopens a thread."
    },
    {
      "name": "live-proof tests",
      "description": "Three end-to-end tests against a real model, real ClickHouse, and the real firehose: an allow-path check, an ingest check, and a re-evaluation check."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "How it works",
    "intro": "One question becomes a plan, a gate, a chart, and a standing watch. The model proposes; a deterministic gate disposes.",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. Ask once, in natural language"
      },
      {
        "kind": "command",
        "text": "How many posts per hour over the last 24 hours?"
      },
      {
        "kind": "output",
        "text": "Plan: bucket hourly counts as a single SELECT over allowlisted tables",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. A deterministic SQL gate validates the plan before it runs"
      },
      {
        "kind": "output",
        "text": "Gate: single SELECT ok · allowlisted tables ok · no writes ok",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. You get a chart and a one-line verdict, not a paragraph"
      },
      {
        "kind": "output",
        "text": "Chart rendered · Verdict: hourly volume is climbing",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 4. Pin it. A durable agent re-evaluates on a schedule"
      },
      {
        "kind": "output",
        "text": "Standing question pinned · re-evaluates on Trigger.dev"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 5. When a deterministic delta fires, the thread reopens itself"
      },
      {
        "kind": "output",
        "text": "Delta fired · reopened with a before-and-after card",
        "tone": "ok"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "A chart, not a paragraph",
        "body": "Every answer is a rendered chart plus a single-line verdict. You read the picture, not a wall of prose, so you can tell at a glance whether anything moved."
      },
      {
        "title": "The model never touches the database",
        "body": "The language model only emits a JSON plan. A deterministic SQL gate validates it, a single SELECT over allowlisted tables with no writes, before anything executes. The model proposes; the gate disposes."
      },
      {
        "title": "Standing, not one-shot",
        "body": "Pin a question and a durable Trigger.dev agent re-evaluates it on a schedule against fresh data. It survives restarts and keeps watching for as long as the question matters, not just once."
      },
      {
        "title": "It reopens itself only when it matters",
        "body": "Re-evaluation does not spam you. A deterministic delta rule decides when the picture has materially changed, and only then does the agent reopen the thread with a visual before-and-after card."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/standing-questions",
      "primary": true
    },
    {
      "label": "Demo video (3 min)",
      "url": "https://youtu.be/2oMPTFokXws",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede for the ClickHouse x Trigger.dev Virtual Summer Hackathon 2026.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=standing-questions",
    "fallbackHref": "/connect?topic=implementation&work=standing-questions"
  }
};

export default showcase;
