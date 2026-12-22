/**
 * Structured data payload for www.danmercede.com/speaking.
 * Rules enforced:
 * - Strict separation between delivered past talks and accepted upcoming talks.
 * - Zero long dashes, zero unverified metrics or unattributed finalist ratios,
 *   zero undelivered conference citations, and "$3M+" P&L parity.
 * - Workshop prices appear only in WORKSHOP_FEE_BANDS, which render only once Dan
 *   sets real values (n1956); workshop inquiries route to /connect; direct
 *   organizer speaking inquiries use mailto:contact@danmercede.com?subject=Speaking%20inquiry.
 */

export const SPEAKING_IDENTITY = {
  role: 'Operator and systems builder',
  tagline: 'Operator and systems builder. I turn AI experiments into workflows teams can actually run.',
  microBio50w:
    'Dan Mercede is an operator and systems builder who turns AI experiments into workflows teams can run without losing control. He rose from sales to general manager at 24 Hour Fitness, with full $3M+ P&L responsibility. He builds fail-closed AI engineering gates and open-source tools (failclosed, schemafit, mcp-context-budget), spoke at Neo4j NODES 2026, and leads an OpsWorld 2027 workshop.',
  standardBio100w:
    'Dan Mercede is an operator, systems builder, and Principal AI Systems Engineer at Orion Intelligence Agency focused on making AI workflows safe to own in production. Before building AI infrastructure, he rose from sales to general manager at 24 Hour Fitness, with full $3M+ P&L responsibility, after fifteen years across sales and financial operations (representing Apple as a field sales rep with Mosaic Sales Solutions and Diageo via Mosaic, 2006-2009, and financial reporting and analysis at Nestle USA, 2011-2014). Today he builds deterministic guardrails for agentic engineering: failclosed (AI code-review merge gates), schemafit (structured-output CI linting), mcp-context-budget (static MCP token governance), and Proctor (UiPath AgentHack 2026 finalist). He spoke at NODES 2026 by Neo4j and leads a hands-on workshop at OpsWorld 2027.',
  spokenIntro30s:
    'Our next speaker is Dan Mercede, an operator and systems builder who rose from sales to general manager at 24 Hour Fitness, with full $3M+ P&L responsibility, before building AI reliability tooling like failclosed, schemafit, and mcp-context-budget. After speaking at Neo4j NODES 2026 and ahead of his OpsWorld 2027 workshop, Dan focuses on turning fragile AI demos into governed workflows teams can actually run. Please welcome Dan Mercede.',
  businessAddress: 'Orion Intelligence Agency, LLC, 46 Shopping Plaza, Chagrin Falls, OH 44022',
} as const;

export const DELIVERED_TALKS = [
  {
    id: 'nodes-2026',
    status: 'DELIVERED' as const,
    label: 'Past Speaking (Delivered)',
    event: 'NODES 2026 by Neo4j',
    date: '2026-11-12',
    displayDate: 'November 12, 2026',
    time: '11:30 AM PST',
    track: 'Data Intelligence',
    format: 'Conference talk (25 minutes)',
    location: 'Online (Global)',
    title: "Don't Flatten the Tree: Ingesting Branched Conversations into a Knowledge Graph",
    summary:
      'Presented branch-preserving conversation ingestion patterns in Neo4j that keep edited or forked LLM threads isolated during retrieval instead of flattening history.',
    speakerPageUrl: 'https://neo4j.com/nodes/speakers/dan-mercede/',
    recordingUrl: 'https://www.youtube.com/watch?v=UNQyEG5QIO0',
    embedUrl: 'https://www.youtube.com/embed/UNQyEG5QIO0',
    videoId: 'UNQyEG5QIO0',
    companionGuideHref: '/guides/preserving-conversation-branches-neo4j',
  },
] as const;

// One structured-data identity for the OpsWorld 2027 session: the companion page
// owns the Event @id and url, /speaking references the same node, and both read
// the schedule from here so a reschedule cannot leave two dates in the markup.
export const OPSWORLD_2027_EVENT = {
  id: 'https://www.danmercede.com/workshops/opsworld-2027#event',
  url: 'https://www.danmercede.com/workshops/opsworld-2027',
  startIso: '2027-02-09T13:00:00-08:00',
  endIso: '2027-02-09T13:50:00-08:00',
} as const;

