import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "orion-handoff",
  "routePath": "/works/orion-handoff/",
  "title": "orion-handoff",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT, non-client)",
  "tagline": "Carry task context between agent sessions.",
  "description": "Carry bounded task context between local agent sessions. Explicit stores and immutable revisions keep task matching, observed recency and acceptance claims separate. Ambiguous pickup refuses selection; every result carries no authority.",
  "metaDescription": "A local CLI for bounded task handoffs. Inspect exact tasks, preserve immutable revisions, and keep stale or ambiguous context from becoming a continuation.",
  "canonical": "https://www.danmercede.com/works/orion-handoff/",
  "repoUrl": "https://github.com/OrionArchitekton/orion-handoff",
  "license": "MIT",
  "date": "2026-10-17",
  "stack": "Python / Bounded Handoff Store / MIT",
  "provenanceNote": "Independently built open-source engineering tool by Dan Mercede. Not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "MIT · Python 3.11+ · Linux x86_64 · Explicit local stores",
  "problem": {
    "heading": "A new session needs the right context",
    "body": "The latest note may belong to another task. A fresh file may contain old observations. A recorded next step may need new approval."
  },
  "whatItDoes": {
    "heading": "Keep those questions separate",
    "body": "Save a bounded handoff in an explicitly selected local store. Pick up an exact task, inspect its observations and acceptance claims, and see uncertainty before continuing. Every result says authority: none."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/orion-handoff",
    "secondaryLabel": "Follow the guide",
    "secondaryUrl": "https://www.danmercede.com/guides/hand-off-local-agent-tasks"
  },
  "recordedDemo": {
    "slug": "orion-handoff",
    "title": "Watch orion-handoff in action",
    "posterSrc": "/works/orion-handoff/media/orion-handoff-demo.jpg",
    "videoSrc": "/works/orion-handoff/media/orion-handoff-demo.mp4",
    "captionsSrc": "/works/orion-handoff/media/orion-handoff-demo.vtt",
    "disclosure": "Edited guide excerpt using public Orion Handoff v0.1.0 and synthetic task records. Original Dan narration. Recorded review labels are simulated; context and references grant no execution authority.",
    "transcript": "So the newest handoff here is for beta. I want alpha. I asked the project, watch. Ambiguous. It won't pick a job for me. Now I ask for alpha. That's the record I meant. now we're going to add task beta to the same project and I have two different jobs actually running and I asked to resume a sample project without naming either task. So what you can see is I get ambiguous. It exits eleven and no selected record. The tool doesn't pick whichever one I happened to save last. So I name alpha explicitly and I get its record back. That's the question I needed the receiving session to answer before I could actually carry on. So now I record a successor for alpha and mark that context stale. I use the first records ID as a predecessor. So the tool can tell me which revision I'm changing. I pick up alpha again, and you can see it selects the new stale record. I get inspect only, exit 10, and no continuation. I can still inspect the earlier record with the show, but it says current false. I haven't made the old context current just because it looked more useful.",
    "publishedVideo": null
  },
  "quickstart": {
    "heading": "Start with a disposable store",
    "intro": "Download the v0.1.0 wheel and verify its SHA-256 against the reviewed release checksum. The guide includes a self-contained record generator, two tasks, a stale successor, and a backup/restore check.",
    "blocks": [
      {
        "title": "Install the verified wheel",
        "note": "From your download directory",
        "command": "python3 -m venv .venv\n.venv/bin/python -m pip install --no-deps --no-index ./orion_handoff-0.1.0-py3-none-any.whl"
      },
      {
        "title": "Initialize and inspect",
        "note": "Bash · local Linux filesystem",
        "command": "DEMO_ROOT=$(mktemp -d \"${TMPDIR:-/tmp}/handoff-demo.XXXXXXXX\")\nSTORE=\"$DEMO_ROOT/store\"\n.venv/bin/orion-handoff --store \"$STORE\" --json init\n.venv/bin/orion-handoff --store \"$STORE\" --json list"
      }
    ]
  },
  "commands": [
    {
      "name": "init",
      "description": "Initialize the chosen store. Re-initializing preserves its records."
    },
    {
      "name": "record --input -",
      "description": "Validate a complete JSON record from stdin and append an immutable revision."
    },
    {
      "name": "show FULL_UUID4",
      "description": "Inspect one record and its current-revision status."
    },
    {
      "name": "list",
      "description": "Inspect a bounded list, with explicit truncation."
    },
    {
      "name": "pickup --task KEY",
      "description": "Select an exact task; report matching, integrity, recency and acceptance separately."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "One task, one explicit pickup",
    "intro": "An illustrative summary of the guide’s synthetic walkthrough. JSON responses contain additional fields; these are the decision points.",
    "lines": [
      {
        "kind": "command",
        "text": "orion-handoff --store \"$STORE\" --json pickup --task alpha"
      },
      {
        "kind": "output",
        "text": "code: context_available   match: task",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": "recency: within_window   authority: none"
      },
      {
        "kind": "comment",
        "text": "# Two current tasks share a project: no implicit choice"
      },
      {
        "kind": "command",
        "text": "orion-handoff --store \"$STORE\" --json pickup --project sample-project --resume"
      },
      {
        "kind": "output",
        "text": "code: ambiguous   record: null   exit: 11",
        "tone": "fail"
      },
      {
        "kind": "comment",
        "text": "# A stale successor stays selected; no older fallback"
      },
      {
        "kind": "output",
        "text": "code: inspect_only   continuation: null   exit: 10",
        "tone": "muted"
      }
    ]
  },
  "differentiators": {
    "heading": "Useful boundaries",
    "points": [
      {
        "title": "Observed time stays explicit",
        "body": "Context uses its declared observation time. Saving a file does not make an old observation current."
      },
      {
        "title": "Uncertainty stays visible",
        "body": "Ambiguous matches refuse selection. Stale, missing or conflicting information produces inspect-only context."
      },
      {
        "title": "Records carry no permission",
        "body": "Claims and references are returned for review. References are never opened or verified, and recorded next steps are never executed."
      },
      {
        "title": "A small standalone core",
        "body": "Standard-library runtime, no service, hooks or provider adapters. Tested on WSL2 Linux x86_64 with ext4 and CPython 3.11/3.13. Use a same-host local filesystem."
      }
    ]
  },
  "links": [
    {
      "label": "Source and recovery runbook",
      "url": "https://github.com/OrionArchitekton/orion-handoff"
    },
    {
      "label": "Step-by-step guide",
      "url": "https://www.danmercede.com/guides/hand-off-local-agent-tasks"
    },
    {
      "label": "PM + browser + Handoff starter preview (CPython 3.11 / WSL2)",
      "url": "https://www.danmercede.com/guides/continue-agent-tasks-with-orion-starter"
    },
    {
      "label": "All Works",
      "url": "https://www.danmercede.com/works"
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
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=orion-handoff",
    "fallbackHref": "/connect?topic=implementation&work=orion-handoff"
  }
};

export default showcase;
