import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "orion-worktree-report",
  "routePath": "/works/orion-worktree-report/",
  "title": "orion-worktree-report",
  "category": "Open Source",
  "classification": "open-source-tool",
  "classificationLabel": "Open-source tool (MIT, non-client)",
  "tagline": "See where your Git worktrees overlap.",
  "description": "Observe registered Git worktrees and exact shared uncommitted paths in repositories you select. Explicit coverage keeps missing checkouts, limits and uncertainty visible. The report grants no ownership or merge authority.",
  "metaDescription": "Observe registered Git worktrees and exact shared uncommitted paths in repositories you select. Explicit coverage keeps missing checkouts, limits and uncertainty visible. The report grants no ownership or merge authority.",
  "canonical": "https://www.danmercede.com/works/orion-worktree-report/",
  "repoUrl": "https://github.com/OrionArchitekton/orion-worktree-report",
  "license": "MIT",
  "date": "2026-10-19",
  "stack": "Python 3.11+ / Git Worktree Scanner / MIT",
  "provenanceNote": "Independently built open-source engineering tool by Dan Mercede. Not a commissioned client engagement.",
  "hasRecordedDemo": true,
  "credibility": "Open source (MIT) · Python 3.11+ · v0.1.0 · Read-only Git worktree observer · Part of Cosmocrat OS.",
  "family": {
    "prefix": "Part of",
    "name": "Cosmocrat OS",
    "url": "https://www.cosmocrat.ai/tools#orion-worktree-report",
    "description": "Independent installation identifiers, releases, license and support boundaries."
  },
  "problem": {
    "heading": "Start with coverage",
    "body": "A clean-looking answer helps only when every selected scope was observed. Missing checkouts, unsupported features, timeouts, limits and detected changes stay visible. Partial coverage never becomes 'no overlap observed.'",
    "paragraphs": [
      "Dirty paths include staged, unstaged and individual nonignored untracked files. Renames retain both path roles. Exact bytes determine identity, so unusual filenames stay distinct. Committed-only branch differences and ignored files are outside this report."
    ]
  },
  "whatItDoes": {
    "heading": "What it does",
    "body": "Choose local repositories and see which registered worktrees share an uncommitted path. Every report says what it observed and what it could not check."
  },
  "cta": {
    "primaryLabel": "Try the disposable example",
    "primaryUrl": "https://www.danmercede.com/guides/git-worktree-overlap-report",
    "secondaryLabel": "View on GitHub",
    "secondaryUrl": "https://github.com/OrionArchitekton/orion-worktree-report"
  },
  "recordedDemo": {
    "slug": "orion-worktree-report",
    "title": "Watch orion-worktree-report in action",
    "posterSrc": "/works/orion-worktree-report/media/orion-worktree-report-demo.jpg",
    "videoSrc": "/works/orion-worktree-report/media/orion-worktree-report-demo.mp4",
    "captionsSrc": "/works/orion-worktree-report/media/orion-worktree-report-demo.vtt",
    "disclosure": "Recorded CLI output from the checksum-verified Orion Worktree Report v0.1.0 wheel. Disposable synthetic Git repositories, edited replay; private absolute paths are omitted. Coverage is an observation, not ownership or merge authority. Locally synthesized Dan narration.",
    "transcript": "Orion Worktree Report observes the local repositories you select. In this disposable example, the first scan observes three registered worktrees and reports no uncommitted path overlap. Now two worktrees change the same tracked path. The scan reports the shared path and exits one, with complete coverage. It observes this overlap without deciding which worker should proceed. Add an unavailable repository and coverage becomes partial. The known overlap stays visible, while the total is unknown. This report grants no task ownership, file lock or merge permission. The source and walkthrough are linked below.",
    "publishedVideo": null
  },
  "supportsWorktreeObservationDemo": true,
  "quickstart": {
    "heading": "Select the repository yourself",
    "intro": "No implicit directory search or fleet discovery. Follow the guide for the pinned installer, wheel checksum, two-worktree walkthrough and removal steps.",
    "blocks": [
      {
        "title": "Scan explicit repository",
        "note": "CPython 3.11.9 · Git 2.43.0 · zero runtime dependencies",
        "command": "orion-worktree-report --json scan --repo /absolute/path/to/repository"
      }
    ]
  },
  "commands": [
    {
      "name": "EXIT 0",
      "description": "Complete coverage observed with zero shared uncommitted paths across registered worktrees."
    },
    {
      "name": "EXIT 1",
      "description": "Complete coverage observed with one or more shared uncommitted paths across worktrees."
    },
    {
      "name": "EXIT 3",
      "description": "Partial coverage: one or more selected repositories were unavailable; observed overlap remains visible while total remains unknown."
    }
  ],
  "commandsHeading": "Exit semantics",
  "differentiators": {
    "heading": "Evidence for your next decision",
    "points": [
      {
        "title": "An observation grants no authority",
        "body": "The command assigns no task, locks no file and decides no merge. Two matching samples are not an atomic snapshot or a fence against another writer."
      },
      {
        "title": "Repository state stays in your hands",
        "body": "On supported stable repositories, scans initiate no writes to objects, refs, index, configuration, working files or registrations."
      },
      {
        "title": "Local names need deliberate sharing",
        "body": "Reports contain absolute paths, branch names and filenames. Review and sanitize before sharing; the reporter emits no file contents, diffs or remotes."
      }
    ]
  },
  "links": [
    {
      "label": "Follow the guide",
      "url": "https://www.danmercede.com/guides/git-worktree-overlap-report",
      "primary": true
    },
    {
      "label": "v0.1.0 release",
      "url": "https://github.com/OrionArchitekton/orion-worktree-report/releases/tag/v0.1.0",
      "primary": true
    },
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/orion-worktree-report"
    },
    {
      "label": "Attribution and license notices",
      "url": "https://github.com/OrionArchitekton/orion-worktree-report/blob/main/NOTICE"
    },
    {
      "label": "Cosmocrat OS tools",
      "url": "https://www.cosmocrat.ai/tools#orion-worktree-report"
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede. Core ECC acknowledgment retained in NOTICE. Part of Cosmocrat OS.",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=orion-worktree-report",
    "fallbackHref": "/connect?topic=implementation&work=orion-worktree-report"
  }
};

export default showcase;
