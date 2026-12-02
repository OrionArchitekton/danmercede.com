import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "orion-results",
  "routePath": "/works/orion-results/",
  "title": "orion-results",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT, non-client)",
  "tagline": "Keep the result. Bound the view.",
  "description": "Capture complete text in a private local session, pass a byte-bounded snapshot and recover exact results by reference. Explicit storage, quotas and visible uncertainty keep a small selected view tied to a dependable original.",
  "metaDescription": "Complete private text capture, byte-bounded snapshots, and exact recovery by reference.",
  "canonical": "https://www.danmercede.com/works/orion-results/",
  "repoUrl": "https://github.com/OrionArchitekton/orion-results",
  "license": "MIT",
  "date": "2026-10-18",
  "stack": "Python 3.11+ / SQLite / Byte-Bounded Snapshots / MIT",
  "provenanceNote": "Independently built open-source engineering tool by Dan Mercede. Not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "Open source (MIT) · Python 3.11+ · SQLite reference recovery · Part of Cosmocrat OS.",
  "family": {
    "prefix": "Part of",
    "name": "Cosmocrat OS",
    "url": "https://www.cosmocrat.ai/tools#orion-results",
    "description": "Independent installation identifiers, releases, license and support boundaries."
  },
  "problem": {
    "heading": "A small view with a dependable original",
    "body": "A short return value helps only when the original result is still available. Capture commits complete text and its membership counters together in SQLite, then verifies them through a separate read-only connection before returning success.",
    "paragraphs": [
      "Default snapshots contain references and counts without payload text, caller labels or storage paths. Explicit inline selection permits complete small values as escaped JSON. Missing, unsafe, corrupt and unknown state never becomes successful emptiness."
    ]
  },
  "whatItDoes": {
    "heading": "Capture, select, recover",
    "body": "Capture complete text in a private local session, pass a byte-bounded snapshot and recover exact results by reference. Explicit storage, quotas and visible uncertainty keep a small selected view tied to a dependable original."
  },
  "cta": {
    "primaryLabel": "Read the guide",
    "primaryUrl": "https://www.danmercede.com/guides/capture-agent-results-with-byte-bounded-snapshots",
    "secondaryLabel": "View on GitHub",
    "secondaryUrl": "https://github.com/OrionArchitekton/orion-results"
  },
  "recordedDemo": {
    "slug": "orion-results",
    "title": "Watch orion-results in action",
    "posterSrc": "/works/orion-results/media/orion-results-demo.jpg",
    "videoSrc": "/works/orion-results/media/orion-results-demo.mp4",
    "captionsSrc": "/works/orion-results/media/orion-results-demo.vtt",
    "disclosure": "Recorded example from the installed Orion Results v0.1.0 wheel built from its public release tag. Synthetic data, edited replay. Snapshot bytes do not bound an entire model context. Locally synthesized Dan narration.",
    "transcript": "Orion Results captures complete text in an explicitly selected private local session. This released example stores synthetic text and verifies exact read back by reference. The selected snapshot is one hundred seventy one bytes, under the example budget. One result is omitted from this view and remains recoverable. This limit measures the snapshot string, not a whole model context. The same example verifies backup recovery, quota refusal, and cleanup of its own scratch data. References identify results; they do not grant access or encrypt them. Follow the source and guide for the supported local setup.",
    "publishedVideo": null
  },
  "walkthrough": {
    "heading": "Recorded synthetic walkthrough",
    "steps": [
      "01 / Capture full text",
      "02 / Select one view",
      "03 / Read by reference"
    ],
    "metrics": [
      {
        "label": "Captured text",
        "value": "115,000 bytes"
      },
      {
        "label": "Selected snapshot",
        "value": "171 bytes",
        "accent": true
      }
    ],
    "notes": [
      "2 unique results, 1 omitted from this view.",
      "Exact read-back and backup recovery verified."
    ],
    "disclaimer": "One observed example, not a compression ratio or a promise for every input. Omitted results remain recoverable by reference."
  },
  "quickstart": {
    "heading": "Install the verified wheel",
    "intro": "Install the v0.1.0 release wheel in an isolated virtual environment with zero third-party runtime dependencies.",
    "blocks": [
      {
        "title": "Offline wheel install",
        "note": "Python 3.11+ · MIT",
        "command": "python3.11 -m venv .venv\n.venv/bin/python -m pip install --no-index --no-deps ./orion_results-0.1.0-py3-none-any.whl"
      }
    ]
  },
  "commands": [
    {
      "name": "capture",
      "description": "Commit complete payload text and membership counters atomically in SQLite, verified via a second read-only handle."
    },
    {
      "name": "snapshot",
      "description": "Emit a byte-bounded reference view keeping omitted payloads recoverable by ID."
    },
    {
      "name": "read",
      "description": "Recover exact stored result bytes by reference without lossy truncation."
    }
  ],
  "commandsHeading": "Core operations",
  "differentiators": {
    "heading": "Design boundaries",
    "points": [
      {
        "title": "References are not access grants",
        "body": "Identifiers reference stored entries; they do not encrypt payloads or authorize external consumers."
      },
      {
        "title": "Explicit failure over silent emptiness",
        "body": "Missing, corrupt, or out-of-quota captures raise explicit errors rather than returning empty text."
      }
    ]
  },
  "links": [
    {
      "label": "Follow the guide",
      "url": "https://www.danmercede.com/guides/capture-agent-results-with-byte-bounded-snapshots",
      "primary": true
    },
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/orion-results",
      "primary": true
    },
    {
      "label": "Cosmocrat OS tools",
      "url": "https://www.cosmocrat.ai/tools#orion-results"
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede. Part of Cosmocrat OS.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=orion-results",
    "fallbackHref": "/connect?topic=implementation&work=orion-results"
  }
};

export default showcase;
