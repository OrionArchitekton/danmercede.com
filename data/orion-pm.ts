import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "orion-pm",
  "routePath": "/works/orion-pm/",
  "title": "orion-pm",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT, non-client)",
  "tagline": "Give cooperating agents a shared view of work.",
  "description": "Local task coordination for cooperating agents: exclusive claims, generation guards, durable task revisions and scoped evidence. Use the CLI independently or compose it with tools that keep their own resource leases and action permissions.",
  "metaDescription": "Local task coordination for cooperating agents: exclusive claims, generation guards, durable task revisions and scoped evidence. Compose with your existing tools.",
  "canonical": "https://www.danmercede.com/works/orion-pm/",
  "repoUrl": "https://github.com/OrionArchitekton/orion-pm-oss",
  "license": "MIT",
  "date": "2026-10-15",
  "stack": "Python / SQLite Leases / MIT",
  "provenanceNote": "Independently built open-source engineering tool by Dan Mercede. Not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "MIT licensed · Local Python CLI · Exclusive task claims · No third-party runtime packages",
  "problem": {
    "heading": "Two chats can start the same task.",
    "body": "Separate agents can pick the same task and both begin editing. A status label records progress, but it does not establish which worker currently owns the task."
  },
  "whatItDoes": {
    "heading": "Claim before you work.",
    "body": "Probe for overlapping work, then claim a task before editing. Keep the returned claim generation and task revision. Use those handles to attach evidence, complete the task, or return unfinished work. Browsers and other tools keep their own resource leases and action permissions."
  },
  "cta": {
    "primaryLabel": "Start locally",
    "primaryUrl": "#quickstart",
    "secondaryLabel": "Read the complete guide",
    "secondaryUrl": "https://www.danmercede.com/guides/coordinate-local-agents-with-orion-pm"
  },
  "recordedDemo": {
    "slug": "orion-pm",
    "title": "Watch orion-pm in action",
    "posterSrc": "/works/orion-pm/media/orion-pm-demo.jpg",
    "videoSrc": "/works/orion-pm/media/orion-pm-demo.mp4",
    "captionsSrc": "/works/orion-pm/media/orion-pm-demo.vtt",
    "disclosure": "Edited guide excerpt using public Orion PM v0.1.1, synthetic tasks and two cooperating CLI worker processes. Original Dan narration. A task claim grants no execution, merge or publishing authority.",
    "transcript": "Orion PM. Get excited about it, it's a lot of fun, I'm here to show you what we're doing. Watch what happens when I make them claim it first. One gets the job and the other gets told to stop. First, I probe the work that overlaps. If you find a live holder, stop and coordinate with that worker. But I still have to claim the task because another worker can arrive after I read the probe result, right? You understand what I'm saying? So I've got two separate command line processes waiting at the same starting point. I let both of them ask for this one task and there's the result one process returned to zero and got a live claim and the other returned three and was refused",
    "publishedVideo": null
  },
  "quickstart": {
    "heading": "One store. Two workers. Clear ownership.",
    "intro": "Put the reviewed v0.1.1 wheel and its matching SHA256SUMS in an empty folder. Run these blocks in one shell. Verified on CPython 3.11.14, WSL2 Linux and ext4; no package-index download is required.",
    "blocks": [
      {
        "title": "Install the reviewed wheel",
        "note": "Stop if checksum verification fails",
        "command": "printf '%s\\n' '1aa321ef138359e8fe6cff11d9ed43c3950ca559a5bda91e854144a4908be92b  SHA256SUMS' | sha256sum --strict --check - &&\nawk '$2 == \"orion_pm-0.1.1-py3-none-any.whl\" {print; found=1} END {exit !found}' SHA256SUMS > wheel.sha256 &&\nsha256sum --strict --check wheel.sha256 &&\nawk '{print \"./\" $2 \" --hash=sha256:\" $1}' wheel.sha256 > wheel.requirements &&\npython3 -m venv .venv &&\n.venv/bin/python -m pip install --no-index --no-deps --require-hashes -r wheel.requirements"
      },
      {
        "title": "Create a new local store",
        "command": "umask 077\nexport PM_DEMO_HOME=\"$(mktemp -d)/pm-store\"\nprintf '%s\\n' '{\"schema_version\":1,\"projects\":[{\"id\":\"sample\"}]}' > projects.json\n.venv/bin/orion-pm --json --home \"$PM_DEMO_HOME\" init --projects projects.json\n.venv/bin/orion-pm --json --home \"$PM_DEMO_HOME\" add --id example --title \"Example work\" --project sample --status todo"
      },
      {
        "title": "Claim a task, then return it to todo",
        "note": "The full guide adds a second worker and completes a task",
        "command": ".venv/bin/orion-pm --json --home \"$PM_DEMO_HOME\" probe example\n.venv/bin/orion-pm --json --home \"$PM_DEMO_HOME\" claim example --holder session-a > claim.json\nGENERATION=$(.venv/bin/python -c 'import json; print(json.load(open(\"claim.json\"))[\"data\"][\"claim\"][\"generation\"])')\nREVISION=$(.venv/bin/python -c 'import json; print(json.load(open(\"claim.json\"))[\"data\"][\"task\"][\"revision\"])')\n.venv/bin/orion-pm --json --home \"$PM_DEMO_HOME\" release example --holder session-a --generation \"$GENERATION\" --expect-revision \"$REVISION\""
      }
    ]
  },
  "commands": [
    {
      "name": "probe · show · surface",
      "description": "Inspect overlapping work, validated ownership and the shared task view. Unknown state remains unknown."
    },
    {
      "name": "claim · renew · release",
      "description": "Acquire a task, retain its generation, renew while working, and return unfinished work to todo."
    },
    {
      "name": "evidence · transition",
      "description": "Attach a scoped result and complete against --generation and the current --expect-revision."
    },
    {
      "name": "overdue · triage · audit",
      "description": "Read recovery information. Triage is report-only; takeover and recovery are explicit guarded operations."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "Two workers ask. One claim wins.",
    "intro": "Illustrative flow. Use the actual generation and revision returned by your CLI calls.",
    "lines": [
      {
        "kind": "command",
        "text": "orion-pm --json --home \"$STORE\" claim example --holder agent-a"
      },
      {
        "kind": "output",
        "text": "agent-a: live claim; retain generation and task revision",
        "tone": "ok"
      },
      {
        "kind": "command",
        "text": "orion-pm --json --home \"$STORE\" claim example --holder agent-b"
      },
      {
        "kind": "output",
        "text": "ownership refusal (exit 3): agent-b does no work or resource call",
        "tone": "fail"
      },
      {
        "kind": "comment",
        "text": "Only the winner works, attaches evidence and completes."
      },
      {
        "kind": "comment",
        "text": "After completion: task = done; claim = absent."
      }
    ]
  },
  "differentiators": {
    "heading": "Small core. Useful boundaries.",
    "points": [
      {
        "title": "A generation, not just a name",
        "body": "Reacquiring a task creates a new generation. A delayed worker cannot renew, release or complete a replacement claim using its old handle."
      },
      {
        "title": "Evidence with a precise scope",
        "body": "Bind a result to an artifact, observation time and reference. A task marked done is not proof of publication or deployment."
      },
      {
        "title": "Tools keep their leases",
        "body": "A PM task claim does not grant action permission or release a browser or phone. Each tool keeps its own native lease, cleanup and authorization checks."
      },
      {
        "title": "Coordination on one trusted host",
        "body": "Normal operations stay local and offline. The core has no scheduler or legacy-store migration and does not fence workers on another host or isolate hostile same-user processes."
      }
    ]
  },
  "links": [
    {
      "label": "View source on GitHub",
      "url": "https://github.com/OrionArchitekton/orion-pm-oss",
      "primary": true
    },
    {
      "label": "Download v0.1.1 release",
      "url": "https://github.com/OrionArchitekton/orion-pm-oss/releases/tag/v0.1.1",
      "primary": true
    },
    {
      "label": "Complete guide",
      "url": "https://www.danmercede.com/guides/coordinate-local-agents-with-orion-pm",
      "primary": true
    },
    {
      "label": "Browser composition",
      "url": "https://github.com/OrionArchitekton/orion-pm-oss/blob/main/docs/browser-composition.md"
    },
    {
      "label": "PM + browser + Handoff starter preview (CPython 3.11 / WSL2)",
      "url": "https://www.danmercede.com/guides/continue-agent-tasks-with-orion-starter"
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT core by Dan Mercede. v0.1.1 source and release assets on GitHub.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=orion-pm",
    "fallbackHref": "/connect?topic=implementation&work=orion-pm"
  }
};

export default showcase;