export const ACCEPTED_FUTURE_TALKS = [
  {
    id: 'opsworld-2027',
    status: 'ACCEPTED_UPCOMING' as const,
    label: 'Upcoming Speaking (Accepted & Confirmed)',
    event: 'OpsWorld 2027',
    sessionId: '1383394',
    date: '2027-02-09',
    displayDate: 'February 9, 2027',
    time: '1:00 PM - 1:50 PM PST',
    format: '50-minute hands-on workshop',
    location: 'Santa Clara Convention Center, Santa Clara, CA',
    coLocatedWith: 'DeveloperWeek 2027',
    title: 'Close Incidents With Solution Docs and Check Runbook Freshness',
    summary:
      'Hands-on architecture workshop on closing production incidents with committed solution documents and enforcing runbook freshness contracts in weekly mechanical checks.',
    scheduleUrl: 'https://www.developerweek.com/opsworld/#sessions',
    cta: 'OpsWorld sessions',
    companionPageHref: '/workshops/opsworld-2027',
  },
] as const;

// By id, never by position: a talk listed ahead of it must not swap its details.
// Throws, so a removed or renamed talk fails the build instead of shipping another's.
export function findTalk<T extends { id: string }>(talks: readonly T[], id: string): T {
  const talk = talks.find((t) => t.id === id);
  if (!talk) throw new Error(`findTalk: no talk with id "${id}".`);
  return talk;
}

export const STAGE_PROOF_STRIP = [
  {
    label: 'Accepted Upcoming Workshop',
    value: 'OpsWorld 2027',
    detail: 'Feb 9, 2027 · Santa Clara, CA (50m workshop)',
    href: 'https://www.developerweek.com/opsworld/#sessions',
  },
  {
    label: 'Delivered Conference Talk',
    value: 'NODES 2026 by Neo4j',
    detail: 'Nov 12, 2026 · Full official recording live',
    href: 'https://www.youtube.com/watch?v=UNQyEG5QIO0',
  },
  {
    label: 'Competition Recognition',
    value: 'UiPath AgentHack 2026 Finalist',
    detail: 'Track 3 (UiPath Test Cloud) for Proctor',
    href: '/works/proctor/',
  },
  {
    label: 'Public Engineering Guides',
    value: '13 Video Walkthrough Guides',
    detail: 'Reproducible OSS and hackathon demos',
    href: '/proof',
  },
] as const;

export type TalkAudienceCategory = 'Conference Engineering' | 'Tech Leadership & Ops';

export interface SignatureTalk {
  id: string;
  title: string;
  category: TalkAudienceCategory;
  formats: string[];
  audience: string;
  summary: string;
  liveDemoMechanism: string;
  proofLinks: { label: string; href: string }[];
}

