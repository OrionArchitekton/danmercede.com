import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "engram",
  "routePath": "/works/engram/",
  "title": "Engram",
  "category": "Agent Project",
  "classification": "hackathon-prototype",
  "classificationLabel": "Hackathon prototype (non-client)",
  "tagline": "A memory engine for AI agents: typed memories, budget-bounded recall, timely forgetting, and contradiction adjudication.",
  "description": "A memory engine for AI agents: typed memories with LLM-scored importance, recall greedily packed under a hard token budget, Ebbinghaus-style forgetting that retires stale memories without deleting them, and contradiction adjudication that supersedes old facts with an audit pointer. Pure TypeScript engine with 67 unit tests, an MCP server so any agent can adopt it as a memory backend, deployed on Alibaba Cloud Function Compute with Qwen Cloud models end to end. Built for the Qwen Cloud Global AI Hackathon (Track 1: MemoryAgent).",
  "metaDescription": "A memory engine for AI agents: typed memories, budget-bounded recall under a hard token budget, timely forgetting, and contradiction adjudication. An MCP server any agent can adopt as its long-term memory backend. MIT.",
  "canonical": "https://www.danmercede.com/works/engram/",
  "repoUrl": "https://github.com/OrionArchitekton/engram",
  "license": "MIT",
  "date": "2026-07-10",
  "stack": "TypeScript / MCP Server / 67 Tests / MIT",
  "provenanceNote": "Solo hackathon prototype built by Dan Mercede to test a specific reliability or governance mechanism. Not a commissioned client engagement.",
  "hasRecordedDemo": false,
  "credibility": "Open source (MIT) · TypeScript · 67 unit tests across 6 files, all green · submitted to the Qwen Cloud Global AI Hackathon 2026 (Track 1: MemoryAgent).",
  "notice": "Example only. No hosted instance of Engram is running: the hackathon demo has been shut down. The code, tests and demo video are public, and you can run it yourself with your own Qwen Cloud key.",
  "problem": {
    "heading": "The problem",
    "body": "Agents forget everything between sessions, or paper over it by stuffing the whole chat history into context. Cost then grows without bound, stale facts linger, and contradictory facts coexist silently. Engram treats memory as an engineering problem in the three parts most memory demos skip: selection (what is worth recalling this turn under a hard token budget), forgetting (what should stop being recalled, and when), and truth maintenance (what happens when new information conflicts with old)."
  },
  "whatItDoes": {
    "heading": "What Engram does",
    "body": "Engram stores typed memories (preference, fact, skill, episode), each with its own decay half-life, and an LLM scores importance at write time so low scorers are observed but never stored. Recall ranks active memories by a blend of embedding similarity, retention, importance, and access frequency, then greedily packs them under a hard token budget. Forgetting is Ebbinghaus-style: below a retention floor a memory is marked decayed, excluded from recall but never deleted, so the audit trail survives. When new information conflicts with old, the nearest active memories are adjudicated with strict JSON and fail-safe parsing that never supersedes on a parse error. A live memory board surfaces every engine decision, and the same engine is exposed over the Model Context Protocol as a memory backend any agent can adopt."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/engram",
    "secondaryLabel": "Watch the demo",
    "secondaryUrl": "https://youtu.be/MWBz4cQEByc"
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "Engram is an MCP server: point any MCP-capable agent at it and get a long-term memory backend instead of dumping raw history into context. Node with pnpm; the unit tests run with no network and no API key.",
    "blocks": [
      {
        "title": "Clone and install",
        "command": "git clone https://github.com/OrionArchitekton/engram\ncd engram\npnpm install"
      },
      {
        "title": "Add your Qwen Cloud key",
        "note": "Copy the example env and set your DashScope key.",
        "command": "cp .env.example .env.local"
      },
      {
        "title": "Run the memory board",
        "note": "Watch every engine decision live: recalled, stored, not stored, superseded, decayed.",
        "command": "pnpm dev   # http://localhost:3000"
      },
      {
        "title": "Adopt it as a memory backend",
        "note": "Run the MCP server over stdio and point any MCP-capable agent at it.",
        "command": "pnpm mcp"
      },
      {
        "title": "Run the unit tests",
        "note": "67 tests, no network, no API key.",
        "command": "pnpm test"
      }
    ]
  },
  "commands": [
    {
      "name": "pnpm dev",
      "description": "The memory board: write memories, run recall under a budget, and watch every engine decision (recalled, stored, not stored with score, superseded, decayed)."
    },
    {
      "name": "pnpm mcp",
      "description": "Runs the MCP server over stdio, exposing engram_remember, engram_recall, and engram_list so any MCP-capable agent can adopt Engram as its long-term memory backend."
    },
    {
      "name": "pnpm test",
      "description": "67 unit tests across 6 files: the Qwen client, retrieval, consolidation, the store, the MCP tools, and contradiction handling, with zero network calls."
    },
    {
      "name": "engram_remember / engram_recall / engram_list",
      "description": "The three MCP tools an adopting agent calls: write a typed memory, recall the best memories packed under a hard token budget, and list what is currently retained."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "How it works",
    "intro": "Every write, recall, forget, and conflict is an engine decision you can see. The model scores and adjudicates; deterministic rules pack the budget and gate the outcome.",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. Write a memory. An LLM scores importance at write time"
      },
      {
        "kind": "command",
        "text": "remember(\"I prefer dark mode\", type=preference)"
      },
      {
        "kind": "output",
        "text": "Stored · type preference · importance above the floor",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Low-importance chatter is observed but never stored"
      },
      {
        "kind": "output",
        "text": "Not stored · importance below the floor",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. Recall packs the best memories under a hard token budget"
      },
      {
        "kind": "output",
        "text": "Recall · ranked by similarity, retention, importance, access",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "Packed under the 800-token budget · budget never exceeded",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 4. Old memories decay. Below the floor they stop being recalled"
      },
      {
        "kind": "output",
        "text": "Decayed · excluded from recall, never deleted",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 5. A new fact that conflicts with an old one is adjudicated"
      },
      {
        "kind": "output",
        "text": "Contradiction · prior memory superseded, pointer kept",
        "tone": "ok"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "Memory as an engineering problem",
        "body": "Most memory demos stop at storing and fetching text. Engram takes on the three parts they skip: selection under a hard budget, timely forgetting, and truth maintenance when facts conflict. Those are the parts that decide whether an agent stays cheap, current, and consistent over time."
      },
      {
        "title": "Budget-bounded recall",
        "body": "Active memories are ranked by a blend of embedding similarity, retention, importance, and access frequency, then greedily packed under a hard token budget. The packer provably never exceeds the budget, which is property-tested rather than asserted, so recall cost has a ceiling instead of growing with history."
      },
      {
        "title": "Timely forgetting, never deletion",
        "body": "Retention decays Ebbinghaus-style. Below a floor a memory is marked decayed and drops out of recall, but it is never deleted, so the audit trail of what the agent once knew survives. Forgetting here means stops being recalled, not lost."
      },
      {
        "title": "Contradiction adjudication, fail-safe",
        "body": "When new information conflicts with old, the nearest active memories are adjudicated with strict JSON at temperature zero. The parser is fail-safe: on a parse error it never supersedes an existing memory. Conflicts resolve to a superseded marker with a pointer to the replacement, not a silent overwrite."
      },
      {
        "title": "Adopt it as a memory backend over MCP",
        "body": "The same engine is exposed over the Model Context Protocol. Any MCP-capable agent points at the Engram server and gets engram_remember, engram_recall, and engram_list, with budget-bounded recall, decay, and contradiction handling included, instead of dumping raw history into its context window."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/engram",
      "primary": true
    },
    {
      "label": "Demo video",
      "url": "https://youtu.be/MWBz4cQEByc",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede. Submitted to the Qwen Cloud Global AI Hackathon 2026 (Track 1: MemoryAgent).",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=engram",
    "fallbackHref": "/connect?topic=implementation&work=engram"
  }
};

export default showcase;
