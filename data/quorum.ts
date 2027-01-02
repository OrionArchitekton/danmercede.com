import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "quorum",
  "routePath": "/works/quorum/",
  "title": "Quorum",
  "category": "Agent Project",
  "classification": "hackathon-prototype",
  "classificationLabel": "Hackathon prototype (non-client)",
  "tagline": "The decision memory for your Slack workspace.",
  "description": "Decision-memory agent for Slack, detects when a thread reaches a decision, drafts a structured Decision Record, waits for human approval, files it to a canonical Decision Log, and answers 'what did we decide about X?' with sourced, permalink-cited replies. Built for the Slack Agent Builder Challenge.",
  "metaDescription": "Capture the decisions your team makes in Slack threads as structured, human-approved records, file them to a canonical Decision Log, and answer \"what did we decide about X?\" with permalink-cited replies. MIT.",
  "canonical": "https://www.danmercede.com/works/quorum/",
  "repoUrl": "https://github.com/OrionArchitekton/quorum-slack-agent",
  "license": "MIT",
  "date": "2026-06-06",
  "stack": "TypeScript / Slack Agent / Decision Log / MIT",
  "provenanceNote": "Solo hackathon prototype built by Dan Mercede to test a specific reliability or governance mechanism. Not a commissioned client engagement.",
  "interactiveDemo": {
    "label": "Launch Interactive Demo",
    "url": "https://quorum-slack-agent.vercel.app"
  },
  "hasRecordedDemo": false,
  "credibility": "Open source (MIT) · TypeScript · 19 unit + 2 integration tests, all green · Slack Agent Builder Challenge 2026.",
  "problem": {
    "heading": "The problem",
    "body": "Teams make real decisions in Slack threads, then lose them. Existing tools summarize conversations, but none capture durable decision provenance: what was decided, why, who owns it, and what it supersedes, in a form you can retrieve weeks later. So the same questions get re-litigated and nobody can point to the thread where it was settled."
  },
  "whatItDoes": {
    "heading": "What Quorum does",
    "body": "A person marks a thread with the Capture decision shortcut; Quorum drafts a structured Decision Record and waits for a human to Approve, Edit, or Discard it. Capture is human-triggered by default, and proactive auto-detection is opt-in and off by default, so nothing is filed without a person in the loop. Approved records go to a canonical Decision Log (a Slack Canvas plus a #decision-log channel), and asking \"what did we decide about X?\" returns sourced, permalink-cited replies drawn from fresh context."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/quorum-slack-agent",
    "secondaryLabel": "View live deploy",
    "secondaryUrl": "https://quorum-slack-agent.vercel.app"
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "Node and pnpm. The whole agent runs offline with deterministic canned data and no API keys, so you can exercise the full flow without a Slack workspace.",
    "blocks": [
      {
        "title": "Clone and install",
        "command": "git clone https://github.com/OrionArchitekton/quorum-slack-agent\ncd quorum-slack-agent\npnpm install"
      },
      {
        "title": "Run the agent offline (keyless)",
        "note": "Deterministic canned data, no API keys.",
        "command": "cp .env.sample apps/web/.env.local\nQUORUM_FAKE_LLM=1 pnpm dev"
      },
      {
        "title": "Run the unit tests",
        "note": "No API keys, no Slack workspace required.",
        "command": "pnpm test"
      },
      {
        "title": "Run the integration tests",
        "note": "Durable workflow pause and resume.",
        "command": "pnpm test:int"
      }
    ]
  },
  "commands": [
    {
      "name": "📌 Capture decision",
      "description": "Human-triggered message shortcut on any thread: drafts a structured Decision Record for a person to Approve, Edit, or Discard. Proactive auto-detection is opt-in via QUORUM_NUDGE_CHANNELS and off by default."
    },
    {
      "name": "@Quorum / /decisions",
      "description": "Ask \"what did we decide about X?\" and get sourced, permalink-cited replies, drawn from the Real-Time Search API first and the hosted Slack MCP server second."
    },
    {
      "name": "QUORUM_FAKE_LLM=1 pnpm dev",
      "description": "Runs the whole agent offline with deterministic canned data and no API keys, so the capture, approval, and Q&A flow reproduces on your machine."
    },
    {
      "name": "pnpm test",
      "description": "19 unit tests across the Decision Record schema, the capture and approval flow, the Decision Log writer, and the retrieval and citation path."
    },
    {
      "name": "pnpm test:int",
      "description": "2 integration tests: the durable approval workflow genuinely suspends on the human-approval hook and resumes, verified against the runtime event log."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "How it works",
    "intro": "A decision moves from a Slack thread to a durable, cited record in five steps. A human is in the loop at capture and at approval; nothing is filed silently.",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. A person marks a thread with the Capture decision shortcut"
      },
      {
        "kind": "output",
        "text": "Capture is human-triggered by default; auto-detection is opt-in, off by default.",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Quorum drafts a structured Decision Record"
      },
      {
        "kind": "output",
        "text": "Decision, rationale, owner, and what it supersedes, as a typed schema.",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. It waits for a human to Approve, Edit, or Discard"
      },
      {
        "kind": "output",
        "text": "A durable workflow suspends up to 7 days at zero compute while it waits.",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 4. The approved record files to a canonical Decision Log"
      },
      {
        "kind": "output",
        "text": "A Slack Canvas plus a #decision-log channel, written via the Slack Bot Web API.",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 5. Ask \"what did we decide about X?\" anytime"
      },
      {
        "kind": "output",
        "text": "Sourced, permalink-cited replies from fresh context.",
        "tone": "ok"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "Provenance, not another summary",
        "body": "Other Slack tools summarize a conversation. Quorum captures durable provenance: what was decided, why, who owns it, and what it supersedes, as a structured record you can retrieve and cite long after the thread scrolls away."
      },
      {
        "title": "A human is always in the loop",
        "body": "Capture is human-triggered by default and every record waits for a person to Approve, Edit, or Discard before it is filed. Proactive auto-detection is opt-in and off by default, so the agent never files a decision on its own."
      },
      {
        "title": "Durable approval at zero compute",
        "body": "The approval step runs on a durable Vercel Workflow that suspends up to seven days at zero compute and survives restarts, so a decision can wait for the right reviewer without holding a process open or timing out."
      },
      {
        "title": "Built on the Slack agent stack",
        "body": "Three required Slack technologies, each load-bearing: the Slack AI agent runtime, the hosted Slack MCP server, and the Real-Time Search API. Answers are permalink-cited. Search uses the permissions of one configured account, not of each asker, so connect one that sees only what everybody may see."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/quorum-slack-agent",
      "primary": true
    },
    {
      "label": "Live deploy / health",
      "url": "https://quorum-slack-agent.vercel.app",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede for the Slack Agent Builder Challenge 2026 (New Slack Agent track).",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=quorum",
    "fallbackHref": "/connect?topic=implementation&work=quorum"
  }
};

export default showcase;