export const SIGNATURE_TALKS: readonly SignatureTalk[] = [
  {
    id: 'TALK-01',
    title: 'Fail-Closed, Failed Open: Building AI Review Gates That Actually Catch Defects',
    category: 'Conference Engineering',
    formats: ['30m conference talk', '45m deep dive', '10m meetup demo'],
    audience: 'Staff engineers, platform engineering, and DevSecOps teams',
    summary:
      'Why green unit tests and advisory LLM code-review verdicts quietly admit broken changes, and how to build a merge-admission gate that treats reviewer output as untrusted.',
    liveDemoMechanism:
      'Synthetic PR fixture where an LLM reviewer emits contradictory or truncated JSON; failclosed halts MERGE_READY fail-closed and writes a verifiable receipt.',
    proofLinks: [
      { label: 'failclosed on GitHub', href: 'https://github.com/OrionArchitekton/failclosed' },
      { label: '/works/failclosed/', href: '/works/failclosed/' },
      { label: 'CI failure walkthrough video', href: 'https://www.youtube.com/watch?v=ei6jkFlhijA' },
    ],
  },
  {
    id: 'TALK-02',
    title: "Don't Flatten the Tree: Branch-Aware Conversation Pipelines & Knowledge Graphs",
    category: 'Conference Engineering',
    formats: ['25m conference talk', '45m engineering talk'],
    audience: 'AI infrastructure, RAG/GraphRAG, and data engineering teams',
    summary:
      'Flattening edited or retried AI threads corrupts downstream retrieval. Learn idempotent graph ingestion patterns that keep sibling conversation branches cleanly isolated.',
    liveDemoMechanism:
      'Offline branch-preserving parser and Neo4j Cypher retrieval proving sibling branches remain scoped during context lookup.',
    proofLinks: [
      { label: 'NODES 2026 full video', href: 'https://www.youtube.com/watch?v=UNQyEG5QIO0' },
      { label: 'Neo4j speaker page', href: 'https://neo4j.com/nodes/speakers/dan-mercede/' },
      { label: 'Companion Neo4j guide', href: '/guides/preserving-conversation-branches-neo4j' },
    ],
  },
  {
    id: 'TALK-03',
    title: 'Budget Before You Build: Static CI Gates & Token Economics for MCP Agent Surfaces',
    category: 'Conference Engineering',
    formats: ['25m conference talk', '45m tutorial'],
    audience: 'MCP maintainers, AI tooling teams, and engineering managers',
    summary:
      'Unbounded MCP tool schemas silently exhaust context windows and fail provider JSON-schema checks at runtime. Enforce static context budgets and cross-provider linting in CI.',
    liveDemoMechanism:
      'CLI run failing CI when MCP tool definitions exceed token budgets or break a rule in the static rule packs for OpenAI, Anthropic, Gemini, Mistral, and Cohere.',
    proofLinks: [
      { label: 'mcp-context-budget (PyPI)', href: 'https://pypi.org/project/mcp-context-budget/' },
      { label: 'schemafit (PyPI)', href: 'https://pypi.org/project/schemafit/' },
      { label: '471-session cache guide', href: '/guides/where-claude-code-usage-goes' },
    ],
  },
  {
    id: 'TALK-04',
    title: 'Stop Trusting Agent Summaries: Behavioral Contracts, Atomic Leases, and Receipts',
    category: 'Tech Leadership & Ops',
    formats: ['30-45m talk', '50m workshop preview'],
    audience: 'Engineering leaders, SREs, and teams running multi-agent automation',
    summary:
      'Operating a $3M+ business taught one durable rule: automation fails where ownership is vague. Separate agent self-reports from behavioral invariants, atomic task leases, and fresh runbooks.',
    liveDemoMechanism:
      'Behavioral regression check (Proctor) catching silent agent degradation plus atomic task-claim contention and runbook freshness validation.',
    proofLinks: [
      { label: 'Proctor demo (YouTube)', href: 'https://youtu.be/GaTzq_fDmqU' },
      { label: '/works/proctor/', href: '/works/proctor/' },
      { label: 'OpsWorld 2027 session', href: 'https://www.developerweek.com/opsworld/#sessions' },
    ],
  },
] as const;

export interface CorporateWorkshop {
  id: string;
  name: string;
  duration: string;
  audience: string;
  capacity: string;
  summary: string;
  curriculum: string[];
  deliverables: string[];
  availabilityNote: string;
}

