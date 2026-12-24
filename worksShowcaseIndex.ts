import type { RetiredWorkRedirect, WorkShowcase, WorkShowcaseSummary } from './types';

export const WORKS_SHOWCASE_SUMMARIES: readonly WorkShowcaseSummary[] = [
  {
    "slug": "failclosed",
    "routePath": "/works/failclosed/",
    "title": "failclosed",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "failclosed is a local-first, MIT-licensed gate for agent-written code: it runs an LLM reviewer, then refuses to report MERGE_READY when the reviewer output is unparseable, schema-invalid, or self-contradictory. Enforcement precedes the merge decision, because a merge that can proceed when governance cannot be evaluated is not governed. Python 3.9+ and the gh CLI; reviewer is a configurable command seam.",
    "canonical": "https://www.danmercede.com/works/failclosed/",
    "repoUrl": "https://github.com/OrionArchitekton/failclosed",
    "license": "MIT",
    "date": "2026-06-21",
    "hasRecordedDemo": true
  },
  {
    "slug": "orion-phone",
    "routePath": "/works/orion-phone/",
    "title": "orion-phone",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT public release of internal system)",
    "metaDescription": "orion-phone runs Android phones for cooperating AI agents through MCP or a CLI: exclusive leases, a locked tier that waits for unlock, and an audit trail on a trusted host.",
    "canonical": "https://www.danmercede.com/works/orion-phone/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-phone-oss",
    "license": "MIT",
    "date": "2026-10-13",
    "hasRecordedDemo": true
  },
  {
    "slug": "orion-skills",
    "routePath": "/works/orion-skills/",
    "title": "orion-skills",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "orion-skills is a curated, MIT-licensed library of 32 Agent Skills for Claude Code, plus a verified three-skill Codex starter set for stale-premise, control-binding, and live-deploy proof. Direct install, a Claude Code plugin from the repository, or a Gemini CLI extension.",
    "canonical": "https://www.danmercede.com/works/orion-skills/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-skills",
    "license": "MIT",
    "date": "2026-06-17",
    "hasRecordedDemo": true
  },
  {
    "slug": "orion-browser",
    "routePath": "/works/orion-browser/",
    "title": "orion-browser",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT public release of internal system)",
    "metaDescription": "A local Chrome pool for cooperative AI agents: persistent profiles, independent virtual screens, exclusive leases, and CDP endpoints for your existing browser driver.",
    "canonical": "https://www.danmercede.com/works/orion-browser/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-browser-oss",
    "license": "MIT",
    "date": "2026-10-12",
    "hasRecordedDemo": true
  },
  {
    "slug": "orion-pm",
    "routePath": "/works/orion-pm/",
    "title": "orion-pm",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "Local task coordination for cooperating agents: exclusive claims, generation guards, durable task revisions and scoped evidence. Compose with your existing tools.",
    "canonical": "https://www.danmercede.com/works/orion-pm/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-pm-oss",
    "license": "MIT",
    "date": "2026-10-15",
    "hasRecordedDemo": true
  },
  {
    "slug": "orion-on-the-clock",
    "routePath": "/works/orion-on-the-clock/",
    "title": "orion-on-the-clock",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, historical pipeline showcase)",
    "metaDescription": "orion-on-the-clock is an MIT-licensed pipeline that turns yesterday’s Claude Code and Codex sessions and merged PRs into a daily YouTube Short, behind a fail-closed gate, uploading privately unless you flip a switch.",
    "canonical": "https://www.danmercede.com/works/orion-on-the-clock/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-on-the-clock-oss",
    "license": "MIT",
    "date": "2026-10-24",
    "hasRecordedDemo": false
  },
  {
    "slug": "orion-handoff",
    "routePath": "/works/orion-handoff/",
    "title": "orion-handoff",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "A local CLI for bounded task handoffs. Inspect exact tasks, preserve immutable revisions, and keep stale or ambiguous context from becoming a continuation.",
    "canonical": "https://www.danmercede.com/works/orion-handoff/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-handoff",
    "license": "MIT",
    "date": "2026-10-17",
    "hasRecordedDemo": true
  },
  {
    "slug": "orion-results",
    "routePath": "/works/orion-results/",
    "title": "orion-results",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "Complete private text capture, byte-bounded snapshots, and exact recovery by reference.",
    "canonical": "https://www.danmercede.com/works/orion-results/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-results",
    "license": "MIT",
    "date": "2026-10-18",
    "hasRecordedDemo": true
  },
  {
    "slug": "orion-worktree-report",
    "routePath": "/works/orion-worktree-report/",
    "title": "orion-worktree-report",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "Observe registered Git worktrees and exact shared uncommitted paths in repositories you select. Explicit coverage keeps missing checkouts, limits and uncertainty visible. The report grants no ownership or merge authority.",
    "canonical": "https://www.danmercede.com/works/orion-worktree-report/",
    "repoUrl": "https://github.com/OrionArchitekton/orion-worktree-report",
    "license": "MIT",
    "date": "2026-10-19",
    "hasRecordedDemo": true
  },
  {
    "slug": "mcp-context-budget",
    "routePath": "/works/mcp-context-budget/",
    "title": "mcp-context-budget",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "mcp-context-budget is a local-first, MIT-licensed CLI that measures the token budget each MCP server adds to your coding agent, selects a lean tool set, and fails CI when the tool surface exceeds budget.",
    "canonical": "https://www.danmercede.com/works/mcp-context-budget/",
    "repoUrl": "https://github.com/OrionArchitekton/mcp-context-budget",
    "license": "MIT",
    "date": "2026-06-18",
    "hasRecordedDemo": true
  },
  {
    "slug": "schemafit",
    "routePath": "/works/schemafit/",
    "title": "schemafit",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "schemafit is a local-first, MIT-licensed CLI that runs a static check of a JSON Schema, structured-output spec, or tool definition against its rule packs for OpenAI, Anthropic, Gemini, Mistral, and Cohere. It names the exact JSON-Pointer, keyword, and reason, and can stop CI. Offline: no API calls, no key.",
    "canonical": "https://www.danmercede.com/works/schemafit/",
    "repoUrl": "https://github.com/OrionArchitekton/schemafit",
    "license": "MIT",
    "date": "2026-06-19",
    "hasRecordedDemo": true
  },
  {
    "slug": "agent-demo-video",
    "routePath": "/works/agent-demo-video/",
    "title": "agent-demo-video",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "agent-demo-video is an MIT-licensed, headless pipeline that turns a DEMO_SCRIPT manifest and a running web app into a narrated, captioned MP4. It is audio-first, so audio, video, and captions stay in sync with zero drift. Narrate with ElevenLabs or your own text-to-speech, drive authenticated SaaS behind a real login, and check every render. Install it as a Claude Code plugin or run it with npx.",
    "canonical": "https://www.danmercede.com/works/agent-demo-video/",
    "repoUrl": "https://github.com/OrionArchitekton/agent-demo-video",
    "license": "MIT",
    "date": "2026-06-26",
    "hasRecordedDemo": true
  },
  {
    "slug": "localfiscal",
    "routePath": "/works/localfiscal/",
    "title": "localfiscal",
    "category": "Open Source",
    "classification": "open-source-tool",
    "classificationLabel": "Open-source tool (MIT, non-client)",
    "metaDescription": "localfiscal is a local-first, MIT-licensed tool for solopreneurs and small businesses: ingest receipts locally (optional local vision), keep a private sqlite ledger, generate invoices and signed income/expense/net reports, and export real CSV/OFX for your accountant. Exact integer money, no SaaS, no data exfil.",
    "canonical": "https://www.danmercede.com/works/localfiscal/",
    "repoUrl": "https://github.com/OrionArchitekton/localfiscal",
    "license": "MIT",
    "date": "2026-06-28",
    "hasRecordedDemo": true
  },
  {
    "slug": "proctor",
    "routePath": "/works/proctor/",
    "title": "Proctor",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Behavioral regression testing for AI agents: learned contracts, three-way drift verdicts, human-approved evolution. MIT. UiPath AgentHack 2026 finalist.",
    "canonical": "https://www.danmercede.com/works/proctor/",
    "repoUrl": "https://github.com/OrionArchitekton/proctor",
    "license": "MIT",
    "date": "2026-07-23",
    "hasRecordedDemo": false
  },
  {
    "slug": "fork-around-find-out",
    "routePath": "/works/fork-around-find-out/",
    "title": "Fork Around & Find Out",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Fork Around & Find Out is a fail-closed decision gateway for AI agent tool-calls. Every risky action runs first in a disposable Daytona sandbox, its blast radius is measured, and only an ALLOW verdict is cleared to run for real.",
    "canonical": "https://www.danmercede.com/works/fork-around-find-out/",
    "repoUrl": "https://github.com/OrionArchitekton/fork-around-find-out",
    "date": "2026-07-24",
    "hasRecordedDemo": false
  },
  {
    "slug": "codex-rule-ledger",
    "routePath": "/works/codex-rule-ledger/",
    "title": "Codex Rule Ledger",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Evidence-bound audits for Codex runs. Reconstruct the instruction chain from a launch capture and report each rule as supported, contradicted, not evidenced, or not applicable, with exact source links and a hash-bound JSON export. MIT.",
    "canonical": "https://www.danmercede.com/works/codex-rule-ledger/",
    "repoUrl": "https://github.com/OrionArchitekton/codex-rule-ledger",
    "license": "MIT",
    "date": "2026-07-21",
    "hasRecordedDemo": false
  },
  {
    "slug": "algorithm-reviews",
    "routePath": "/works/algorithm-reviews/",
    "title": "algorithm.reviews",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "A governed agent that reviews a claim, a listicle, or a URL against the live web, admits sources fail-closed, and ships a signed review receipt anyone can independently verify with an ECDSA P-256 signature. MIT.",
    "canonical": "https://www.danmercede.com/works/algorithm-reviews/",
    "repoUrl": "https://github.com/OrionArchitekton/algorithm-reviews",
    "license": "MIT",
    "date": "2026-06-06",
    "hasRecordedDemo": false
  },
  {
    "slug": "notary",
    "routePath": "/works/notary/",
    "title": "Notary",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Point Notary at a DataHub asset and it verifies the catalog against the warehouse: extracts checkable claims behind strict entailment gates, probes with bounded read-only SQL, adjudicates each claim with evidence, and writes back a reversible trust ledger. Apache-2.0.",
    "canonical": "https://www.danmercede.com/works/notary/",
    "repoUrl": "https://github.com/OrionArchitekton/notary",
    "license": "Apache-2.0",
    "date": "2026-07-19",
    "hasRecordedDemo": false
  },
  {
    "slug": "invisible-hand",
    "routePath": "/works/invisible-hand/",
    "title": "Invisible Hand",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "A live agent economy: AI sellers earn testnet USDC through x402 paywalls, cumulative net profit is fitness, insolvency delists, and a six-rule guild gate governs breeding. The objective carried no accuracy term at all, so selection could only ever see profit. A post-release errata re-read the run own artifacts and cut the headline down to what survives. MIT.",
    "canonical": "https://www.danmercede.com/works/invisible-hand/",
    "repoUrl": "https://github.com/OrionArchitekton/invisible-hand",
    "license": "MIT",
    "date": "2026-07-24",
    "hasRecordedDemo": false
  },
  {
    "slug": "engram",
    "routePath": "/works/engram/",
    "title": "Engram",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "A memory engine for AI agents: typed memories, budget-bounded recall under a hard token budget, timely forgetting, and contradiction adjudication. An MCP server any agent can adopt as its long-term memory backend. MIT.",
    "canonical": "https://www.danmercede.com/works/engram/",
    "repoUrl": "https://github.com/OrionArchitekton/engram",
    "license": "MIT",
    "date": "2026-07-10",
    "hasRecordedDemo": false
  },
  {
    "slug": "quorum",
    "routePath": "/works/quorum/",
    "title": "Quorum",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Capture the decisions your team makes in Slack threads as structured, human-approved records, file them to a canonical Decision Log, and answer \"what did we decide about X?\" with permalink-cited replies. MIT.",
    "canonical": "https://www.danmercede.com/works/quorum/",
    "repoUrl": "https://github.com/OrionArchitekton/quorum-slack-agent",
    "license": "MIT",
    "date": "2026-06-06",
    "hasRecordedDemo": false
  },
  {
    "slug": "reprise",
    "routePath": "/works/reprise/",
    "title": "Reprise",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Reprise sits in front of a Genblaze pipeline and answers one question per request: did we already generate this? If yes it serves the stored asset from Backblaze B2 and books the money not re-spent.",
    "canonical": "https://www.danmercede.com/works/reprise/",
    "repoUrl": "https://github.com/OrionArchitekton/reprise",
    "date": "2026-07-26",
    "hasRecordedDemo": false
  },
  {
    "slug": "standing-questions",
    "routePath": "/works/standing-questions/",
    "title": "Standing Questions",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Turn one natural-language question about a live data stream into a living chart: a durable agent re-evaluates on a schedule and reopens the thread with a visual before/after when a deterministic delta fires. MIT.",
    "canonical": "https://www.danmercede.com/works/standing-questions/",
    "repoUrl": "https://github.com/OrionArchitekton/standing-questions",
    "license": "MIT",
    "date": "2026-07-19",
    "hasRecordedDemo": false
  },
  {
    "slug": "plainspeak",
    "routePath": "/works/plainspeak/",
    "title": "Plainspeak",
    "category": "Agent Project",
    "classification": "hackathon-prototype",
    "classificationLabel": "Hackathon prototype (non-client)",
    "metaDescription": "Paste any dense document and get it in plain words, the clauses that affect you ranked high, medium, or low, and the exact questions to ask before you sign. MIT. FutureAI Global Hackathon 2026.",
    "canonical": "https://www.danmercede.com/works/plainspeak/",
    "repoUrl": "https://github.com/OrionArchitekton/plainspeak",
    "license": "MIT",
    "date": "2026-06-30",
    "hasRecordedDemo": false
  },
  {
    "slug": "night-chopper",
    "routePath": "/works/night-chopper/",
    "title": "Night Chopper",
    "category": "Personal Project",
    "classification": "personal-project",
    "classificationLabel": "Personal project (non-client)",
    "metaDescription": "Night Chopper is a 3D rescue flying game for the browser: ten missions, a helicopter or an airplane, one or two players. A side project for my nephews, open source (MIT).",
    "canonical": "https://www.danmercede.com/works/night-chopper/",
    "repoUrl": "https://github.com/OrionArchitekton/night-chopper",
    "license": "MIT",
    "date": "2026-11-07",
    "hasRecordedDemo": true,
    "ogImage": "/works/night-chopper/media/night-chopper-share.jpg",
    "ogImageAlt": "Two rescue helicopters hover over a landing pad in the ice, in the game Night Chopper"
  }
];

