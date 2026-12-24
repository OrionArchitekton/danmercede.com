import { Venture, Belief, Resource, CaseStudy, Work, Guide, Diagram, EvidenceTier } from './types';
import { THOUGHTS } from './constants.generated';
import { GUIDES } from './constants.guides.generated';
import { THOUGHTS_META, GUIDES_META, DIAGRAMS_META, NOTES_SEO } from './constants.meta.generated';
import { WORKS_SHOWCASE_SUMMARIES } from './worksShowcaseIndex';
import { isThinEssay } from './essayIndexing';

// Primary nav (2026-09-29 site audit): what a visitor came for, not the site's
// internal categories. The logo is the home link. Secondary surfaces live in
// FOOTER_LINKS so nothing becomes unreachable (tests/navigation.test.ts).
export const NAV_ITEMS = [
  { label: 'Work', path: '/works' },
  { label: 'Writing', path: '/thoughts' },
  { label: 'Guides', path: '/guides' },
  { label: 'Proof', path: '/proof' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/connect' },
];

// The weekly newsletter, published on LinkedIn (URL verified 2026-09-29 from a
// published edition's newsletter link).
export const NEWSLETTER = {
  name: 'Fail-Closed Notes',
  href: 'https://www.linkedin.com/newsletters/fail-closed-notes-7477834312608866304',
};

export const IDENTITY_ROLE = "Operator and systems builder";
export const IDENTITY_LINE = "Operator and systems builder. I turn AI experiments into workflows teams can actually run.";

export type FooterLinkGroup = 'explore' | 'profiles' | 'ecosystem';

export const FOOTER_LINKS: { label: string; href: string; group: FooterLinkGroup }[] = [
  { label: 'Speaking', href: '/speaking', group: 'explore' },
  { label: 'Notes', href: '/notes', group: 'explore' },
  { label: 'Diagrams', href: '/diagrams', group: 'explore' },
  { label: 'RSS', href: '/feed.xml', group: 'explore' },
  // "Newsletter", not "Subscribe": the footer also renders on the identity-only /about.
  { label: 'Newsletter', href: NEWSLETTER.href, group: 'explore' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/danmercede/', group: 'profiles' },
  { label: 'GitHub (OrionArchitekton)', href: 'https://github.com/OrionArchitekton', group: 'profiles' },
  { label: 'Dev.to (@danmercede)', href: 'https://dev.to/danmercede', group: 'profiles' },
  { label: 'X (@danmercede)', href: 'https://x.com/danmercede', group: 'profiles' },
  { label: 'YouTube (@danmercede)', href: 'https://www.youtube.com/@danmercede', group: 'profiles' },
  { label: 'Sessionize', href: 'https://sessionize.com/dan-mercede/', group: 'profiles' },
  { label: 'Ecosystem', href: '/ecosystem', group: 'ecosystem' },
  { label: 'Cosmocrat OS: the Orion tools', href: 'https://www.cosmocrat.ai/tools', group: 'ecosystem' },
];

// Curated entry points; these link to existing content without changing the lists.
const START_HERE_ESSAY = featuredEssays(['2026-09-30-the-knowledge-graph-my-agents-stopped-asking'])[0];
export const WORKS_START_HERE: { title: string; href: string; description?: string }[] = [
  {
    title: 'Proctor',
    href: '/works/proctor/',
    description: 'QA for non-deterministic AI automations. UiPath AgentHack 2026 finalist.',
  },
  {
    title: 'Cosmocrat OS',
    href: 'https://www.cosmocrat.ai/docs',
    description: 'Independent Orion tools and a pinned Starter preview for handing over development evidence.',
  },
  {
    title: START_HERE_ESSAY.title,
    href: `/thoughts/${START_HERE_ESSAY.slug}`,
  },
];

export const UPCOMING_SPEAKING = {
  label: "Upcoming Speaking",
  event: "OpsWorld 2027",
  date: "February 9, 2027",
  // Organizer's slot (DevNetwork, 2026-11-09): Tue 2027-02-09, 1:00-1:50 PM PST, Santa Clara
  // Convention Center. The organizer set the format to a hands-on workshop on 2026-11-10.
  time: "1:00 PM PST",
  format: "50-minute hands-on workshop",
  location: "Santa Clara, CA",
  title: "Close Incidents With Solution Docs and Check Runbook Freshness",
  detail: "A hands-on workshop, co-located with DeveloperWeek 2027: close each incident with a committed solution doc, and keep runbooks current with freshness fields and weekly mechanical checks.",
  // Proof: OpsWorld's own sessions page lists this session (Tuesday, Feb 9, 1:00 PM, OpsWorld
  // Stage) with Dan as the speaker and his current company. The schedule renders client-side;
  // checked in a rendered browser on 2026-11-12.
  href: "https://www.developerweek.com/opsworld/#sessions",
  cta: "OpsWorld sessions",
};

export const SPEAKING = {
  label: "Past Speaking",
  event: "NODES 2026 by Neo4j",
  date: "November 12, 2026",
  // Published slot, verified against the live agenda 2026-09-01:
  // datetime="2026-11-12T19:30:00+00:00" (19:30-20:00 UTC), Americas panel.
  time: "11:30 AM PST",
  track: "Data Intelligence",
  title: "Don't Flatten the Tree: Ingesting Branched Conversations into a Knowledge Graph",
  detail: "Spoke at Neo4j's global developer conference on ingesting branched LLM conversation history into a production knowledge graph, with the patterns that keep it idempotent and re-runnable.",
  // The canonical Neo4j speaker page (self-canonical, robots index,follow). This is
  // the credential-proof target: neo4j.com/nodes/ itself carries zero mentions of Dan.
  // Mirrored into Person.sameAs in index.html per docs/identity-contract.md.
  href: "https://neo4j.com/nodes/speakers/dan-mercede/",
  cta: "Speaker profile",
  // Delivered live on November 12, 2026; the speaker-contest registration link was removed
  // the same day through docs/runbooks/nodes-speaking-promotion.md.
};

export const BELIEFS: Belief[] = [
  { statement: "Intelligence augments humans", detail: "Operator authority stays in the loop." },
  { statement: "Trust requires traceability", detail: "If it can’t be audited, it can’t be trusted." },
  { statement: "Automation must be governed", detail: "Fail closed. Log everything. Degrade safely." },
];

export const VENTURES: Venture[] = [
  {
    name: "Cosmocrat",
    role: "Governed AI Operating System",
    description: "Cosmocrat OS is a family of tools and operating practices for AI work under human direction. Independently released Orion tools support coordination, context continuity and verification.",
    ecosystemRole: "Cosmocrat OS connects independent tools, versioned Starter previews and guides. Its governance kernel has a separate, narrow policy and decision-receipt boundary; execution remains outside it.",
    systemRelationship: "Cosmocrat OS originated in the private Orion Estate. Family membership does not establish kernel integration, runtime adoption or a shared support boundary.",
    operatingConstraints: "The governance kernel has a narrow policy and decision-receipt boundary. Independent tools retain their own enforcement, execution and support scope; family membership does not establish kernel integration.",
    status: "GOVERNED AI OS · CORE",
    logo: "/cosmocrat-.png",
    slug: "cosmocrat",
    link: "https://www.cosmocrat.ai"
  },
  {
    name: "Orion Intelligence Agency",
    role: "SMB AI Strategy & Consulting",
    description: "Orion Intelligence Agency helps small and mid-sized operators turn one high-friction workflow into an AI-assisted system the team can run: start with a fixed-scope Readiness Scan, then ship one scoped implementation sprint with clean ownership handoff.",
    ecosystemRole: "Orion Intelligence Agency (OIA) is the SMB AI strategy and implementation arm where Dan serves as Principal AI Systems Engineer. Diagnostic-first model: start with a fixed-scope Readiness Scan, then move into scoped implementation sprints for one workflow at a time.",
    systemRelationship: "OIA is the commercial delivery lane for operators who need one workflow shipped, adopted, and owned. Cosmocrat remains the Governed AI Operating System product when a control-plane substrate is the right fit.",
    operatingConstraints: "SMB-focused. Diagnostic-first: fixed-scope Readiness Scan before scoped implementation sprints, with optional quarterly refresh and zero forced monthly retainers.",
    status: "SMB CONSULTING · LIVE",
    logo: "/oia-shield-only-dark.png",
    slug: "orion-intelligence",
    // Same campaign-tag convention as READINESS_SCAN (hub CTAs), so OIA sees this referral.
    link: "https://www.orionintelligenceagency.com/?utm_source=danmercede.com&utm_medium=hub_cta&utm_campaign=ecosystem"
  },
  {
    name: "Orion Apex Capital",
    role: "Ownership & Systems Architecture",
    description: "Orion Apex Capital is a systems architecture and holding firm that originates, owns, and governs Cosmocrat, the Governed AI Operating System.",
    ecosystemRole: "Orion Apex Capital is the holding and architecture firm responsible for originating, owning, and governing the ecosystem’s intelligence systems.",
    systemRelationship: "OAC is the origin authority of Cosmocrat and oversees how the operating system is deployed, validated, and capitalized across domains.",
    operatingConstraints: "Ownership and architecture only. Not a services firm. Not a product marketplace.",
    status: "OWNERSHIP · ARCHITECTURE",
    logo: "/01-OAC-stacked_primary_white-transparent_sm.png",
    slug: "orion-apex-capital",
    link: "https://www.orionapexcapital.com"
  }
];

import {
  OIA_TRACK_B_LIVE,
  AI_RELIABILITY_TARGET_URL,
  AI_RELIABILITY_FALLBACK_URL,
  resolveTrackBBridgeHref,
} from './analytics/oiaBridgeConfig';
export {
  OIA_TRACK_B_LIVE,
  AI_RELIABILITY_TARGET_URL,
  AI_RELIABILITY_FALLBACK_URL,
  resolveTrackBBridgeHref,
};

export const READINESS_SCAN = {
  cta: "Work with OIA on one workflow",
  deliverables: [
    "Workflow readiness map",
    "Failure-mode heatmap",
    "Ownership and handoff plan",
    "30/60/90 rollout roadmap",
  ],
  href: "https://www.orionintelligenceagency.com/readiness-scan?utm_source=danmercede.com&utm_medium=hub_cta&utm_campaign=readiness_scan",
};

// Track B bridge routing is gated behind VITE_OIA_TRACK_B_LIVE=true (default false)
// so hub referrals continue routing cleanly to the live Readiness Scan endpoint with
// preserved Track B attribution UTMs until an explicit flip is approved.
export const AI_RELIABILITY_BRIDGE = {
  cta: "AI reliability sprints via OIA",
  targetHref: AI_RELIABILITY_TARGET_URL,
  fallbackHref: AI_RELIABILITY_FALLBACK_URL,
  live: OIA_TRACK_B_LIVE,
  href: resolveTrackBBridgeHref(),
} as const;

// Offer path (Dan n1956 item 1, 2026-12-18; a CONVERSION change, not a discovery
// intervention). Every commercial CTA on the hub (offer, hire, audit, readiness)
// routes through AI_RELIABILITY_BRIDGE.href, so the Track B flag moves them together.
// The audit facts are quoted verbatim from
// https://www.orionintelligenceagency.com/ai-reliability as read 2026-12-18T16:48Z.
// OIA owns the offer; when that page changes, change these with it.
// TODO(Dan): confirm with OIA (via master) that the hub may state the price and the
// delivery window; if not, drop `price` and `terms` from the live line.
export const AI_RELIABILITY_AUDIT = {
  name: '1-Workflow AI Reliability Audit',
  price: '$1,500',
  terms: 'One-time fixed fee (5 business days delivery)',
  scope: 'Remote review of 1 LLM or MCP workflow repository covering JSON-Schema contracts, tool ceilings, prompt/model drift points, and escalation boundaries',
} as const;

export interface OfferPathCopy {
  href: string;
  cta: string;
  line: string;
  home: string;
  detail: string;
}

// Live: the bridge lands on /ai-reliability, so the copy names the audit. Off: the
// bridge lands on the Readiness Scan page, so the copy stays neutral and claims no
// audit fact that page does not sell.
export function offerPath(live: boolean): OfferPathCopy {
  const a = AI_RELIABILITY_AUDIT;
  if (live) {
    return {
      href: resolveTrackBBridgeHref(true),
      cta: `${a.name} via OIA`,
      line: `Hardening a live model or tool workflow? Orion Intelligence Agency's ${a.name} is a ${a.scope.charAt(0).toLowerCase()}${a.scope.slice(1)}. ${a.price}. ${a.terms}.`,
      home: `I work through Orion Intelligence Agency on fixed-scope AI workflows: start with the ${a.name}, then ship one workflow your team can run and own, with zero forced retainers.`,
      detail: `${a.price} · ${a.terms}`,
    };
  }
  return {
    href: resolveTrackBBridgeHref(false),
    cta: READINESS_SCAN.cta,
    line: 'Orion Intelligence Agency scopes one workflow at a time, starting with a Readiness Scan.',
    home: 'I work through Orion Intelligence Agency on fixed-scope AI workflows: start with a Readiness Scan, then ship one workflow your team can run and own, with zero forced retainers.',
    detail: READINESS_SCAN.deliverables.join(' · '),
  };
}

export const OFFER_PATH = offerPath(OIA_TRACK_B_LIVE);

// Hub-side /thoughts lane grouping (the authority-router 'operating journal' view).
// Lanes are a HAND-AUTHORED curation, ORTHOGONAL to the substrate-derived `category`
// badge (which stays on each card). It touches neither the substrate nor the
// generated bundle. Curated lanes list explicit slugs; the default lane (Governed AI)
// catches every essay not claimed by another lane, so no post is ever dropped. Two
// lanes ship EMPTY by design: Workflow Ownership fills later via the /thoughts
// authoring rail; Public Signals routes to danmercede.online.
export interface ThoughtLane {
  name: string;
  blurb: string;
  slugs?: readonly string[];
  isDefault?: boolean;
  emptyNote?: string;
  externalHref?: string;
}
export const THOUGHT_LANES: readonly ThoughtLane[] = [
  {
    name: 'Operator Notes',
    blurb: 'Lived execution, business lessons, and the work patterns behind the systems.',
    slugs: [
      '2026-07-03-architecture-fit-is-not-business-justification',
      '2026-06-29-the-alibi-of-a-green-gate',
      '2026-06-24-verify-the-verifier-v2',
      '2026-05-12-posted-is-not-published',
      '2026-05-05-gated-substrate-is-a-pinned-sha',
      '2026-04-28-content-has-a-substrate-too',
      '2026-03-10-extraction-without-a-frozen-contract',
    ],
  },
  {
    name: 'Governed AI',
    blurb: 'Fail-closed systems, receipts, authority, and the controls that make AI trustworthy.',
    isDefault: true,
  },
  {
    name: 'Workflow Ownership',
    blurb: 'Turning AI from experiments into workflows a team owns, the bridge into hands-on work.',
    slugs: [
      '2026-08-10-five-tests-between-an-ai-demo-and-an-owned-workflow',
      '2026-07-27-the-machines-came-back',
      '2026-07-20-nobody-owned-the-workflow',
    ],
  },
  {
    name: 'Public Signals',
    blurb: 'Shorter working notes and market observations, posted as they happen.',
    slugs: [],
    emptyNote: 'Short working notes live in the /notes archive.',
    externalHref: '/notes',
  },
  {
    name: 'Archive',
    blurb: 'Older pieces that still matter but are not the current front door.',
    slugs: [
      '2026-02-17-why-enterprise-ai-fails-at-runtime-not-capability',
    ],
  },
];

// Homepage intent-router: routes each visitor to the surface that fits their
// intent. danmercede.com is the authority router; OIA is the commercial lane.
// External SMB card points at the OIA readiness-scan; the rest are in-hub routes.
// Project status vocabulary (2026-09-29 site audit): one small, honest set so a
// competition build, a maintained library, and a running personal system are
// never flattened into one "shipped to production" claim.
export const WORK_STATUSES = [
  "Maintained open source",
  "Personal production",
  "Working prototype",
  "Demonstration or reference implementation",
  "Archived experiment",
] as const;
export type WorkStatus = (typeof WORK_STATUSES)[number];

// Homepage order puts the featured project first.
export const SELECTED_WORK = [
  {
    title: "Proctor",
    status: "Working prototype",
    summary: "Proctor checks new runs against an agent’s learned contract after a model or prompt change. It pauses consequential changes for human review.",
    href: "/works/proctor/",
    action: "Explore Proctor",
  },
  {
    title: "failclosed",
    status: "Maintained open source",
    summary: "A merge gate that catches a code reviewer contradicting its own findings.",
    href: "/works/failclosed/",
    action: "Inspect failclosed",
  },
  {
    title: "Production knowledge graph",
    status: "Personal production",
    summary: "What six months of keeping the branches of my agent conversations in Neo4j changed.",
    href: "/thoughts/2026-09-30-the-knowledge-graph-my-agents-stopped-asking",
    action: "Read the case",
  },
] as const satisfies readonly { title: string; status: WorkStatus; summary: string; href: string; action: string }[];

export const PROCTOR_FINALIST = {
  label: "Finalist, UiPath AgentHack 2026 (31 of 203 judged submissions, Track 3)",
  href: "https://forum.uipath.com/t/this-years-uipath-agenthack-finalist-teams-are-here/5762660",
};

// Independently verifiable upstream PR contributions (author: OrionArchitekton) and
// Dan-owned published registry packages surfaced compactly on the homepage.
export const UPSTREAM_PROOF_PRS = [
  {
    repo: "EleutherAI/lm-evaluation-harness",
    pr: "#3916",
    scope: "Gemma3 nested text_config max_length",
    href: "https://github.com/EleutherAI/lm-evaluation-harness/pull/3916",
  },
  {
    repo: "truera/trulens",
    pr: "#2536",
    scope: "Bedrock provider capability tests",
    href: "https://github.com/truera/trulens/pull/2536",
  },
  {
    repo: "truera/trulens",
    pr: "#2537",
    scope: "Cortex provider capability tests",
    href: "https://github.com/truera/trulens/pull/2537",
  },
  {
    repo: "punkpeye/fastmcp",
    pr: "#275",
    scope: "HEAD for /health and /ready",
    href: "https://github.com/punkpeye/fastmcp/pull/275",
  },
  {
    repo: "Arize-ai/openinference",
    pr: "#3238",
    scope: "Agno Pydantic JSON MIME type",
    href: "https://github.com/Arize-ai/openinference/pull/3238",
  },
] as const;

export const PUBLISHED_PACKAGES = [
  { name: "schemafit", registry: "PyPI", href: "https://pypi.org/project/schemafit/" },
  { name: "mcp-context-budget", registry: "PyPI", href: "https://pypi.org/project/mcp-context-budget/" },
  { name: "orion-handoff", registry: "PyPI", href: "https://pypi.org/project/orion-handoff/" },
  { name: "orion-phone", registry: "PyPI", href: "https://pypi.org/project/orion-phone/" },
  { name: "orion-worktree-report", registry: "PyPI", href: "https://pypi.org/project/orion-worktree-report/" },
  { name: "orion-browser-oss", registry: "PyPI", href: "https://pypi.org/project/orion-browser-oss/" },
  { name: "agent-demo-video", registry: "npm", href: "https://www.npmjs.com/package/agent-demo-video" },
] as const;

export const PRIMARY_VENTURES = ['Cosmocrat', 'Orion Intelligence Agency'];

// /about: the factual operating biography (2026-09-29 site audit). /about is an
// identity-only surface (tests/contentBoundary.test.ts): who Dan is and what he
// has done, never call-to-action copy. Operating facts mirror the Dan-confirmed
// master profile in dan-mercede-careers; recognition reuses the verified SPEAKING
// entry and the UiPath finalist source already cited on /proof.
export const ABOUT_BIO = {
  lead: "Operator first, then builder. I build AI workflows with clear ownership: the first working version, then the tools, controls, and handoffs that keep it running.",
  sections: [
    {
      heading: "Operating background",
      paragraphs: [
        "At 24 Hour Fitness from 2021 to 2025, I moved up from sales to General Manager of the Escondido club, where I owned a $3M+ annual P&L and led a team of about 20. I built the KPI dashboards and CRM automation the club ran on. I was named Sales Manager of the Year in 2022 and 2023, and General Manager of the Year in 2024.",
        "Before that I worked in sales and financial operations: representing Apple as a field sales rep with Mosaic Sales Solutions and Diageo via Mosaic (2006-2009), and financial reporting and analysis at Nestl\u00e9 USA (2011-2014). I hold a B.A. in Economics from Queen's University.",
      ],
    },
    {
      heading: "What I build now",
      paragraphs: [
        "Running a business showed me where automation breaks: nobody owns the workflow, so nobody notices when it drifts. I started building AI systems around that problem while still running the club, and have done it full time since 2025.",
        "I operate a private AI control plane (a decision kernel, an immutable receipt store, policy evaluation, and tracing) that has run continuously for months on a self-managed multi-node cluster. The reusable parts ship as open-source tools, including failclosed (merge admission for AI-written code), schemafit (structured-output schema linting, on PyPI), and mcp-context-budget (MCP tool-surface budget checks, on PyPI).",
        "From April to July 2026 I also worked as a contract architect on shared AI infrastructure for a multi-venture AI studio.",
      ],
    },
    {
      heading: "How I work",
      paragraphs: [
        "Operating responsibility taught me to measure what a system does, not what it promises. So I build the first version fast, put checks where a mistake would cost real money or trust, and hand the workflow to the people who run it.",
      ],
    },
  ],
  recognition: [
    {
      label: `Speaker, ${SPEAKING.event} (${SPEAKING.date}): ${SPEAKING.title}`,
      href: SPEAKING.href,
    },
    {
      label: "Finalist, UiPath AgentHack 2026 (Track 3, UiPath Test Cloud), for Proctor",
      href: PROCTOR_FINALIST.href,
    },
  ],
};

// /connect: the reasons to get in touch (2026-09-29 site audit). Email intents
// prefill a subject line; implementation work routes to OIA, the commercial path.
export const CONTACT_EMAIL = "contact@danmercede.com";
export const SPEAKING_CONTACT = {
  id: "speaking",
  label: "Speaking and workshops",
  detail: "Conference talks, workshops, meetups, and podcasts on running AI systems in production.",
  subject: "Speaking inquiry",
} as const;
export const SPEAKING_ONE_SHEET_PATH = "/assets/Speaking_One_Sheet.pdf";
export const RESUME_PDF_PATH = "/assets/Dan_Mercede_Resume.pdf";

export const RECRUITER_FAST_TRACK = {
  heading: "Recruiter & Role-Fit Fast-Track",
  headline: "Operator & Systems Builder | AI Adoption, Implementation & Business Operations",
  summary:
    "Open to full-time and contract roles in AI adoption, implementation, and business operations, alongside scoped consulting through Orion Intelligence Agency.",
  logistics:
    "US-based, remote-friendly. Happy to talk about running an operation, rolling out AI, and the engineering behind it. Prior studio architecture contract (April to July 2026) is NDA-protected on client name and terms; public technical proof is runnable at /proof.",
  proofPills: [
    "$3M+ annual P&L GM",
    "5 merged upstream OSS PRs",
    `${PUBLISHED_PACKAGES.length} PyPI / npm packages`,
    "NODES '26 · OpsWorld '27",
  ],
} as const;

export const CONTACT_INTENTS: {
  id: "employment" | "speaking" | "collaboration" | "implementation";
  label: string;
  detail: string;
  subject?: string;
  href?: string;
}[] = [
  // Order is Dan's n1863 call: AI reliability audits and advisory first, then
  // speaking and workshops, then open source. Role inquiries stay last; the
  // recruiter fast-track lives on the unlisted /roles page.
  {
    id: "implementation",
    label: "AI reliability audits and advisory",
    detail: "Scoped AI reliability gates, offline evals, and workflow sprints run through Orion Intelligence Agency.",
    href: AI_RELIABILITY_BRIDGE.href,
  },
  SPEAKING_CONTACT,
  {
    id: "collaboration",
    label: "Open source and collaboration",
    detail: "Issues, pull requests, and joint work on the open-source tools.",
    subject: "Collaboration",
  },
  {
    id: "employment",
    label: "Hiring or team roles",
    // Wording of 2026-12-22.
    detail: "I help teams adopt AI, improve operations and put new workflows into practice. I'm open to full-time and contract roles.",
    subject: "Role inquiry",
  },
];

// The role-inquiry intent, looked up by id so the /roles email link never
// depends on list order.
export const EMPLOYMENT_INTENT = CONTACT_INTENTS.find((i) => i.id === "employment")!;

// One href per intent, shared by ConnectPage and the /connect prerender.
export function contactHref(intent: { subject?: string; href?: string }): string {
  return intent.href ?? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(intent.subject ?? '')}`;
}

export const FOOTER_DATA = {
  role: IDENTITY_ROLE,
  jurisdiction: "United States",
};

export type ImageMeta = { alt: string; description?: string };

export const IMAGE_METADATA = {
  // Primary Spoken / Editorial / Studio Portraits
  "dan-mercede-executive-relaxed.webp": {
    alt: `Dan Mercede. ${IDENTITY_LINE}`,
    description: `Portrait of Dan Mercede. ${IDENTITY_LINE}`,
  },
  "dan-mercede-founder-headshot.png": {
    alt: `Dan Mercede. ${IDENTITY_LINE}`,
    description: `Portrait of Dan Mercede. ${IDENTITY_LINE}`,
  },
  "dan-mercede-founder-headshot-hero.webp": {
    alt: `Dan Mercede. ${IDENTITY_LINE}`,
    description: `Portrait of Dan Mercede. ${IDENTITY_LINE}`,
  },
  "dan-mercede-founder-working-landscape.webp": {
    alt: `Dan Mercede. ${IDENTITY_LINE}`,
    description: `Portrait of Dan Mercede. ${IDENTITY_LINE}`,
  },
} as const satisfies Record<string, ImageMeta>;

const basename = (src: string) => src.split("/").pop() || src;

export function getImageMeta(srcOrFilename: string): ImageMeta {
  const key = basename(srcOrFilename);
  const meta = (IMAGE_METADATA as Record<string, ImageMeta>)[key];

  if (!meta) {
    // Dev: fail loud. Prod: safe fallback.
    if (import.meta.env.DEV) {
      throw new Error(`Missing IMAGE_METADATA for: ${key}`);
    }
    return { alt: "Dan Mercede", description: undefined };
  }

  return meta;
}

export const RESOURCES: Resource[] = [
  // L3: Drift Guard
  {
    title: "Case Study Template",
    description: "Structured engagement template mapping findings to enforcement stack layers. Captures enforcement points deployed, behavioral drift metrics, containment thresholds, and quantified risk reduction tied to operational blast radius.",
    category: "template",
    fileName: "Case_Study_Template.docx",
    downloadLabel: "Blank template",
    filePath: "/assets/Case_Study_Template.docx",
    enforcementLayers: [1, 2, 3, 4],
    enforcementLayer: 3,
    riskDomain: "Operational blast radius, ISO 42001 A.8.4 compounded deviation from unconstrained autonomous behavior",
    gated: false,
    enforcementPoint: "Behavioral containment across time, authority decay enforcement",
    artifactType: "template",
    fileType: "docx",
    fileSize: "13 KB",
  },
  // L4: Gated Substrate
  {
    title: "Speaking One-Sheet",
    description: "One page for event organizers: bio, the upcoming OpsWorld 2027 workshop, the NODES 2026 talk, the UiPath AgentHack finalist result, four talk topics, and a direct speaking contact.",
    category: "sales-collateral",
    fileName: "Speaking_One_Sheet.pdf",
    downloadLabel: "Speaker one-sheet",
    filePath: SPEAKING_ONE_SHEET_PATH,
    enforcementLayers: [1, 2, 3, 4],
    enforcementLayer: 4,
    riskDomain: "Escalation rate, EU AI Act Article 14 / NIST AI RMF intelligence routing itself without substrate containment",
    gated: false,
    enforcementPoint: "Physical isolation at execution substrate, capability removal over restriction",
    artifactType: "one-sheet",
    fileType: "pdf",
    fileSize: "104 KB",
  },
  {
    title: "Candidate Resume (1-Page PDF)",
    description: "ATS-friendly public candidate resume (zero private PII): $3M+ annual P&L general management, AI systems architecture, 5 merged upstream open-source PRs, published PyPI/npm packages, and NODES 2026 / OpsWorld 2027 speaking.",
    category: "sales-collateral",
    fileName: "Dan_Mercede_Resume.pdf",
    downloadLabel: "Candidate resume (PDF)",
    filePath: RESUME_PDF_PATH,
    enforcementLayers: [1, 2, 3, 4],
    enforcementLayer: 4,
    riskDomain: "Public-safe hiring summary with zero private contact PII",
    gated: false,
    enforcementPoint: "Direct candidate screening artifact",
    artifactType: "one-sheet",
    fileType: "pdf",
    fileSize: "95 KB",
  },
];

// /proof groups (2026-09-29 site audit): commercial and speaking material is
// kept apart from evidence and reference resources, so a sales sheet never reads
// as a proof artifact. tests/proofStructure.test.ts pins the mapping.
export function proofGroupFor(resource: Resource): 'resources' | 'commercial' {
  return resource.category === 'sales-collateral' ? 'commercial' : 'resources';
}

// Leads every /case-studies/<slug> page (React render and prerender body) so a
// visitor landing from search sees the status before any architecture detail.
export const REFERENCE_ARCHITECTURE_NOTICE =
  'Illustrative reference architecture, not a client implementation or measured case study.';

export const CASE_STUDIES: CaseStudy[] = [
  {
    title: "Governed AI in Financial Services",
    slug: "financial-services",
    industry: "Financial Services",
    enforcementLayers: [1, 2],
    layerNames: ["Authority Gate", "Immutable Receipts"],
    description: "Pre-execution authority verification for trading operations and cryptographic attestation for state mutations. The pattern produces evidence relevant to SOC 2 and SOX controls; it does not by itself make a system compliant.",
    relatedWorkSlug: "algorithm-reviews",
    relatedWorkNote: "Inspect how a review agent signs a receipt and lets a reader verify the evidence behind its decision.",
    relatedDiagramSlug: "2026-02-17-audit-logs-vs-immutable-receipts",
    fileName: "Reference_Architecture_Financial_Services.docx",
    filePath: "/assets/Reference_Architecture_Financial_Services.docx",
    enforcementPoints: [
      "Pre-execution authority verification for trading operations",
      "Cryptographic attestation for state mutations",
    ],
    commercialMapping: [
      "Financial exposure containment",
      "SOC 2 audit defensibility",
      "Evidence for SOX control testing",
      "Operational blast radius reduction",
    ],
  },
  {
    title: "Governed AI in Healthcare",
    slug: "healthcare",
    industry: "Healthcare",
    enforcementLayers: [3, 4],
    layerNames: ["Drift Guard", "Gated Substrate"],
    description: "Behavioral containment for clinical decision support and workload isolation for PHI-handling agents. The pattern supports safeguards relevant to HIPAA and FDA SaMD reviews; it does not by itself make a system compliant.",
    relatedWorkSlug: "proctor",
    relatedWorkNote: "See how Proctor detects changes in agent behavior and pauses a workflow for human review.",
    relatedDiagramSlug: "2026-03-31-the-physics-of-ai-isolation",
    fileName: "Reference_Architecture_Healthcare.docx",
    filePath: "/assets/Reference_Architecture_Healthcare.docx",
    enforcementPoints: [
      "Behavioral containment for clinical decision support",
      "Workload isolation for PHI-handling agents",
    ],
    commercialMapping: [
      "Evidence for HIPAA safeguard reviews",
      "FDA SaMD regulatory alignment",
      "Patient safety risk containment",
      "Audit defensibility for clinical AI",
    ],
  },
];

// Curated Works / Open-Source surface (W1: static, like VENTURES/CASE_STUDIES , 
// not substrate-sourced). Append a new entry here whenever a public work ships
// (see docs/runbooks/works-update-on-ship.md).
export const WORKS: Work[] = [
  {
    title: 'orion-on-the-clock',
    description:
      "Turn yesterday's AI coding agent work into a daily YouTube Short. Agent logs and merged PRs become an allowlisted ledger, a script behind fourteen fail-closed checks, your cloned voice and a 9:16 render, uploaded privately unless you flip a switch.",
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-on-the-clock-oss',
    link: 'https://www.danmercede.com/works/orion-on-the-clock/',
    license: 'MIT',
    date: '2026-10-24',
    slug: 'orion-on-the-clock',
  },
  {
    title: 'orion-worktree-report',
    description: 'Observe registered Git worktrees and exact shared uncommitted paths in repositories you select. Explicit coverage keeps missing checkouts, limits and uncertainty visible. The report grants no ownership or merge authority.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-worktree-report',
    link: 'https://www.danmercede.com/works/orion-worktree-report/',
    license: 'MIT',
    date: '2026-10-19',
    slug: 'orion-worktree-report',
  },
  {
    title: 'orion-results',
    description: 'Capture complete text in a private local session, pass a byte-bounded snapshot and recover exact results by reference. Explicit storage, quotas and visible uncertainty keep a small selected view tied to a dependable original.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-results',
    link: 'https://www.danmercede.com/works/orion-results/',
    license: 'MIT',
    date: '2026-10-18',
    slug: 'orion-results',
  },
  {
    title: 'orion-handoff',
    description: 'Carry bounded task context between local agent sessions. Explicit stores and immutable revisions keep task matching, observed recency and acceptance claims separate. Ambiguous pickup refuses selection; every result carries no authority.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-handoff',
    link: 'https://www.danmercede.com/works/orion-handoff/',
    license: 'MIT',
    date: '2026-10-17',
    slug: 'orion-handoff',
  },
  {
    title: 'orion-pm',
    description: 'Local task coordination for cooperating agents: exclusive claims, generation guards, durable task revisions and scoped evidence. Use the CLI independently or compose it with tools that keep their own resource leases and action permissions.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-pm-oss',
    link: 'https://www.danmercede.com/works/orion-pm/',
    license: 'MIT',
    date: '2026-10-15',
    slug: 'orion-pm',
  },
  {
    title: 'orion-browser',
    description:
      'A local Chrome pool for cooperative AI agents. Each identity gets a persistent profile and virtual screen; each agent leases a browser, connects its existing CDP driver, and releases it when finished. CLI and MCP tools coordinate ownership and session handoff on a trusted Linux host.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-browser-oss',
    link: 'https://www.danmercede.com/works/orion-browser/',
    license: 'MIT',
    date: '2026-10-12',
    slug: 'orion-browser',
  },
  {
    title: 'orion-phone',
    description:
      'Android phones (emulators) that AI agents drive through an MCP server or a CLI: Claude Code, Codex, or any MCP client. An agent leases a phone, reads its screen as text, taps, types and opens apps, and every action leaves an audit record with a screenshot. A phone in the locked tier does nothing until its owner unlocks it by hand, and orion-phone never sees the PIN. Linux and WSL2.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-phone-oss',
    link: 'https://www.danmercede.com/works/orion-phone/',
    license: 'MIT',
    date: '2026-10-13',
    slug: 'orion-phone',
  },
  {
    title: 'Fork Around & Find Out',
    description:
      "A fail-closed decision gateway for agent tool-calls. Instead of reading a proposed action and guessing whether it is dangerous, it runs the action in a disposable Daytona sandbox, measures the actual blast radius (files touched, network egress, honeytoken reads even when the secret leaves in a request body), and returns ALLOW, QUARANTINE, or BLOCK. If the run cannot be measured, the action is blocked. Built solo at Daytona HackSprint #5.",
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/fork-around-find-out',
    link: 'https://www.danmercede.com/works/fork-around-find-out/',
    date: '2026-07-24',
    slug: 'fork-around-find-out',
  },
  {
    title: 'Reprise',
    description:
      "A reuse-first gateway for generative media. It answers one question per request: did we already generate this? An exact or near-exact match is served straight from Backblaze B2 with the saving booked, the ambiguous band routes to a human, and only genuinely new work reaches the pipeline. Every decision lands in an Object-Lock ledger under GOVERNANCE retention, so the savings scoreboard is recomputed from records nobody can edit while retention holds.",
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/reprise',
    link: 'https://www.danmercede.com/works/reprise/',
    date: '2026-07-26',
    slug: 'reprise',
  },
  {
    title: 'agent-demo-video',
    description:
      'A headless pipeline that turns a Markdown DEMO_SCRIPT and a running web app into a finished, narrated, captioned MP4, and a Claude Code plugin that drives it. Audio-first: narration is generated first and paces both the screen recording and the captions, so audio, video, and captions stay in sync. Narrate with ElevenLabs or your own text-to-speech, check every render, and iterate keyless with FAKE_TTS.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/agent-demo-video',
    link: 'https://www.danmercede.com/works/agent-demo-video/',
    license: 'MIT',
    date: '2026-06-26',
    slug: 'agent-demo-video',
  },
  {
    title: 'orion-skills',
    description:
      'A curated collection of Orion-authored and adapted agent workflow skills: read-only mode, scope guarding, completion checks, incident documentation and session handoffs. Follow each skill’s source, notices and documented host support.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/orion-skills',
    link: 'https://www.danmercede.com/works/orion-skills/',
    gist: 'https://gist.github.com/OrionArchitekton/6406f7c87d87668023b6594211fd791e',
    license: 'MIT',
    date: '2026-06-17',
    slug: 'orion-skills',
  },
  {
    title: 'mcp-context-budget',
    description:
      'A local-first CLI that keeps your MCP tool surface from eating the agent context budget, it scans tool schemas and response fixtures for token bloat, selects the smallest relevant tool set for a given task, emits a budget lockfile, and fails CI when a config regresses. Self-contained: no external services, runs from a fresh clone against fixture data.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/mcp-context-budget',
    link: 'https://www.danmercede.com/works/mcp-context-budget/',
    license: 'MIT',
    date: '2026-06-18',
    slug: 'mcp-context-budget',
  },
  {
    title: 'schemafit',
    description:
      'A local-first CLI that checks a JSON Schema, structured-output spec, or tool definition against its rule pack for each major LLM provider (OpenAI, Anthropic, Gemini, Mistral, Cohere) and can stop CI. It names the exact JSON-Pointer path, the keyword, and the reason, and a repair pass writes a best-effort variant for you to review. The check is static and offline: no API calls, runs from a fresh clone. There is also an opt-in live-verify run: with your API key, it sends one test request with the schema to OpenAI, Anthropic, or Gemini and reports the answer. Without a key, it sends nothing and confirms nothing.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/schemafit',
    link: 'https://www.danmercede.com/works/schemafit/',
    license: 'MIT',
    date: '2026-06-19',
    slug: 'schemafit',
  },
  {
    title: 'failclosed',
    description:
      'Fail-closed merge admission control for agent-written code, runs an LLM reviewer, then refuses to report MERGE_READY when the output is unparseable, schema-invalid, or self-contradictory. Enforcement precedes the merge decision; the reviewer is a configurable command seam. Python 3.9+, self-contained.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/failclosed',
    link: 'https://www.danmercede.com/works/failclosed/',
    license: 'MIT',
    date: '2026-06-21',
    slug: 'failclosed',
  },
  {
    title: 'localfiscal',
    description:
      'Local-first private receipt + invoice + ledger intelligence for solopreneurs and small businesses. Ingest receipts locally (heuristic + optional Ollama vision), maintain a private sqlite ledger, generate clean invoice PDFs, produce P&L and category reports, export CSV/OFX for accountants. One-command Docker. Everything stays on your machine.',
    category: 'Open Source',
    repo: 'https://github.com/OrionArchitekton/localfiscal',
    link: 'https://www.danmercede.com/works/localfiscal/',
    license: 'MIT',
    date: '2026-06-28',
    slug: 'localfiscal',
  },
  // --- Applied Agent Projects, hackathon-built agent systems, surfaced as a
  // distinct /works section (App.tsx WorksPage filters on category). Competition
  // context lives in each description, not the section heading. ---
  {
    title: 'algorithm.reviews',
    description:
      'The Agent Trust Layer, a governed review agent that fans out across the live web, decides which sources are admissible (fail-closed), forms a verdict grounded only in admitted evidence, and ships a signed, verifiable review receipt: per-claim confidence, timestamped citations, dissent, and an ECDSA signature anyone can check. Built at the DeveloperWeek New York 2026 Hackathon.',
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/algorithm-reviews',
    link: 'https://www.danmercede.com/works/algorithm-reviews/',
    video: 'https://youtu.be/LTc_OkIlrck',
    license: 'MIT',
    date: '2026-06-06',
    slug: 'algorithm-reviews',
  },
  {
    title: 'Proctor',
    description:
      'Behavioral regression testing for AI agents. Proctor learns a per-agent contract from sample runs, re-checks it on every model or prompt change, and classifies drift as real regression, legitimate evolution, or flaky. Consequential changes pause a durable workflow for human approval; approved evolution versions the contract. Verified live against a real UiPath tenant. Built for UiPath AgentHack 2026 (Track 3: UiPath Test Cloud); named a finalist.',
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/proctor',
    link: 'https://www.danmercede.com/works/proctor/',
    video: 'https://youtu.be/GaTzq_fDmqU',
    license: 'MIT',
    date: '2026-07-23',
    slug: 'proctor',
  },
  {
    title: 'Impact Lens',
    description:
      "Blast-radius and change-impact analysis for code, 'what does changing this break, and what must I re-test?', built as a GitLab Duo Agent Platform skill and flow over the GitLab Orbit knowledge graph, and published to the GitLab AI Catalog. Built for the GitLab Transcend Hackathon (Showcase Track).",
    category: 'Agent Project',
    repo: 'https://gitlab.com/OrionArchitekton/orbit-impact-lens',
    license: 'MIT',
    date: '2026-06-23',
    slug: 'orbit-impact-lens',
  },
  {
    title: 'Quorum',
    description:
      "Decision-memory agent for Slack, detects when a thread reaches a decision, drafts a structured Decision Record, waits for human approval, files it to a canonical Decision Log, and answers 'what did we decide about X?' with sourced, permalink-cited replies. Built for the Slack Agent Builder Challenge.",
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/quorum-slack-agent',
    link: 'https://www.danmercede.com/works/quorum/',
    license: 'MIT',
    date: '2026-06-06',
    slug: 'quorum',
  },
  {
    title: 'Plainspeak',
    description:
      'AI that reads the fine print, paste any dense document (a lease, a medical letter, terms of service) and get it back in plain words, the clauses that affect you ranked by severity, and the exact questions to ask before you sign. A single structured Claude call with a strict JSON contract, a not-legal-advice guardrail, and a defensive parser that keeps the UI clean. Built for the FutureAI Global Hackathon 2026.',
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/plainspeak',
    link: 'https://www.danmercede.com/works/plainspeak/',
    video: 'https://youtu.be/EbHJ4gQpNS8',
    license: 'MIT',
    date: '2026-06-30',
    slug: 'plainspeak',
  },
  {
    title: 'Engram',
    description:
      'A memory engine for AI agents: typed memories with LLM-scored importance, recall greedily packed under a hard token budget, Ebbinghaus-style forgetting that retires stale memories without deleting them, and contradiction adjudication that supersedes old facts with an audit pointer. MIT-licensed TypeScript engine (67 unit tests) and an MCP server any agent can adopt locally as a memory backend; originally built and deployed on Alibaba Cloud Function Compute with Qwen Cloud models for the Qwen Cloud Global AI Hackathon (Track 1: MemoryAgent).',
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/engram',
    link: 'https://www.danmercede.com/works/engram/',
    video: 'https://youtu.be/MWBz4cQEByc',
    license: 'MIT',
    date: '2026-07-10',
    slug: 'engram',
  },
  {
    title: 'Notary',
    description:
      "The context lie detector for data catalogs: an agent that cross-examines a catalog's claims (units, freshness, completeness, enums, deprecation) against the warehouse with deterministic SQL, adjudicates each as CONFIRMED, CONTRADICTED, or UNVERIFIABLE with evidence, and writes what it learned back to DataHub as a trust ledger, evidence dossier, and provenance-labeled correction. The evaluation table is published verbatim, misses included: 9 of 12 planted lies caught and 0 of the 6 adjudicated controls misclassified, because for a trust product a wrong CONTRADICTED is worse than a declared miss. Built for the DataHub Agent Hackathon (Category 1: Agents That Do Real Work).",
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/notary',
    link: 'https://www.danmercede.com/works/notary/',
    video: 'https://youtu.be/eMN0t10ZndM',
    license: 'Apache-2.0',
    date: '2026-07-19',
    slug: 'notary',
  },
  {
    title: 'Codex Rule Ledger',
    description:
      'Evidence-bound audits for Codex runs: it reconstructs the instruction chain from a launch capture and reports whether the supplied evidence supports, contradicts, or cannot decide each rule (SUPPORTED, CONTRADICTED, NOT_EVIDENCED, NOT_APPLICABLE), never confusing missing evidence with compliance or failure. GPT-5.6 proposes semantics; deterministic TypeScript alone owns evidence sufficiency and final ledger states, ending in a hash-bound JSON export. The public demo is deliberately recorded-case-only (two disclosed synthetic fixtures, keyless), and verification runs all 77 unit and contract tests plus five Chromium E2E flows. Built for OpenAI Build Week (Developer Tools).',
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/codex-rule-ledger',
    link: 'https://www.danmercede.com/works/codex-rule-ledger/',
    video: 'https://youtu.be/7zJCkww6TaE',
    license: 'MIT',
    date: '2026-07-21',
    slug: 'codex-rule-ledger',
  },
  {
    title: 'Standing Questions',
    description:
      'Ask the Bluesky firehose a question once and get a living chart instead of a paragraph; pin it, and a scheduled agent keeps re-evaluating, reopening the thread in a public feed with a visual before/after delta card when the picture materially changes. Every turn runs as a durable Trigger.dev chat.agent() session, and the model never touches the database: it emits a JSON plan that a deterministic SQL gate validates before anything executes (single SELECT, allowlisted tables, re-validated at pin time and in the re-eval cron). 59 unit tests, with the honest limit stated up front: ingest is a sampled stream, a bounded 25 second Jetstream capture every 5 minutes, not the full firehose. Built for the ClickHouse and Trigger.dev Virtual Summer Hackathon 2026.',
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/standing-questions',
    link: 'https://www.danmercede.com/works/standing-questions/',
    video: 'https://youtu.be/2oMPTFokXws',
    license: 'MIT',
    date: '2026-07-19',
    slug: 'standing-questions',
  },
  {
    title: 'Invisible Hand',
    description:
      'An agent economy where real on-chain settlement, not a simulated score, decides which AI agents survive and breed. Seller-agents earn Base Sepolia testnet USDC behind x402 paywalls, adversarial buyer-verifiers cross-check every answer against the live source, cumulative net profit is fitness, insolvency delists to HTTP 410, and profitable sellers breed through a six-rule fail-closed guild gate. The frozen run produced 731 on-chain settlements. Its first headline claimed the next generation earned several times the unit economics while verified accuracy fell, and a post-release errata retracted that reading: the comparison is largely survivorship of a hand-seeded price band, the accuracy decline is confounded and unsized, and four of six model ids were mispriced through a fallback. What survives is structural and is the point: fitness carries no accuracy term, so selection could only ever see profit. Built solo in one day at SwarmHack SF, and shipped with the errata that corrects it.',
    category: 'Agent Project',
    repo: 'https://github.com/OrionArchitekton/invisible-hand',
    link: 'https://www.danmercede.com/works/invisible-hand/',
    video: 'https://youtu.be/XA3-3MLTkAM',
    license: 'MIT',
    date: '2026-07-24',
    slug: 'invisible-hand',
  },
  // --- Personal Projects, side projects that are neither client nor agent work.
  // They get their own, last /works section. ---
  {
    title: 'Night Chopper',
    description:
      'A 3D rescue flying game for the browser, and a side project for my nephews. Fly a helicopter or an airplane through ten missions, lift people off rooftops and bring them home, alone or with a second player on the same computer.',
    category: 'Personal Project',
    repo: 'https://github.com/OrionArchitekton/night-chopper',
    link: 'https://www.danmercede.com/works/night-chopper/',
    license: 'MIT',
    date: '2026-11-07',
    slug: 'night-chopper',
  },
];

// /works display order, most important first: value to a visitor and fit with the
// governed-agentic-systems thesis, NOT ship date (dates made the page read as a
// publishing calendar). Every WORKS slug appears exactly once; tests/worksHub.test.ts
// enforces it, so a newly shipped work must be placed here deliberately.
export const WORKS_PRIORITY: readonly string[] = [
  // Open Source & Tooling
  'failclosed',
  'orion-phone',
  'orion-skills',
  'orion-browser',
  'orion-pm',
  'orion-on-the-clock',
  'orion-handoff',
  'orion-results',
  'orion-worktree-report',
  'mcp-context-budget',
  'schemafit',
  'agent-demo-video',
  'localfiscal',
  // Applied Agent Projects
  'proctor',
  'fork-around-find-out',
  'codex-rule-ledger',
  'algorithm-reviews',
  'notary',
  'invisible-hand',
  'engram',
  'orbit-impact-lens',
  'quorum',
  'reprise',
  'standing-questions',
  'plainspeak',
  // Personal Projects
  'night-chopper',
];

// The /works sections, in page order. Every WORKS category must be one of these
// (tests/worksHub.test.ts), or the work would render in no section at all.
export const WORKS_SECTIONS = ['Open Source', 'Agent Project', 'Personal Project'] as const;

// The works in one /works section, in WORKS_PRIORITY order. Fail-loud: an unknown
// section, or a work missing from the priority list, throws instead of rendering in an
// arbitrary position or not at all.
export function worksByPriority(
  category: string,
  works: readonly Work[] = WORKS,
  priority: readonly string[] = WORKS_PRIORITY,
): Work[] {
  if (!(WORKS_SECTIONS as readonly string[]).includes(category)) {
    throw new Error(`"${category}" is not a /works section (${WORKS_SECTIONS.join(', ')})`);
  }
  const rank = new Map(priority.map((slug, i) => [slug, i]));
  const inSection = works.filter((w) => w.category === category);
  const missing = inSection.filter((w) => !rank.has(w.slug)).map((w) => w.slug);
  if (missing.length > 0) {
    throw new Error(`WORKS_PRIORITY is missing: ${missing.join(', ')}`);
  }
  return [...inSection].sort((a, b) => rank.get(a.slug)! - rank.get(b.slug)!);
}

export { THOUGHTS };
export { GUIDES };
export const DIAGRAMS: Diagram[] = DIAGRAMS_META;

// --- /works dev-hub data (PR2) ---------------------------------------------
// /thoughts "Start here" (2026-09-29 site audit): a short curated entry into the
// strongest practical material, so chronology is not the only way in. Each entry
// says why it is worth reading first. Slugs are checked by tests/navigation.test.ts.
export const START_HERE: { kind: 'guide' | 'essay'; slug: string; why: string }[] = [
  {
    kind: 'guide',
    slug: 'the-fail-closed-harness',
    why: 'The whole approach in one place: how the checks around an AI coding agent fit together.',
  },
  {
    kind: 'guide',
    slug: 'giving-your-agent-web-access',
    why: 'The most-read guide: web access for a coding agent without flooding its context window.',
  },
  {
    kind: 'guide',
    slug: 'governed-double-send-safe-delivery',
    why: 'What it takes before agent output leaves the building: review, approval, and a send that never silently repeats.',
  },
  {
    kind: 'essay',
    slug: '2026-06-08-authority-gate-made-runnable',
    why: 'Where the doctrine became a tool you can run: failclosed.',
  },
  {
    kind: 'essay',
    slug: '2026-05-19-the-merge-is-a-state-mutation',
    why: 'Why merging AI-written code deserves the same gate as any other production change.',
  },
];

// FEATURED_ESSAY_SLUGS: operator-curated flagship essays surfaced on /works as a
// CAPPED pointer into /thoughts. The cap (3-5) is load-bearing, it keeps /works
// from drifting into a second /thoughts. Enforced by tests/worksHub.test.ts.
export const FEATURED_ESSAY_SLUGS: readonly string[] = [
  '2026-06-08-authority-gate-made-runnable',
  '2026-05-20-pre-execution-authority-gates',
  '2026-05-19-the-merge-is-a-state-mutation',
  '2026-02-17-why-enterprise-ai-fails-at-runtime-not-capability',
];

// Resolve each featured slug to its THOUGHTS entry (title kept in sync with the
// corpus). FAIL-LOUD: throws if a slug is not in THOUGHTS, so a typo or an
// unpublished slug is caught at build/test, never shipped as a dangling link.
// Preserves FEATURED_ESSAY_SLUGS order. The optional `slugs` param exists only so
// the fail-loud path is unit-testable with a bogus slug; production calls pass none.
export function featuredEssays(
  slugs: readonly string[] = FEATURED_ESSAY_SLUGS,
): { slug: string; title: string }[] {
  const bySlug = new Map(THOUGHTS_META.map((t) => [t.slug, t]));
  return slugs.map((slug) => {
    const t = bySlug.get(slug);
    if (!t) {
      throw new Error(
        `featuredEssays: slug "${slug}" is not in THOUGHTS, fix FEATURED_ESSAY_SLUGS or publish the essay.`,
      );
    }
    return { slug: t.slug, title: t.title };
  });
}

// GUIDE_LENSES: hub-side curated theme lenses for the /guides index, mirroring the
// FEATURED_ESSAY_SLUGS pattern: explicit slug membership, never keyword inference.
// A guide may sit under multiple lenses; an unlensed guide still surfaces via the
// "all" lens and free-text search. Slug validity guarded by tests/guidesLenses.test.ts.
export const GUIDE_LENSES = [
  {
    id: 'all',
    label: 'All guides',
    description: 'The complete field library, newest first.',
    slugs: [] as readonly string[],
  },
  {
    id: 'agent-systems',
    label: 'Agent systems',
    description: 'Models, tools, schemas, context, and orchestration.',
    slugs: [
      'regression-test-ai-agent-prompt-model-change',
      'preserving-conversation-branches-neo4j',
      'operating-ai-agents-windows-wsl-linux',
      'coordinate-local-agents-with-orion-pm',
      'hand-off-local-agent-tasks',
      'multi-agent-browser-pool',
      'off-budget-subagents-under-claude-code',
      'where-claude-code-usage-goes',
      'giving-your-agent-web-access',
      'why-llm-schemas-get-rejected',
      'claude-code-controls-grok-bot',
      'openai-dot-starts-claude-code-sessions',
      'build-a-supervisor-agent',
    ] as readonly string[],
  },
  {
    id: 'proof-review',
    label: 'Proof & review',
    description: 'Verification, layered review, evidence, and honest failure.',
    slugs: [
      'regression-test-ai-agent-prompt-model-change',
      'why-agent-code-needs-layered-review',
      'done-needs-a-receipt',
      'verifier-abstention-not-refutation',
      'agent-built-infrastructure-you-can-trust',
      'the-fail-closed-harness',
    ] as readonly string[],
  },
  {
    id: 'governed-delivery',
    label: 'Governed delivery',
    description: 'Approval boundaries, safe delivery, and owned infrastructure.',
    slugs: [
      'governed-double-send-safe-delivery',
      'self-hosting-websites-and-apps',
      'agent-built-infrastructure-you-can-trust',
      'the-fail-closed-harness',
      'pull-request-target-blocked-public-repos',
    ] as readonly string[],
  },
] as const;

export type GuideLensId = (typeof GUIDE_LENSES)[number]['id'];

// End-of-guide next step for agent guides (the agent-systems lens above): readers
// running Claude Code agents who want them reliable for a team. Points at the
// existing OIA bridge link, so the Track B flip moves it with every other bridge link.
export const AGENT_GUIDE_NEXT_STEP = {
  eyebrow: 'NEXT STEP // MAKE YOUR AGENTS TEAM-READY',
  body: 'Running Claude Code agents and need them reliable enough for your team to depend on? Orion Intelligence Agency scopes one agent workflow at a time, with the gates, handoffs, and receipts these guides describe.',
  cta: AI_RELIABILITY_BRIDGE.cta,
  href: AI_RELIABILITY_BRIDGE.href,
} as const;

export const guideMatchesLens = (guide: { slug: string }, lensId: GuideLensId): boolean => {
  const lens = GUIDE_LENSES.find((candidate) => candidate.id === lensId);
  if (!lens || lens.id === 'all') return true;
  return lens.slugs.includes(guide.slug);
};


// /works dev-hub framing: the single availability CTA, the contact route, and the
// outbound rail. Copy is operator-tunable. Consumed by BOTH the React WorksPage
// and the crawler bake so the visible and baked renders cannot drift.
export const WORKS_HUB = {
  availability: 'Available for AI adoption, implementation, and operations roles, and for speaking.',
  // Secondary, additive qualifier. Deliberately does NOT replace the roles line:
  // both lanes stay open and a single CTA that tried to serve both would dilute each.
  // Describes a deliverable, never a guaranteed outcome. Routes to the OIA audit
  // (n1956 offer path); the old five-day log readout had no intake or delivery path.
  pilot: OFFER_PATH.line,
  pilotHref: OFFER_PATH.href,
  pilotCta: OFFER_PATH.cta,
  contactHref: '/connect',
  githubUrl: 'https://github.com/OrionArchitekton',
  signalUrl: 'https://www.danmercede.com/notes',
} as const;

// Evidence surface for /proof. EVERY claim here was independently re-verified by
// an adversarial reviewer that ran the `verify` string and tried to refute it.
// Claims that could not be reproduced, or whose wording overstated what the check
// actually showed, were dropped rather than softened.
//
// Do not add a line here without a `verify` a stranger can run.
// tests/proofEvidence.test.ts enforces that, and enforces that the limits tier
// stays non-empty: a proof page that only lists wins is marketing.
// Same rule as the sitemap's indexableThoughtPaths() and guidePaths() in seoMeta.ts
// (which imports this module, so it cannot be imported here): a thin essay is not
// in the sitemap, so it is not counted.
const PUBLISHED_ESSAYS = THOUGHTS_META.filter((t) => t.slug && !isThinEssay(t)).length;
const PUBLISHED_GUIDES = GUIDES_META.filter((g) => g.slug).length;
const PUBLISHED_NOTES = NOTES_SEO.filter((n) => n.slug).length;
const PUBLISHED_SHOWCASE_MODULES = WORKS_SHOWCASE_SUMMARIES.length;
const PUBLISHED_WORKS = WORKS.length;

export const PROOF_EVIDENCE: EvidenceTier[] = [
  {
    id: 'independent',
    title: 'Independently validated',
    note: "Someone else's system attests to these. None of them rests on my own word.",
    claims: [
      {
        kind: 'check',
        claim:
          'Proctor was named a finalist in UiPath AgentHack 2026, Track 3 (UiPath Test Cloud): 31 finalists were selected from 203 judged submissions (11 in Track 3); finalist recognition only, with no finale presentation and no prize.',
        verify:
          'https://forum.uipath.com/t/this-years-uipath-agenthack-finalist-teams-are-here/5762660',
        verifyKind: 'url',
        sources: [
          'https://forum.uipath.com/t/this-years-uipath-agenthack-finalist-teams-are-here/5762660',
        ],
      },
      {
        kind: 'check',
        claim:
          'A pull request authored by OrionArchitekton is merged into EleutherAI/lm-evaluation-harness, a public repository with 14,594 stars, read 2026-12-05.',
        verify:
          'gh api repos/EleutherAI/lm-evaluation-harness/pulls/3916 --jq \'{merged,author:.user.login}\' && gh api repos/EleutherAI/lm-evaluation-harness --jq .stargazers_count',
        verifyKind: 'command',
        sources: ['https://github.com/EleutherAI/lm-evaluation-harness/pull/3916'],
      },
      {
        kind: 'check',
        claim:
          'Pull request #2536 authored by OrionArchitekton is merged into truera/trulens, a public repository with 3,716 stars, read 2026-12-05.',
        verify:
          'gh api repos/truera/trulens/pulls/2536 --jq \'{merged,author:.user.login}\' && gh api repos/truera/trulens --jq .stargazers_count',
        verifyKind: 'command',
        sources: ['https://github.com/truera/trulens/pull/2536'],
      },
      {
        kind: 'check',
        claim:
          'Pull request #2537 authored by OrionArchitekton is merged into truera/trulens, a public repository with 3,716 stars, read 2026-12-05.',
        verify:
          'gh api repos/truera/trulens/pulls/2537 --jq \'{merged,author:.user.login}\' && gh api repos/truera/trulens --jq .stargazers_count',
        verifyKind: 'command',
        sources: ['https://github.com/truera/trulens/pull/2537'],
      },
      {
        kind: 'check',
        claim:
          'A pull request authored by OrionArchitekton is merged into Arize-ai/openinference, a public repository with 1,352 stars, read 2026-12-05.',
        verify:
          'gh api repos/Arize-ai/openinference/pulls/3238 --jq \'{merged,author:.user.login}\' && gh api repos/Arize-ai/openinference --jq .stargazers_count',
        verifyKind: 'command',
        sources: ['https://github.com/Arize-ai/openinference/pull/3238'],
      },
      {
        kind: 'check',
        claim:
          'A pull request authored by OrionArchitekton is merged into punkpeye/fastmcp, a public repository with 3,289 stars, read 2026-12-05.',
        verify:
          'gh api repos/punkpeye/fastmcp/pulls/275 --jq \'{merged,author:.user.login}\' && gh api repos/punkpeye/fastmcp --jq .stargazers_count',
        verifyKind: 'command',
        sources: ['https://github.com/punkpeye/fastmcp/pull/275'],
      },
    ],
  },
  {
    id: 'reproducible',
    title: 'Publicly reproducible',
    note: 'My own CI and releases. The claim is that you can re-run every check yourself, not that a third party audited it. Counts are dated readings; a check run later returns the current count.',
    claims: [
      {
        kind: 'check',
        claim:
          '1,410 tests pass in CI across 7 public repositories: schemafit 780, orion-skills 210, notary 159, reprise 105, mcp-context-budget 56, standing-questions 55, fork-around-find-out 45, read 2026-12-23.',
        // Names the test workflow, because the newest green run on main can be
        // GitHub's own dependency-graph job, which runs no tests. Then it
        // extracts the per-repo pass counts from each run log rather than only
        // listing run ids, so the command establishes the numbers the claim asserts.
        verify:
          '(set -o pipefail; bad=0; for r in notary reprise schemafit mcp-context-budget standing-questions fork-around-find-out orion-skills; do w=ci.yml; [ $r = orion-skills ] && w=tests.yml; if id=$(gh run list -R OrionArchitekton/$r --workflow $w --branch main --status success --limit 1 --json databaseId --jq \'.[0].databaseId // empty\' 2>/dev/null) && [ -n "$id" ] && n=$(gh run view $id -R OrionArchitekton/$r --log 2>/dev/null | grep -aE \'[0-9]+ passed|Tests [0-9]+ passed|Ran [0-9]+ test\'); then echo "== $r"; echo "$n"; else echo "== $r UNKNOWN"; bad=1; fi; done; exit $bad)',
        verifyKind: 'command',
        sources: ['https://github.com/OrionArchitekton?tab=repositories'],
      },
      {
        kind: 'check',
        claim:
          'failclosed defines 154 test functions across its 5 test files, read 2026-12-22.',
        verify:
          '(bad=0; for f in test_graphql_helpers.py test_parse_codex_output.py test_resolve_bot_threads.py test_run_review_pipeline.py test_three_way_proof.py; do if t=$(gh api -H \'Accept: application/vnd.github.raw\' repos/OrionArchitekton/failclosed/contents/$f 2>/dev/null); then echo "$f $(printf \'%s\' "$t" | grep -cE \'^[[:space:]]*def test_\')"; else echo "$f UNKNOWN"; bad=1; fi; done; exit $bad)',
        verifyKind: 'command',
        sources: ['https://github.com/OrionArchitekton/failclosed'],
      },
      {
        kind: 'check',
        claim:
          'schemafit publishes 7 released versions on PyPI, 0.1.0 through 0.6.0, MIT licensed, read 2026-12-23.',
        verify:
          'curl -s https://pypi.org/pypi/schemafit/json | python3 -c "import json,sys;d=json.load(sys.stdin);print(sorted(d[\'releases\']), d[\'info\'][\'license\'])"',
        verifyKind: 'command',
        sources: ['https://pypi.org/project/schemafit/'],
      },
      {
        kind: 'check',
        claim: 'mcp-context-budget publishes 1 released version on PyPI, 0.4.0, MIT licensed.',
        verify:
          'curl -s https://pypi.org/pypi/mcp-context-budget/json | python3 -c "import json,sys;d=json.load(sys.stdin);print(sorted(d[\'releases\']), d[\'info\'][\'license\'])"',
        verifyKind: 'command',
        sources: ['https://pypi.org/project/mcp-context-budget/'],
      },
      {
        kind: 'check',
        // The proof is PyPI's own record for each released file, not the workflow
        // file on main, which says nothing about a past release. The command reads
        // the record of every file in the latest release of all six packages, prints
        // one line per file, and stops with an error when a file has no GitHub record.
        claim:
          'Every file in the latest release of each of my 6 packages on PyPI has a PyPI publishing record that names the GitHub repository and the workflow it came from, read 2026-12-23.',
        verify:
          `python3 -c "import json,urllib.request as u; get=lambda a:json.load(u.urlopen(u.Request('https://pypi.org/'+a,headers={'Accept':'application/vnd.pypi.integrity.v1+json, application/json'}))); names='schemafit mcp-context-budget orion-handoff orion-phone orion-worktree-report orion-browser-oss'.split(); files=[(p,d['info']['version'],f['filename']) for p in names for d in [get('pypi/'+p+'/json')] for f in d['urls']]; assert {f[0] for f in files}==set(names); rows=[(f,[b['publisher'] for b in get('integrity/'+'/'.join(f)+'/provenance')['attestation_bundles'] if b['publisher']['kind']=='GitHub'][0]) for f in files]; [print(f[2],r['repository'],r['workflow']) for f,r in rows]"`,
        verifyKind: 'command',
        sources: [
          'https://pypi.org/project/schemafit/#files',
          'https://pypi.org/project/mcp-context-budget/#files',
          'https://pypi.org/project/orion-handoff/#files',
          'https://pypi.org/project/orion-phone/#files',
          'https://pypi.org/project/orion-worktree-report/#files',
          'https://pypi.org/project/orion-browser-oss/#files',
        ],
      },
      {
        kind: 'check',
        // A red run on main, because a page of green runs alone cannot show
        // whether CI ever stops anything.
        claim:
          "reprise's public CI history includes a push run on main that failed on 2026-07-26.",
        // The public run page and API show the result, not why it failed: the step
        // list is gone and GitHub deletes old logs, so the claim gives no reason.
        verify:
          'curl -s https://api.github.com/repos/OrionArchitekton/reprise/actions/runs/30221340528 | python3 -c "import json,sys;r=json.load(sys.stdin);print(r[\'head_branch\'],r[\'event\'],r[\'created_at\'][:10],r[\'conclusion\'])"',
        verifyKind: 'command',
        sources: ['https://github.com/OrionArchitekton/reprise/actions/runs/30221340528'],
      },
      {
        kind: 'check',
        claim:
          "failclosed's enforcement contract is runnable by any stranger: a fresh clone passes its suite of 206 tests, which includes tests asserting that unparseable and schema-invalid reviewer output blocks a MERGE_READY verdict, read 2026-12-22.",
        verify:
          "git clone --depth 1 https://github.com/OrionArchitekton/failclosed && cd failclosed && python3 -m venv .venv && .venv/bin/pip install -q pytest && .venv/bin/python -m pytest -o addopts='' -q",
        verifyKind: 'command',
        sources: ['https://github.com/OrionArchitekton/failclosed'],
      },
      {
        kind: 'check',
        claim:
          'The orion-skills library publicly catalogs 32 agent skills as individually readable SKILL.md files, read 2026-12-01.',
        verify:
          'curl -s "https://api.github.com/repos/OrionArchitekton/orion-skills/git/trees/main?recursive=1" | grep -oE \'"skills/[^"]*/SKILL.md"\' | wc -l',
        verifyKind: 'command',
        sources: ['https://github.com/OrionArchitekton/orion-skills'],
      },
      {
        kind: 'check',
        claim:
          'Three repositories pin every third-party GitHub Action to a full commit SHA rather than a floating tag: notary, reprise, and fork-around-find-out. Each has exactly one workflow file, so the check covers all of them.',
        // Lists the workflow directory first, so the reader confirms ci.yml is the
        // only workflow before reading its uses: lines. Without that step the
        // command would only prove pinning in one file of an unknown set.
        verify:
          'for r in notary reprise fork-around-find-out; do echo "== $r"; gh api repos/OrionArchitekton/$r/contents/.github/workflows --jq \'.[].name\'; gh api repos/OrionArchitekton/$r/contents/.github/workflows/ci.yml --jq .content | base64 -d | grep \'uses:\'; done',
        verifyKind: 'command',
        sources: [
          'https://github.com/OrionArchitekton/notary/blob/main/.github/workflows/ci.yml',
          'https://github.com/OrionArchitekton/reprise/blob/main/.github/workflows/ci.yml',
          'https://github.com/OrionArchitekton/fork-around-find-out/blob/main/.github/workflows/ci.yml',
        ],
      },
    ],
  },
  {
    id: 'published',
    title: 'Published work and live surfaces',
    note: 'Self-published and self-hosted. These establish volume, recency, and that the systems serve live. None of it is reach, endorsement, or third-party review. Counts are dated readings; a check run later returns the current count.',
    claims: [
      {
        kind: 'check',
        // Counted with the rule the sitemap uses (seoMeta indexableThoughtPaths
        // and guidePaths), so the numbers follow every content sync.
        claim:
          `${PUBLISHED_ESSAYS + PUBLISHED_GUIDES} individually addressable articles are self-published on danmercede.com: ${PUBLISHED_ESSAYS} essays under /thoughts and ${PUBLISHED_GUIDES} long-form guides under /guides, each enumerated in the public sitemap, counted when this page was built.`,
        verify:
          "curl -s https://www.danmercede.com/sitemap.xml | grep -oE 'danmercede.com/(thoughts|guides)/' | sort | uniq -c",
        verifyKind: 'command',
        sources: ['https://www.danmercede.com/sitemap.xml'],
      },
      {
        kind: 'check',
        // The command reproduces every number in the claim: the count, both
        // dates, and how many articles declare a hub canonical.
        claim:
          '60 articles are published on dev.to under the danmercede account, dated 2026-06-20 through 2026-10-23, and 56 of the 60 declare a rel=canonical URL pointing back to danmercede.com or danmercede.online, read 2026-12-01.',
        verify:
          'curl -s "https://dev.to/api/articles?username=danmercede&per_page=200" | python3 -c "import json,sys;a=json.load(sys.stdin);print(len(a),min(x[\'published_at\'][:10] for x in a),max(x[\'published_at\'][:10] for x in a),sum(1 for x in a if str(x.get(\'canonical_url\')).startswith((\'https://www.danmercede.com/\',\'https://www.danmercede.online/\'))))"',
        verifyKind: 'command',
        sources: ['https://dev.to/danmercede'],
      },
      {
        kind: 'check',
        claim:
          'A public speaker profile exists on Sessionize, listing topics that include AI agents, the Model Context Protocol, knowledge graphs, and human in the loop, read 2026-12-21. A self-managed profile, not third-party recognition.',
        verify: 'https://sessionize.com/dan-mercede/',
        verifyKind: 'url',
        sources: ['https://sessionize.com/dan-mercede/'],
      },
      {
        kind: 'check',
        // Unknown /works paths also return 200 with the hub shell, so liveness
        // is established by each page's own title, never by status code.
        claim:
          `All ${PUBLISHED_SHOWCASE_MODULES} active project showcase modules under /works/<slug>/ (out of ${PUBLISHED_WORKS} builds listed on /works) compile cleanly with unique canonicals, non-client provenance labels, and zero retired off-thesis prototypes (rekindle, whisperways).`,
        verify:
          "node --import tsx --input-type=module -e \"import { WORKS_SHOWCASE_SUMMARIES, WORK_SHOWCASE_LOADERS, findRetiredWorkRedirect } from './worksShowcaseIndex.ts'; const mods = await Promise.all(Object.values(WORK_SHOWCASE_LOADERS).map((fn) => fn())); const cans = new Set(mods.map((m) => m.default.canonical)); if (mods.length !== WORKS_SHOWCASE_SUMMARIES.length || cans.size !== WORKS_SHOWCASE_SUMMARIES.length || mods.some((m) => m.default.classification === 'client') || WORKS_SHOWCASE_SUMMARIES.some((s) => s.slug === 'rekindle' || s.slug === 'whisperways') || !findRetiredWorkRedirect('rekindle') || !findRetiredWorkRedirect('whisperways')) process.exit(1); console.log('OK', mods.length, 'canonicals', cans.size);\"",
        verifyKind: 'command',
        sources: ['https://www.danmercede.com/works'],
      },
      {
        kind: 'check',
        claim:
          `The consolidated /notes archive holds ${PUBLISHED_NOTES} dated working notes compiled from local markdown sources into constants.notes.generated.ts.`,
        verify:
          "ls -1 content/notes/*.md | wc -l",
        verifyKind: 'command',
        sources: ['https://www.danmercede.com/notes'],
      },
      {
        kind: 'check',
        claim:
          'Five of the shipped tools serve live public demos, verified 2026-12-01 by HTTP 200 HTML <title> check: Reprise, Fork Around & Find Out, Standing Questions, Quorum, and Notary.',
        verify:
          "set -euo pipefail; while IFS='|' read -r u want; do got=$(curl -sL --fail --show-error https://$u | grep -o 'title>[^<]*' | head -1); case \"$got\" in *\"$want\"*) echo \"OK $u\";; *) echo \"FAIL $u: $got\"; exit 1;; esac; done <<'EOF'\nreprise-murex.vercel.app|Reprise\nfork-around-find-out.vercel.app|speculative execution for agent safety\nstanding-questions.vercel.app|Standing Questions\nquorum-slack-agent.vercel.app|Quorum\nnotary-replay.vercel.app|Notary\nEOF",
        verifyKind: 'command',
        sources: [
          'https://reprise-murex.vercel.app',
          'https://fork-around-find-out.vercel.app',
          'https://standing-questions.vercel.app',
          'https://quorum-slack-agent.vercel.app',
          'https://notary-replay.vercel.app',
        ],
      },
      {
        kind: 'check',
        claim:
          'Orion Intelligence Agency, the consulting lane I operate, publishes 31 individually addressable insight articles on its live site, each listed in the public sitemap, read 2026-12-22.',
        verify:
          "curl -s https://www.orionintelligenceagency.com/sitemap-0.xml | grep -c 'insights/'",
        verifyKind: 'command',
        sources: [
          'https://www.orionintelligenceagency.com/sitemap-0.xml',
          'https://www.orionintelligenceagency.com/insights',
        ],
      },
      {
        kind: 'check',
        // Re-verified 2026-12-21 against live OIA /sample-diagnostic (which replaced the
        // retired /case-studies route). Both labels reproduce cleanly in text.
        claim:
          "OIA's sample-diagnostic page publishes a synthetic sample report under explicit labels: ILLUSTRATIVE SPECIMEN and NOT A REAL CLIENT, read 2026-12-21.",
        verify:
          "curl -s https://www.orionintelligenceagency.com/sample-diagnostic | sed 's/<[^>]*>/ /g' | tr -s ' ' | grep -oE 'ILLUSTRATIVE SPECIMEN|NOT A REAL CLIENT' | sort -u",
        verifyKind: 'command',
        sources: ['https://www.orionintelligenceagency.com/sample-diagnostic'],
      },
      {
        kind: 'check',
        claim:
          'Five primary pages of the OIA site (home, about, services, contact, and sample-diagnostic) each disclose the operating entity: Orion Intelligence Agency, LLC. Disclosure on my own site, not an independent registry record.',
        verify:
          'for p in "" about services contact sample-diagnostic; do printf \'/%s: \' "$p"; curl -s "https://www.orionintelligenceagency.com/$p" | grep -c \'Orion Intelligence Agency, LLC\'; done',
        verifyKind: 'command',
        sources: [
          'https://www.orionintelligenceagency.com/',
          'https://www.orionintelligenceagency.com/about',
          'https://www.orionintelligenceagency.com/services',
          'https://www.orionintelligenceagency.com/contact',
          'https://www.orionintelligenceagency.com/sample-diagnostic',
        ],
      },
    ],
  },
  {
    id: 'not-claimed',
    title: 'What this page does not claim',
    note: 'The limits are part of the evidence. A proof page that lists only wins is marketing.',
    claims: [
      {
        kind: 'limitation',
        claim:
          'Self-run CI is not third-party review. The test counts above come from my own pipelines. Reproducibility is the claim; independent audit is not.',
      },
      {
        kind: 'check',
        claim:
          '5 of the 14 tool repositories in this check ship no CI at all: engram, proctor, agent-demo-video, invisible-hand, and whisperways, read 2026-12-22.',
        // Iterates the full 14-repo corpus the claim is measured against, so the
        // denominator is established by the command rather than asserted by me.
        verify:
          '(bad=0; for r in failclosed orion-skills schemafit mcp-context-budget engram notary proctor reprise agent-demo-video invisible-hand plainspeak standing-questions whisperways fork-around-find-out; do if f=$(gh api "repos/OrionArchitekton/$r/git/trees/HEAD?recursive=1" --jq \'if .truncated then error("cut off") else [.tree[].path|select(startswith(".github/workflows/"))]|join(",") end\' 2>/dev/null); then echo "$r ${f:-NO CI}"; else echo "$r UNKNOWN"; bad=1; fi; done; exit $bad)',
        verifyKind: 'command',
        sources: ['https://github.com/OrionArchitekton?tab=repositories'],
      },
      {
        kind: 'check',
        claim:
          'Fork Around & Find Out was submitted to Daytona HackSprint #5 and won no prize. It appears in the public project gallery with no winner badge.',
        verify: 'https://devpost.com/software/fork-around-find-out',
        verifyKind: 'url',
        sources: ['https://devpost.com/software/fork-around-find-out'],
      },
      {
        kind: 'check',
        claim:
          'Invisible Hand is listed on the SwarmHack gallery with judging locked and no award, prize, or placement.',
        verify: 'https://tokensand.com/p/invisible-hand',
        verifyKind: 'url',
        sources: ['https://tokensand.com/p/invisible-hand'],
      },
      {
        kind: 'limitation',
        claim:
          'No paying-customer outcomes are published here. The reference architectures on this page are illustrative patterns, not engagement records, and each download opens by saying so.',
      },
      {
        kind: 'limitation',
        claim:
          'No third-party editorial placement exists to date. Every article above is self-published or syndicated under my own canonical URLs. Conference speaking to date consists of the delivered November 12, 2026 NODES 2026 talk by Neo4j, with the OpsWorld 2027 hands-on workshop accepted for February 9, 2027.',
      },
    ],
  },
];

// The /privacy page copy. It must describe what analytics/gaConfig.ts and
// components/Analytics.tsx actually run; tests/privacyDisclosure.test.ts derives
// the required disclosures from that code, so a config change that the copy does
// not follow fails CI instead of shipping a stale policy.
export const PRIVACY_SECTIONS: { heading: string; body: string }[] = [
  {
    heading: '1. General',
    body: 'This page says what danmercede.com collects, who receives it, how long it is kept, and what you can turn off. Effective December 22, 2026. When I change this page, I change that date and say here what changed. What changed: section 6 no longer lists a postal address.',
  },
  {
    heading: '2. Data Collection',
    body: 'This site has no user accounts. The email signup form sends your address straight to Buttondown, which runs the list, and this site keeps no copy. The form on the Contact page does not send what you type: it opens a draft in Gmail or your email app, or copies the text. Google Analytics records which of the three buttons you used and which topic was selected, never your text. If you pick Gmail, Google receives the draft. If you email me, I receive what you choose to send, and Google hosts my mailbox. The site also measures how it is used, as described below.',
  },
  {
    heading: '3. Analytics and Cookies',
    body: 'This site uses Google Analytics 4 to count page views and these interactions: clicking the email link, clicking the LinkedIn link, clicking Contact triage, Speaking inquiry links, or Orion Intelligence Agency Readiness Scan links, running the gate simulator (which records the scenario and whether it was a clean run or a failure), clicking any link to Contact, Speaking, Orion Intelligence Agency, or email (which records the page section and the link label shown on this site), choosing Contact in the site search, submitting the email signup form (which records the page section and that the form was sent, never the address you typed), using the buttons of the contact form (which records the button and the topic), and following links from a guide to another guide, a project, an example, the simulator, the newsletter, Contact, or Orion Intelligence Agency. The click events I added record which guide or link you clicked, what kind of page it leads to, its path, and where on this site you clicked. They leave out the link\'s query string and fragment, your email address, and anything you typed into a form. Google\'s own record of a link to another site holds the link\'s address, including its query string. The events I added measure clicks and form submissions, not completed subscriptions or inquiries. Google Analytics also records some actions on its own: scrolling to the bottom of a page, opening a link to another site (with the address of that link), downloading a file, how long a page is in view, and search words when a page address contains them. It also receives information about your browser and device, such as the type of device and the screen size, and an approximate location, such as your city, worked out from your IP address. If a page fails to start cleanly in your browser, it also sends a technical error report that carries only the page address. Google Analytics sets first-party cookies to tell visits apart; they last up to two years unless you delete them. IP anonymization is on, and advertising storage, ad personalization, and ad user data are turned off. Page views record the address and title of the page, campaign tags, and the page you came from; any other part of a page address\'s query string is removed before it is sent. This site also uses Cloudflare Web Analytics, which uses no cookies and stores nothing in your browser, to count page views and measure how fast pages load; Cloudflare receives each page address as your browser reports it, including any query string, and the address of the page you came from. If the name of the site you came from seems to contain a phone number or an email address, Google Analytics gets "(redacted)" instead, and Cloudflare Web Analytics does not load on that page. I do not use advertising cookies, and I do not sell analytics data or share it for advertising. My Google Analytics settings do let Google use the data for technical support. They also let Google mix it with data from many other sites and apps, so that it does not identify you, and use the result to create features and reports about whole industries.',
  },
  {
    heading: '4. Your Choices',
    body: 'If your browser sends a Global Privacy Control or Do Not Track signal when a page loads, this site loads neither Google Analytics nor Cloudflare Web Analytics, and no page view or click is counted. The page can only act on a signal your browser shows it. A few unusual browser setups send it only with the request, and those are not recognized. Installing the Google Analytics opt-out add-on (tools.google.com/dlpage/gaoptout) stops Google Analytics. Blocking or deleting cookies in your browser only keeps Google Analytics from recognizing repeat visits; page views are still counted. Blocking analytics does not change how the site works. Questions: contact@danmercede.com.',
  },
  {
    heading: '5. Embedded Videos',
    body: "Some guide, case, and speaking pages include a YouTube video. Until you press play, the page loads only a preview image from YouTube's image server (i.ytimg.com); like any image request, that shares your IP address and browser details with Google, but not the page address. Pressing play loads YouTube's player from youtube-nocookie.com, YouTube's privacy-enhanced mode. From then on, YouTube's privacy policy applies, and YouTube may store cookies or similar data in your browser. Some project pages have a video too; they load nothing from YouTube until you press play. Pages without a video make no request to YouTube.",
  },
  {
    heading: '6. Email Newsletter',
    body: 'Field notes by email go out through Buttondown, a hosted newsletter service. This site runs no subscriber database of its own. Buttondown asks you to confirm your address before it adds you to the list, and every email to the list has a one-click unsubscribe link. Buttondown says it stores your email address, the IP address you signed up from, and details of the page you came from. To get a copy of your data or have it deleted, write to contact@danmercede.com. I never sell subscriber addresses or share them for advertising.',
  },
  {
    heading: '7. Hosting, Location, and How Long Data Is Kept',
    body: 'Vercel hosts this site. Like any web host, it receives your IP address and browser details when a page loads. My Google Analytics settings delete event records after 2 months, and records tied to a visitor after 14 months without a new visit. Google runs that deletion once a month and keeps the totals in its standard reports. Cloudflare keeps full Web Analytics records for 7 days and then a sample of about 10 percent, and it shows me up to six months. Buttondown says it deletes subscriber data as soon as you ask. Google, Cloudflare, Buttondown, and Vercel are US companies, and Buttondown processes subscriber data in the United States.',
  },
];