export const CORPORATE_WORKSHOPS: readonly CorporateWorkshop[] = [
  {
    id: 'WORKSHOP-A',
    name: 'AI Merge Gates, Behavioral Contracts, and MCP Cost Budgets in 90 Minutes',
    duration: '90 minutes (live remote or onsite)',
    audience: 'Engineering Leads, Staff/Principal Engineers, Platform and DevSecOps teams',
    capacity: 'Up to 25 engineers',
    summary:
      'Fixed-scope engineering sprint equipping your team to block ambiguous AI code reviews, lint cross-provider LLM schemas, and cap MCP context overhead in CI.',
    curriculum: [
      '00-20m: Why green unit tests and advisory LLM reviewers fail open (failclosed pattern)',
      '20-50m: Hands-on behavioral invariants over vibe evals (Proctor deterministic lab)',
      '50-75m: Static MCP budget and 5-provider schema linting in CI (mcp-context-budget + schemafit)',
      '75-90m: Team CI gate adoption checklist and negative-canary verification',
    ],
    deliverables: [
      'Runnable drop-in CI gate templates (MIT, zero vendor lock-in)',
      'Negative-canary verification script proving each gate blocks synthetic drift',
      'Team CI rollout checklist',
    ],
    availabilityNote: 'Available for remote and onsite engineering team bookings.',
  },
  {
    id: 'WORKSHOP-B',
    name: 'Production Agent Hardening: Incident Closure, Runbook Freshness, and Governed Handoffs',
    duration: 'Half-day (3 hours)',
    audience: 'Engineering Managers, SRE, and AI Platform/Ops teams',
    capacity: 'Up to 20 engineers',
    summary:
      'Extended engineering architecture lab productizing the OpsWorld 2027 runbook freshness and incident-as-code methodology against your own team workflows.',
    curriculum: [
      'Block 1 (45m): Incident-as-code closure and mechanical runbook freshness CI contracts',
      'Block 2 (45m): Receipt-first mutation gates, negative-canary testing, and atomic task leases',
      'Block 3 (60m): Live architecture review on participants own agent workflow and CI surface',
      'Wrap (30m): Hardening backlog and 14-day implementation plan',
    ],
    deliverables: [
      'Runbook freshness validator and incident-closure template',
      'Fail-closed review gate + receipt ledger reference repo',
      'Written architecture review notes for participant workflows',
    ],
    availabilityNote: 'Q1 2027 engineering lab scheduling open by direct inquiry.',
  },
] as const;

// Workshop fee bands (n1956, Dan 2026-12-18). Each band is a USD range for one
// private workshop in CORPORATE_WORKSHOPS. The block on /speaking renders ONLY
// bands with both bounds set to real values; while every bound is null the block
// renders nothing. Set both bounds or neither (tests/speakingWorkshop.test.ts).
export interface WorkshopFeeBand {
  workshopId: string;
  label: string;
  minUsd: number | null;
  maxUsd: number | null;
}

export const WORKSHOP_FEE_BANDS: readonly WorkshopFeeBand[] = [
  // TODO(Dan): set minUsd and maxUsd for the 90-minute team workshop.
  { workshopId: 'WORKSHOP-A', label: '90-minute team workshop (up to 25 engineers)', minUsd: null, maxUsd: null },
  // TODO(Dan): set minUsd and maxUsd for the half-day engineering lab.
  { workshopId: 'WORKSHOP-B', label: 'Half-day engineering lab (up to 20 engineers)', minUsd: null, maxUsd: null },
];

const isRealAmount = (n: number | null): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

// Fail closed: a band shows only with two positive finite bounds in order.
export function publishableFeeBands(bands: readonly WorkshopFeeBand[]): WorkshopFeeBand[] {
  return bands.filter((b) => isRealAmount(b.minUsd) && isRealAmount(b.maxUsd) && b.minUsd <= b.maxUsd);
}

// Fixed locale so the build-time render and the browser render agree.
const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const formatUsd = (n: number): string => USD.format(n);

// Testimonials (n1956). Only real, attributable quotes: every entry needs the
// quote, the person's name, role and organization, and a public https source
// where the quote can be checked. Ships empty; an empty list renders nothing.
// Never add a paraphrase, a composite, or an unattributed quote.
export interface SpeakingTestimonial {
  quote: string;
  name: string;
  role: string;
  organization: string;
  sourceUrl: string;
}

// TODO(Dan): add real testimonials here, each with its public source URL.
export const SPEAKING_TESTIMONIALS: readonly SpeakingTestimonial[] = [];

const filled = (v: unknown): boolean => typeof v === 'string' && v.trim().length > 0;
const isHttpsUrl = (v: string): boolean => {
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
};

export function publishableTestimonials(items: readonly SpeakingTestimonial[]): SpeakingTestimonial[] {
  return items.filter(
    (t) => filled(t.quote) && filled(t.name) && filled(t.role) && filled(t.organization) && filled(t.sourceUrl) && isHttpsUrl(t.sourceUrl),
  );
}