export type WorkShowcaseSlug = (typeof WORKS_SHOWCASE_SUMMARIES)[number]['slug'];

export const WORK_SHOWCASE_LOADERS: Record<string, () => Promise<{ default: WorkShowcase }>> = {
  'failclosed': () => import('./data/failclosed'),
  'orion-phone': () => import('./data/orion-phone'),
  'orion-skills': () => import('./data/orion-skills'),
  'orion-browser': () => import('./data/orion-browser'),
  'orion-pm': () => import('./data/orion-pm'),
  'orion-on-the-clock': () => import('./data/orion-on-the-clock'),
  'orion-handoff': () => import('./data/orion-handoff'),
  'orion-results': () => import('./data/orion-results'),
  'orion-worktree-report': () => import('./data/orion-worktree-report'),
  'mcp-context-budget': () => import('./data/mcp-context-budget'),
  'schemafit': () => import('./data/schemafit'),
  'agent-demo-video': () => import('./data/agent-demo-video'),
  'localfiscal': () => import('./data/localfiscal'),
  'proctor': () => import('./data/proctor'),
  'fork-around-find-out': () => import('./data/fork-around-find-out'),
  'codex-rule-ledger': () => import('./data/codex-rule-ledger'),
  'algorithm-reviews': () => import('./data/algorithm-reviews'),
  'notary': () => import('./data/notary'),
  'invisible-hand': () => import('./data/invisible-hand'),
  'engram': () => import('./data/engram'),
  'quorum': () => import('./data/quorum'),
  'reprise': () => import('./data/reprise'),
  'standing-questions': () => import('./data/standing-questions'),
  'plainspeak': () => import('./data/plainspeak'),
  'night-chopper': () => import('./data/night-chopper'),
};

