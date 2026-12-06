import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "orion-browser",
  "routePath": "/works/orion-browser/",
  "title": "orion-browser",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT public release of internal system)",
  "tagline": "Signed-in browsers your agents can take turns owning.",
  "description": "A local Chrome pool for cooperative AI agents. Each identity gets a persistent profile and virtual screen; each agent leases a browser, connects its existing CDP driver, and releases it when finished. CLI and MCP tools coordinate ownership and session handoff on a trusted Linux host.",
  "metaDescription": "A local Chrome pool for cooperative AI agents: persistent profiles, independent virtual screens, exclusive leases, and CDP endpoints for your existing browser driver.",
  "canonical": "https://www.danmercede.com/works/orion-browser/",
  "repoUrl": "https://github.com/OrionArchitekton/orion-browser-oss",
  "license": "MIT",
  "date": "2026-10-12",
  "stack": "Python 3.11+ / Chrome CDP / systemd / MIT",
  "provenanceNote": "Public MIT package (orion-browser-oss) extracted from Dan Mercede's internal agent browser pool. Independently authored; not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "MIT licensed · Linux + systemd · Persistent profiles · CLI + MCP",
  "problem": {
    "heading": "One browser. Too many hands.",
    "body": "Two agents share a signed-in browser. One changes the tab while the other fills a form. Focus moves, identity gets mixed up, and the operator has to untangle the work."
  },
  "whatItDoes": {
    "heading": "Give the browser an owner.",
    "body": "orion-browser runs one headful Chrome per configured identity, on an independent virtual screen. Each agent leases a browser, connects its existing driver to the returned DevTools endpoint, renews during long work, and releases when finished. Sign-in state stays in the profile across clean restarts."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/orion-browser-oss",
    "secondaryLabel": "Read the setup guide",
    "secondaryUrl": "https://www.danmercede.com/guides/multi-agent-browser-pool"
  },
  "recordedDemo": {
    "slug": "orion-browser",
    "title": "Watch browser ownership in one minute",
    "posterSrc": "/works/orion-browser/media/orion-browser-demo.jpg",
    "videoSrc": "/works/orion-browser/media/orion-browser-demo.mp4",
    "captionsSrc": "/works/orion-browser/media/orion-browser-demo.vtt",
    "disclosure": "59.6 seconds, narrated by Dan. An edited walkthrough of v0.1.0 using real Chrome captures, scripted workers and fictional accounts.",
    "transcript": "Two AI agents can have separate conversations and still fight over the same browser. What did I do? I built a browser pool to give each identity its own profile and one owner at a time. Here, two scripted workers use fictional accounts. Each has its own Chrome profile and screen. Both save a different note. Now watch. A third worker asks for Studio browser. It gets BUSY. Well, the current worker keeps its page. So what happens next? After a clean release, the next worker starts a new session. The old connection is done. It stops working. But the identity and saved note are all still there. This is an open source MIT license, and it runs on Linux or WSL. So it works with your existing browser driver. There's also a guide and a source that are linked below. Go ahead and give it a try with two browsers, and make sure you tell me what you think and feel free to contribute. Thank you.",
    "publishedVideo": null
  },
  "quickstart": {
    "heading": "Start with two identities",
    "intro": "Requires Linux with a systemd user instance, Python 3.11+, Google Chrome stable, TigerVNC, noVNC, websockify, xdotool, and xwd. The guide covers prerequisites and operator sign-in.",
    "blocks": [
      {
        "title": "Install from PyPI (v0.1.1)",
        "note": "Installs orion-browser and orion-browser-mcp from the orion-browser-oss package",
        "command": "uv tool install orion-browser-oss==0.1.1\n# or: pipx install orion-browser-oss==0.1.1"
      },
      {
        "title": "Prepare the pool",
        "command": "mkdir -p ~/.config/orion-browser\ncfg=~/.config/orion-browser/config.toml\nif [ ! -e \"$cfg\" ]; then\n  curl -fsSL https://raw.githubusercontent.com/OrionArchitekton/orion-browser-oss/v0.1.1/config.example.toml -o \"$cfg.tmp\" \\\n    && mv \"$cfg.tmp\" \"$cfg\"\nfi  # then edit the browsers in it\norion-browser setup"
      },
      {
        "title": "Lease, connect, release",
        "note": "Use the returned endpoint with your CDP driver",
        "command": "orion-browser --json lease anon --holder agent-42\n# Connect your driver to data.endpoint.\n# Complete the task, renewing the lease during long work.\norion-browser --json release anon --holder agent-42"
      },
      {
        "title": "Run the MCP server",
        "note": "Stdio MCP server, run straight from PyPI with uvx",
        "command": "uvx --from orion-browser-oss==0.1.1 orion-browser-mcp\n# Installed with uv tool or pipx? Run: orion-browser-mcp\n# Stdio server; set a tool timeout of at least 1000 s.\n# MCP Registry name: io.github.OrionArchitekton/orion-browser-oss"
      },
      {
        "title": "Install in Gemini CLI",
        "note": "Installs extension manifest directly from v0.1.1 tag",
        "command": "gemini extensions install https://github.com/OrionArchitekton/orion-browser-oss --ref v0.1.1"
      }
    ]
  },
  "commands": [
    {
      "name": "setup",
      "description": "Check host dependencies and prepare owner-only state and profile directories."
    },
    {
      "name": "status",
      "description": "Read browser state, holder, and expiry. It does not hand out an endpoint."
    },
    {
      "name": "lease",
      "description": "Acquire or renew a browser lease and receive its DevTools endpoint."
    },
    {
      "name": "release",
      "description": "Close the session and give back the lease while keeping the profile."
    },
    {
      "name": "view",
      "description": "Open an operator watch view, or request an interactive link as the holder."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "Two holders, one identity",
    "intro": "Illustrative command flow. A different identity can run in parallel; the same identity has one lease holder.",
    "lines": [
      {
        "kind": "command",
        "text": "orion-browser --json lease work --holder agent-a"
      },
      {
        "kind": "comment",
        "text": "Agent A receives the session endpoint and expiry."
      },
      {
        "kind": "command",
        "text": "orion-browser --json lease work --holder agent-b"
      },
      {
        "kind": "output",
        "text": "BUSY: agent-a holds the unexpired lease",
        "tone": "fail"
      },
      {
        "kind": "command",
        "text": "orion-browser --json lease anon --holder agent-b"
      },
      {
        "kind": "comment",
        "text": "Agent B can work independently in the anonymous browser."
      },
      {
        "kind": "command",
        "text": "orion-browser --json release work --holder agent-a"
      },
      {
        "kind": "comment",
        "text": "The pool closes Chrome and verifies shutdown before freeing the lease."
      }
    ]
  },
  "differentiators": {
    "heading": "The useful boundaries",
    "points": [
      {
        "title": "Your driver, a leased browser",
        "body": "Keep agent-browser or Playwright. The pool manages leases and lifecycle; the driver attaches directly over CDP."
      },
      {
        "title": "Profiles persist. Sessions turn over.",
        "body": "A new holder after expiry gets a replacement Chrome session. The old session must be shown gone first. Expiry alone does not stop Chrome."
      },
      {
        "title": "MCP ownership is explicit",
        "body": "One MCP server process is one holder, including its subagents. Parallel workers need different browsers or distinct CLI holders."
      },
      {
        "title": "Coordination on a trusted host",
        "body": "This is not a sandbox or publishing approval layer. Local processes can bypass leases, and signed-in browsers carry real account authority. Read SECURITY.md before use."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/orion-browser-oss",
      "primary": true
    },
    {
      "label": "v0.1.1 release",
      "url": "https://github.com/OrionArchitekton/orion-browser-oss/releases/tag/v0.1.1",
      "primary": true
    },
    {
      "label": "Setup guide",
      "url": "https://www.danmercede.com/guides/multi-agent-browser-pool",
      "primary": true
    },
    {
      "label": "Security model",
      "url": "https://github.com/OrionArchitekton/orion-browser-oss/blob/main/SECURITY.md"
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede. Chrome and system dependencies are installed separately.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=orion-browser",
    "fallbackHref": "/connect?topic=implementation&work=orion-browser"
  }
};

export default showcase;