// Embedded clip (n1956): the public NODES 2026 recording on Neo4j's YouTube channel
// (oEmbed checked 2026-12-18: author Neo4j, embeddable). Set to null to hide.
export interface SpeakingClipData {
  videoId: string;
  title: string;
  caption: string;
}

const NODES_2026_TALK = findTalk(DELIVERED_TALKS, 'nodes-2026');

export const SPEAKING_CLIP: SpeakingClipData | null = {
  videoId: NODES_2026_TALK.videoId,
  title: NODES_2026_TALK.title,
  caption: 'NODES 2026 by Neo4j, November 12, 2026. Full official recording.',
};

export const ORGANIZER_PRESS_KIT = {
  oneSheetPath: '/assets/Speaking_One_Sheet.pdf',
  oneSheetSizeLabel: '104 KB',
  oneSheetSha256: 'd5a289fe39c706614e1a9261749696f5de03ba5a18d55606e55645d2ac8f127a',
  pressKitZipFilename: 'dan-mercede-press-kit.zip',
  cleanPortraits: [
    {
      label: 'Square Headshot (1200x1200 PNG)',
      filename: 'dan-mercede-headshot-square-1200x1200.png',
    },
    {
      label: 'Square Avatar / Sessionize (400x400 PNG)',
      filename: 'dan-mercede-headshot-square-400x400.png',
    },
    {
      label: 'Portrait (1080x1350 PNG)',
      filename: 'dan-mercede-headshot-portrait-1080x1350.png',
    },
    {
      label: 'Widescreen Card (1600x900 JPG)',
      filename: 'dan-mercede-16x9-navy.jpg',
    },
  ],
  avRider:
    '1080p HDMI or screen-share (16:9), wireless lavalier or handheld microphone, and local offline MP4 demo fallback loaded in advance so live terminal and graph walkthroughs survive venue Wi-Fi drops.',
  directInquiryHref: 'mailto:contact@danmercede.com?subject=Speaking%20inquiry',
} as const;

export const SPEAKING_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': 'https://www.danmercede.com/speaking#webpage',
      url: 'https://www.danmercede.com/speaking',
      name: 'Speaking & Technical Workshops: Dan Mercede',
      about: { '@id': 'https://www.danmercede.com/#person' },
      isPartOf: { '@id': 'https://www.danmercede.com/#website' },
    },
    {
      '@type': 'VideoObject',
      '@id': 'https://www.danmercede.com/speaking#nodes-2026-video',
      name: "Don't Flatten the Tree: Ingesting Branched Conversations into a Knowledge Graph",
      description:
        'Neo4j NODES 2026 conference talk by Dan Mercede on ingesting branched LLM conversations into a Neo4j knowledge graph without losing branch identity.',
      uploadDate: '2026-11-23',
      embedUrl: 'https://www.youtube.com/embed/UNQyEG5QIO0',
      contentUrl: 'https://www.youtube.com/watch?v=UNQyEG5QIO0',
      author: { '@id': 'https://www.danmercede.com/#person' },
    },
    {
      '@type': 'Event',
      '@id': OPSWORLD_2027_EVENT.id,
      name: 'OpsWorld 2027: Close Incidents With Solution Docs and Check Runbook Freshness',
      startDate: OPSWORLD_2027_EVENT.startIso,
      endDate: OPSWORLD_2027_EVENT.endIso,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: 'Santa Clara Convention Center',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Santa Clara',
          addressRegion: 'CA',
          addressCountry: 'US',
        },
      },
      performer: { '@id': 'https://www.danmercede.com/#person' },
      url: OPSWORLD_2027_EVENT.url,
    },
    {
      '@type': 'Event',
      '@id': 'https://www.danmercede.com/speaking#nodes-2026',
      name: "NODES 2026 by Neo4j: Don't Flatten the Tree: Ingesting Branched Conversations into a Knowledge Graph",
      startDate: '2026-11-12T11:30:00-08:00',
      eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      performer: { '@id': 'https://www.danmercede.com/#person' },
      url: 'https://neo4j.com/nodes/speakers/dan-mercede/',
    },
  ],
} as const;