export const RETIRED_WORKS_REDIRECTS: readonly RetiredWorkRedirect[] = [
  {
    "slug": "whisperways",
    "source": "/works/whisperways",
    "destination": "/works",
    "permanent": true,
    "reason": "This retired standalone prototype now redirects to the active /works catalog."
  },
  {
    "slug": "rekindle",
    "source": "/works/rekindle",
    "destination": "/works",
    "permanent": true,
    "reason": "This retired standalone prototype now redirects to the active /works catalog."
  }
];

export function normalizeWorkSlug(rawSlug: string | undefined): string {
  return (rawSlug ?? '').replace(/^\/+|\/+$/g, '').toLowerCase();
}

export function findWorkShowcaseSummary(slug: string | undefined): WorkShowcaseSummary | undefined {
  const norm = normalizeWorkSlug(slug);
  return WORKS_SHOWCASE_SUMMARIES.find((item) => item.slug === norm);
}

export function findRetiredWorkRedirect(slug: string | undefined): RetiredWorkRedirect | undefined {
  const norm = normalizeWorkSlug(slug);
  return RETIRED_WORKS_REDIRECTS.find((item) => item.slug === norm);
}

export function workShowcasePaths(): string[] {
  return WORKS_SHOWCASE_SUMMARIES.map((item) => item.routePath);
}

export interface WorkShowcaseRouteMeta {
  title: string;
  description?: string;
  articleDescription?: string;
  headline?: string;
  ogType?: 'article' | 'profile';
  datePublished?: string;
  ogImage?: string;
  ogImageAlt?: string;
  schemaType?: 'Article' | 'ProfilePage' | 'CollectionPage' | 'ImageObject';
}

export function workShowcaseMeta(slug: string | undefined): WorkShowcaseRouteMeta {
  const summary = findWorkShowcaseSummary(slug);
  if (!summary) {
    return { title: 'Work Not Found | Dan Mercede' };
  }
  return {
    title: `${summary.title} | Works | Dan Mercede`,
    description: summary.metaDescription,
    articleDescription: summary.metaDescription,
    headline: summary.title,
    ogType: 'article',
    ...(summary.date ? { datePublished: summary.date } : {}),
    ...(summary.ogImage ? { ogImage: summary.ogImage, ogImageAlt: summary.ogImageAlt } : {}),
    schemaType: 'Article',
  };
}
