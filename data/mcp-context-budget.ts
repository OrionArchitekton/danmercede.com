import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "mcp-context-budget",
  "routePath": "/works/mcp-context-budget/",
  "title": "mcp-context-budget",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT, non-client)",
  "tagline": "Measure and enforce MCP tool-surface budgets before your coding agent starts.",
  "description": "A local-first CLI that keeps your MCP tool surface from eating the agent context budget, it scans tool schemas and response fixtures for token bloat, selects the smallest relevant tool set for a given task, emits a budget lockfile, and fails CI when a config regresses. Self-contained: no external services, runs from a fresh clone against fixture data.",
  "metaDescription": "mcp-context-budget is a local-first, MIT-licensed CLI that measures the token budget each MCP server adds to your coding agent, selects a lean tool set, and fails CI when the tool surface exceeds budget.",
  "canonical": "https://www.danmercede.com/works/mcp-context-budget/",
  "repoUrl": "https://github.com/OrionArchitekton/mcp-context-budget",
  "license": "MIT",
  "date": "2026-06-18",
  "stack": "Python / MCP Static Analyzer / MIT",
  "provenanceNote": "Independently built open-source engineering tool by Dan Mercede. Not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "Open source (MIT) · Local-first · Dependency-free core · CI-enforceable.",
  "problem": {
    "heading": "The problem",
    "body": "MCP servers quietly inflate an agent's tool surface: many tools, thousands of tokens of schemas: bloating context, slowing runs, and raising cost before the agent does any real work, with no static way to see or cap it."
  },
  "whatItDoes": {
    "heading": "What it does",
    "body": "A local-first CLI that scans your MCP config, measures the token budget each server and tool adds, selects a lean task-relevant tool set, and enforces the budget in CI: failing the build when the surface exceeds budget. No runtime service, no proxy, nothing leaves your machine."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/mcp-context-budget",
    "secondaryLabel": "Read the v0.4.0 release notes",
    "secondaryUrl": "https://github.com/OrionArchitekton/mcp-context-budget/releases/tag/v0.4.0"
  },
  "recordedDemo": {
    "slug": "mcp-context-budget",
    "title": "Watch scan, select and enforce",
    "posterSrc": "/works/mcp-context-budget/media/mcp-context-budget-demo.jpg",
    "videoSrc": "/works/mcp-context-budget/media/mcp-context-budget-demo.mp4",
    "captionsSrc": "/works/mcp-context-budget/media/mcp-context-budget-demo.vtt",
    "disclosure": "Recorded CLI output from v0.4.0 using the bundled synthetic fixture and estimated schema tokens. Edited replay with synthetic narration based on Dan's voice. These counts are not a provider benchmark.",
    "transcript": "Your MCP tool list can crowd the context before an agent starts. This is MCP context budget, a local tool for measuring and enforcing that surface. I'm using the package's bundled synthetic fixture: five servers and one hundred twenty tools. These are estimated schema tokens, not a provider benchmark. For issue triage, select keeps five relevant tools under a six thousand token cap. The selected schemas total two thousand nine hundred thirty four estimated tokens. The selected lock passes. The original full catalog fails the same cap and returns a nonzero exit code, so CI can stop the regression. Install from PyPI, try the bundled demo, then scan your own tools. The source and quickstart are linked below.",
    "publishedVideo": null
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "Install from PyPI, from source, or run the Docker image. The core CLI has no external runtime dependency.",
    "blocks": [
      {
        "title": "Install from PyPI",
        "note": "Requires Python 3.11+",
        "command": "pip install mcp-context-budget"
      },
      {
        "title": "Install from source",
        "note": "Requires Python 3.11+",
        "command": "git clone https://github.com/OrionArchitekton/mcp-context-budget\ncd mcp-context-budget\npython3.11 -m venv .venv && . .venv/bin/activate\npip install -e '.[dev]'"
      },
      {
        "title": "Prove the spine (no config required)",
        "command": "mcp-context-budget demo \\\n  --task \"triage a GitHub issue and update one ticket\" \\\n  --max-tools 8 \\\n  --max-schema-tokens 6000 \\\n  --max-response-tokens 4000"
      },
      {
        "title": "Or run it via Docker",
        "command": "docker build -t mcp-context-budget:local .\ndocker run --rm mcp-context-budget:local demo \\\n  --task \"triage a GitHub issue\" \\\n  --max-tools 8 --max-schema-tokens 6000 --max-response-tokens 4000"
      }
    ]
  },
  "commands": [
    {
      "name": "scan",
      "description": "Estimate schema and response-token cost from an MCP config or tools/list fixture; emit a report and a lockfile."
    },
    {
      "name": "select",
      "description": "Pick a smaller task-relevant tool set with deterministic SQLite FTS5/BM25 ranking, under max-tools and max-schema-tokens."
    },
    {
      "name": "semantic-select",
      "description": "Rank tools by embedding similarity (deterministic fixture mode, or optional local Ollama) before applying the budget caps."
    },
    {
      "name": "check",
      "description": "Re-validate a lockfile against schema and response budgets: the CI gate that fails the build on a regression."
    },
    {
      "name": "compress-responses",
      "description": "Deterministically compress recorded response fixtures under a response budget, with before/after proof."
    },
    {
      "name": "config-apply",
      "description": "Turn a selected-tool lock into a safe local MCP config patch: dry-run by default, write requires --write and makes a backup."
    },
    {
      "name": "config-audit",
      "description": "Read-only hygiene check that flags plaintext secrets in MCP config files without ever printing the values."
    },
    {
      "name": "export",
      "description": "Export the budget result (e.g. SARIF) for code-scanning and CI surfacing."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "Demo",
    "intro": "A scan measures the surface, select trims it under budget, the result is written to a lockfile, and check fails the build when the surface regresses past the cap.",
    "lines": [
      {
        "kind": "comment",
        "text": "# Real run on 2026-11-14 (UTC): mcp-context-budget 0.4.0 from PyPI against the seven MCP reference servers at pinned versions:"
      },
      {
        "kind": "comment",
        "text": "#   everything 2.3.0, filesystem 2.3.0, memory 2.1.1, sequential-thinking 2.1.1 (npm)"
      },
      {
        "kind": "comment",
        "text": "#   git 2026.11.11, time 2026.11.11, fetch 2026.11.11 (PyPI)"
      },
      {
        "kind": "comment",
        "text": "# A separate live run, not the synthetic five-server fixture in the video above."
      },
      {
        "kind": "comment",
        "text": "# Config, locks and captured output: github.com/OrionArchitekton/mcp-context-budget-site/tree/main/demos/live-run"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 1. Measure the live tool surface of all seven servers"
      },
      {
        "kind": "command",
        "text": "mcp-context-budget scan --config mcp.json --allow-start \\"
      },
      {
        "kind": "command",
        "text": "  --start-timeout-seconds 20 --max-stdio-bytes 1048576 \\"
      },
      {
        "kind": "command",
        "text": "  --out scan.report.md --lock-out scan.lock.json"
      },
      {
        "kind": "output",
        "text": "... (server startup notices on stderr trimmed)",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "SCAN_SERVERS=7"
      },
      {
        "kind": "output",
        "text": "SCAN_TOOLS=60"
      },
      {
        "kind": "output",
        "text": "SCHEMA_TOKENS=11061"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Gate the full surface at a 4000-token cap"
      },
      {
        "kind": "command",
        "text": "mcp-context-budget check --lock scan.lock.json --max-schema-tokens 4000"
      },
      {
        "kind": "output",
        "text": "SELECTED_SCHEMA_TOKENS=11061"
      },
      {
        "kind": "output",
        "text": "BUDGET_STATUS=FAIL",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": "VIOLATION=selected_schema_tokens 11061 exceeds cap 4000"
      },
      {
        "kind": "comment",
        "text": "# exit code 1"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. Select a task-relevant tool set under the same cap"
      },
      {
        "kind": "command",
        "text": "mcp-context-budget select --config mcp.json --allow-start \\"
      },
      {
        "kind": "command",
        "text": "  --start-timeout-seconds 20 --max-stdio-bytes 1048576 \\"
      },
      {
        "kind": "command",
        "text": "  --task \"review the unstaged git diff and read the changed file\" \\"
      },
      {
        "kind": "command",
        "text": "  --max-tools 6 --max-schema-tokens 4000 --out-lock task.lock.json"
      },
      {
        "kind": "output",
        "text": "... (server startup notices on stderr trimmed)",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "SELECTED_TOOLS=6"
      },
      {
        "kind": "output",
        "text": "AFTER_SCHEMA_TOKENS=786"
      },
      {
        "kind": "output",
        "text": "SELECTED_TOOL=git/git_diff_unstaged"
      },
      {
        "kind": "output",
        "text": "SELECTED_TOOL=git/git_diff_staged"
      },
      {
        "kind": "output",
        "text": "SELECTED_TOOL=git/git_diff"
      },
      {
        "kind": "output",
        "text": "SELECTED_TOOL=filesystem/read_file"
      },
      {
        "kind": "output",
        "text": "SELECTED_TOOL=everything/trigger-list-changed"
      },
      {
        "kind": "output",
        "text": "SELECTED_TOOL=filesystem/read_media_file"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 4. The task lock passes the same gate"
      },
      {
        "kind": "command",
        "text": "mcp-context-budget check --lock task.lock.json --max-schema-tokens 4000"
      },
      {
        "kind": "output",
        "text": "SELECTED_SCHEMA_TOKENS=786"
      },
      {
        "kind": "output",
        "text": "BUDGET_STATUS=PASS",
        "tone": "ok"
      },
      {
        "kind": "comment",
        "text": "# exit code 0"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "Local-first",
        "body": "No runtime service, no proxy, no hosted dashboard. The CLI runs on your machine and nothing leaves it. Semantic ranking can optionally call a local Ollama: only when you explicitly ask for it."
      },
      {
        "title": "Dependency-free core",
        "body": "The core package ships with zero Python dependencies. It scans, measures, selects, and enforces using the standard library: easy to vendor, audit, and trust in a build pipeline."
      },
      {
        "title": "CI-enforceable",
        "body": "A lockfile plus a check command turns \"our context is bloated\" into a build gate. The check exits non-zero when the schema or response budget regresses, so the surface stops growing silently."
      },
      {
        "title": "Honest, never a false PASS",
        "body": "config-apply binds each lock to its config by fingerprint and reports PARTIAL (not a fake PASS) when a command-discovered server cannot be statically enforced. Secret audits redact values. A lock file keeps each server's start options as they are, so keep secrets out of them."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/mcp-context-budget",
      "primary": true
    },
    {
      "label": "PyPI package",
      "url": "https://pypi.org/project/mcp-context-budget/",
      "primary": true
    },
    {
      "label": "v0.4.0 release notes",
      "url": "https://github.com/OrionArchitekton/mcp-context-budget/releases/tag/v0.4.0",
      "primary": true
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
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=mcp-context-budget",
    "fallbackHref": "/connect?topic=implementation&work=mcp-context-budget"
  }
};

export default showcase;
