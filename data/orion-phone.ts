import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "orion-phone",
  "routePath": "/works/orion-phone/",
  "title": "orion-phone",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT public release of internal system)",
  "tagline": "Give your agent its own phone.",
  "description": "Android phones (emulators) that AI agents drive through an MCP server or a CLI: Claude Code, Codex, or any MCP client. An agent leases a phone, reads its screen as text, taps, types and opens apps, and every action leaves an audit record with a screenshot. A phone in the locked tier does nothing until its owner unlocks it by hand, and orion-phone never sees the PIN. Linux and WSL2.",
  "metaDescription": "orion-phone runs Android phones for cooperating AI agents through MCP or a CLI: exclusive leases, a locked tier that waits for unlock, and an audit trail on a trusted host.",
  "canonical": "https://www.danmercede.com/works/orion-phone/",
  "repoUrl": "https://github.com/OrionArchitekton/orion-phone-oss",
  "license": "MIT",
  "date": "2026-10-13",
  "stack": "Python / Android Emulator / MCP / MIT",
  "provenanceNote": "Public MIT package (orion-phone-oss) extracted from Dan Mercede's internal Android emulator lease runtime. Independently authored; not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "Open source (MIT) · MCP server and CLI · Claude Code, Codex, or any MCP client · Linux and WSL2.",
  "problem": {
    "heading": "The problem",
    "body": "Agents that share one desktop browser collide when two of them want it at once, and they cannot use apps that exist only on phones. Handing an agent your own phone is worse: everything on it is then within reach."
  },
  "whatItDoes": {
    "heading": "What it does",
    "body": "orion-phone runs Android phones (emulators) that AI agents drive through an MCP server or a CLI. An agent leases a phone, reads its screen as text, taps, types and opens apps, and every action leaves an audit record with a screenshot. The phones are signed in to the accounts you choose, and a phone in the locked tier does nothing until you unlock it yourself."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/orion-phone-oss",
    "secondaryLabel": "Read the security model",
    "secondaryUrl": "https://github.com/OrionArchitekton/orion-phone-oss/blob/main/SECURITY.md"
  },
  "recordedDemo": {
    "slug": "orion-phone",
    "title": "Watch orion-phone in action",
    "posterSrc": "/works/orion-phone/media/orion-phone-demo.jpg",
    "videoSrc": "/works/orion-phone/media/orion-phone-demo.mp4",
    "captionsSrc": "/works/orion-phone/media/orion-phone-demo.vtt",
    "disclosure": "Edited guide excerpt using the public Orion Phone v0.2.0 package and a neutral Clock app. Original Dan narration; demonstration actions are identified in the footage. Leases coordinate holders and do not grant account or posting authority.",
    "transcript": "Give our worker the clock job. I want one test alarm labeled Guide demo. I want it switched off, and I want that agent to check it and then delete it. If we're showing a direct command in a terminal, we'll label it as my command so you can tell which part of the agent actually did. I ask for the UI, I get the screen on as a text, okay? It shows up with labels in the center of each element. So I have the agent find Add alarm and then use that point from the screen. It just read Okay, you follow along. on the guide, you'll see in the list that we've checked that it switched off. That's the result I asked for. So we can show it before the agent cleans up. Then I have it delete the test alarm. Read the list again and check that the label is gone. I want the cleanup checked as well.",
    "publishedVideo": null
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "Linux with systemd user services and KVM, or Windows through WSL2. Python 3.11+, Java 17+, and Google’s Android command-line tools; setup downloads the rest.",
    "blocks": [
      {
        "title": "Install and set up",
        "note": "Read and accept the Android SDK License yourself before setup",
        "command": "uv tool install 'orion-phone==0.2.0'\norion-phone init      # the example config: phone a open, phone b locked\norion-phone setup     # SDK packages, phones, systemd user units\norion-phone status a  # exits 0 once the first boot finishes"
      },
      {
        "title": "Connect Claude Code",
        "command": "claude mcp add --scope user orion-phone -- orion-phone-mcp"
      },
      {
        "title": "Or Codex (~/.codex/config.toml)",
        "command": "[mcp_servers.orion-phone]\ncommand = \"orion-phone-mcp\""
      },
      {
        "title": "Or Gemini CLI (extension)",
        "note": "Listed in the Official MCP Registry as io.github.OrionArchitekton/orion-phone",
        "command": "gemini extensions install https://github.com/OrionArchitekton/orion-phone-oss"
      },
      {
        "title": "Or drive a phone from a shell",
        "command": "H=--holder=my-agent-session\norion-phone lease a $H\norion-phone ui a $H          # elements with tap centers\norion-phone tap a 540 260 $H\norion-phone release a $H"
      }
    ]
  },
  "commands": [
    {
      "name": "lease",
      "description": "Take a phone for one agent session. A second agent gets BUSY with the holder’s name and expiry instead of stepping on the first."
    },
    {
      "name": "ui",
      "description": "Read the screen as text: its elements, with the center to tap for each."
    },
    {
      "name": "shot",
      "description": "Take a screenshot of the phone."
    },
    {
      "name": "tap · type · swipe · key · open",
      "description": "Act on the phone. Every holder action writes an audit line, and each successful one a screenshot."
    },
    {
      "name": "release",
      "description": "Give the phone back. A locked phone shuts down when its session is released."
    },
    {
      "name": "status",
      "description": "Report each phone healthy only with proof: boot completed and a fresh screenshot that is not blank."
    },
    {
      "name": "init · setup · install-units",
      "description": "Write the example config, then install the SDK packages, the phones and their systemd user units."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "Demo",
    "intro": "One agent leases a phone and works in the Clock app. A second agent asks for the same phone and is told who holds it. The locked phone waits for its owner.",
    "lines": [
      {
        "kind": "comment",
        "text": "# Agent 1 leases phone a and opens Clock"
      },
      {
        "kind": "command",
        "text": "orion-phone lease a --holder=agent-1"
      },
      {
        "kind": "output",
        "text": "OK: agent-1 holds phone a until 2026-10-14T18:30:00+00:00",
        "tone": "ok"
      },
      {
        "kind": "command",
        "text": "orion-phone open a com.google.android.deskclock --holder=agent-1"
      },
      {
        "kind": "output",
        "text": "OK: open done on phone a",
        "tone": "muted"
      },
      {
        "kind": "command",
        "text": "orion-phone ui a --holder=agent-1"
      },
      {
        "kind": "output",
        "text": "[26] Button desc=\"Add alarm\" id=fab clickable center=540,1959",
        "tone": "muted"
      },
      {
        "kind": "command",
        "text": "orion-phone tap a 540 1959 --holder=agent-1"
      },
      {
        "kind": "output",
        "text": "OK: tap done on phone a",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# Agent 2 wants the same phone"
      },
      {
        "kind": "command",
        "text": "orion-phone lease a --holder=agent-2"
      },
      {
        "kind": "output",
        "text": "BUSY: phone a is held by agent-1 until 2026-10-14T18:30:00+00:00",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# The locked phone does nothing until its owner unlocks it"
      },
      {
        "kind": "command",
        "text": "orion-phone lease c --holder=agent-1"
      },
      {
        "kind": "output",
        "text": "NEEDS_OPERATOR: phone c is locked; its owner must unlock it on its screen",
        "tone": "fail"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "A locked tier that waits for unlock",
        "body": "A locked phone cold-boots for each session. The tool permits holder actions only after observing a secure lock screen and then an unlock. It shuts down on release, lease expiry, or the session cap. Use it on a trusted host: these checks govern cooperative tool callers, not local adb or host access, and they do not identify who supplied the credential. Independent verification of credential-encrypted storage remains open as Q2; see the security model."
      },
      {
        "title": "One agent per phone",
        "body": "An agent leases a phone before it acts. Two agents never drive the same phone at once: the second gets BUSY, with the holder and the expiry, and can wait or take another phone."
      },
      {
        "title": "A record of everything",
        "body": "Each holder action writes an audit line, and each successful one a screenshot, to a private state directory outside any repository."
      },
      {
        "title": "Measured, every run listed",
        "body": "In six measured runs with Claude Code on Claude Opus 5.5, reading two facts in Settings cost $0.20 to $0.38 a run, and creating, checking and deleting an alarm in Clock $0.33 to $0.46. The README lists every run and the method."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/orion-phone-oss",
      "primary": true
    },
    {
      "label": "PyPI package",
      "url": "https://pypi.org/project/orion-phone/",
      "primary": true
    },
    {
      "label": "Security model",
      "url": "https://github.com/OrionArchitekton/orion-phone-oss/blob/main/SECURITY.md",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "Phone tool and site code: MIT. Built by Dan Mercede.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=orion-phone",
    "fallbackHref": "/connect?topic=implementation&work=orion-phone"
  },
  "family": {
    "prefix": "Part of",
    "name": "Cosmocrat OS",
    "url": "https://www.cosmocrat.ai/tools#orion-phone",
    "description": "Independent installation identifiers, releases, license and support boundaries."
  }
};

export default showcase;
