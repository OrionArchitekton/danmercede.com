import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "proctor",
  "routePath": "/works/proctor/",
  "title": "Proctor",
  "category": "Agent Project",
  "classification": "hackathon-prototype",
  "classificationLabel": "Hackathon prototype (non-client)",
  "tagline": "Behavioral regression testing for AI agents that never give the same answer twice.",
  "description": "Behavioral regression testing for AI agents. Proctor learns a per-agent contract from sample runs, re-checks it on every model or prompt change, and classifies drift as real regression, legitimate evolution, or flaky. Consequential changes pause a durable workflow for human approval; approved evolution versions the contract. Verified live against a real UiPath tenant. Built for UiPath AgentHack 2026 (Track 3: UiPath Test Cloud); named a finalist.",
  "metaDescription": "Behavioral regression testing for AI agents: learned contracts, three-way drift verdicts, human-approved evolution. MIT. UiPath AgentHack 2026 finalist.",
  "canonical": "https://www.danmercede.com/works/proctor/",
  "repoUrl": "https://github.com/OrionArchitekton/proctor",
  "license": "MIT",
  "date": "2026-07-23",
  "stack": "TypeScript / Vitest / Agent QA Harness / MIT",
  "provenanceNote": "Solo hackathon prototype built by Dan Mercede to test a specific reliability or governance mechanism. Not a commissioned client engagement.",
  "hasRecordedDemo": false,
  "credibility": "Open source (MIT) · TypeScript · 77 unit + 1 durable integration test, all green · UiPath AgentHack 2026 finalist.",
  "problem": {
    "heading": "The problem",
    "body": "An AI agent rarely produces byte-identical output twice, so assert-equals regression testing either flakes constantly or passes on garbage. The moment someone swaps the model or edits a prompt, behavior can drift silently, and no traditional test catches it. Teams are shipping agents into production with no regression safety net."
  },
  "whatItDoes": {
    "heading": "What Proctor does",
    "body": "Proctor learns each agent's behavioral contract from sample runs: structural, exact, and semantic field assertions plus hard domain invariants like line items summing to the total. On every model or prompt change it re-checks the contract and classifies the drift three ways: real regression, legitimate evolution, or flaky. Consequential changes suspend a durable workflow on a human approval hook that survives restarts and multi-day review gaps; approved evolution versions the contract. It never rewrites its own tests silently."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/proctor",
    "secondaryLabel": "Watch the demo (1 min)",
    "secondaryUrl": "https://youtu.be/GaTzq_fDmqU"
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "Everything runs keyless by default: no API key, no UiPath credentials. Node 20+ and pnpm.",
    "blocks": [
      {
        "title": "Clone and install",
        "command": "git clone https://github.com/OrionArchitekton/proctor\ncd proctor\npnpm install"
      },
      {
        "title": "Narrated end-to-end demo (keyless)",
        "note": "Learn a contract, catch a regression, open the approval hook.",
        "command": "pnpm demo"
      },
      {
        "title": "Live dashboard",
        "note": "Learn, run a good model, degrade it, approve the finding.",
        "command": "pnpm dev   # http://localhost:3000"
      },
      {
        "title": "Run the test suites",
        "command": "pnpm test && pnpm test:int"
      }
    ]
  },
  "commands": [
    {
      "name": "pnpm demo",
      "description": "Keyless narrated run: learns the invoice contract, passes the good model, catches the degraded one, opens the approval hook."
    },
    {
      "name": "pnpm dev",
      "description": "Next.js dashboard: contract panel, run-a-change controls, live governance feed, approve/reject on a pending finding."
    },
    {
      "name": "pnpm test",
      "description": "77 unit tests across the engine (learner, runner, classifier, risk, store), shared schemas, the invoice SUT, and the UiPath gateway."
    },
    {
      "name": "pnpm test:int",
      "description": "Durable pause/resume integration test: the workflow genuinely suspends on the approval hook and resumes, verified against the runtime event log."
    },
    {
      "name": "live-gateway-probe",
      "description": "With UiPath credentials set, exercises the real REST gateway: starts an Orchestrator job, creates an Action Center task, publishes a test report to a queue."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "Demo",
    "intro": "Real output from the keyless narrated run: learn the contract, pass the good model, degrade it, and watch the classifier separate a broken invariant from noise.",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. Learn the behavioral contract from golden runs"
      },
      {
        "kind": "command",
        "text": "pnpm demo"
      },
      {
        "kind": "output",
        "text": "Contract learned for SUT: invoice  (v1)"
      },
      {
        "kind": "output",
        "text": "Fields (5): vendor · currency · date · line_items · total",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "Invariants (4): sum_line_items_eq_total, currency_consistent, ...",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Current model: every assertion and invariant holds"
      },
      {
        "kind": "output",
        "text": "allPassed: true   (45/45 assertions)",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. Swap in a degraded model, exactly like a bad version bump"
      },
      {
        "kind": "output",
        "text": "allPassed: false  (40/45 assertions)",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": "sum(line_items.amount)=150 total=100",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 4. The classifier reasons about the failure, not just detects it"
      },
      {
        "kind": "output",
        "text": "Verdict: real-regression",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": "Rationale: invariant violated: sum_line_items_eq_total",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 5. The durable workflow suspends for a human decision"
      },
      {
        "kind": "output",
        "text": "Approval token: approve:invoice:demo"
      },
      {
        "kind": "output",
        "text": "The workflow SUSPENDS on this token and waits for a reviewer.",
        "tone": "muted"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "Contracts, not golden outputs",
        "body": "The system under test is an LLM; it gives a different answer every run. Proctor asserts properties: tiered field assertions plus hard invariants that hold regardless of baseline, so the checks that guard money and identity never depend on fuzzy matching."
      },
      {
        "title": "A three-way verdict",
        "body": "Most testing splits results into real versus flaky. Proctor adds legitimate-evolution: the output changed but is still correct, so it proposes a contract patch instead of filing a bug. A model upgrade that is genuinely better stops looking identical to a regression."
      },
      {
        "title": "A durable human gate",
        "body": "Consequential verdicts suspend a durable workflow (Vercel Workflow DevKit) on an approval hook that survives restarts and multi-day reviewer gaps. Approval versions the contract; rejection changes nothing. Every decision leaves a receipt in the governance trail."
      },
      {
        "title": "Verified live, reproducible keyless",
        "body": "The UiPath gateway ran against a real tenant with the shipped code: an Orchestrator job, Action Center approval tasks, and queue-published test reports. And the whole cycle reproduces on your machine with no keys at all: pnpm install, pnpm demo."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/proctor",
      "primary": true
    },
    {
      "label": "Demo video (1 min)",
      "url": "https://youtu.be/GaTzq_fDmqU",
      "primary": true
    },
    {
      "label": "Devpost project page",
      "url": "https://devpost.com/software/proctor-the-agent-that-qas-other-agents",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "MIT licensed. Built by Dan Mercede. UiPath AgentHack 2026 finalist (Track 3: UiPath Test Cloud).",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=proctor",
    "fallbackHref": "/connect?topic=implementation&work=proctor"
  }
};

export default showcase;
