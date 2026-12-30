/**
 * Workshop companion pages (/workshops/<slug>).
 *
 * Sources: the OpsWorld 2027 locked facts (session title, stage, slot, venue,
 * format, speaker role) and danmercede.com/about for the speaker text. Anything
 * not decided yet is `null` with a TODO comment. The page leaves an empty slot
 * out and names what is open in one availabilityNotice line; a filled value shows in
 * its own place and drops out of that line. Never put placeholder text in a string
 * field: it would render as if it were a fact.
 *
 * Not on the page and not in structured data until confirmed:
 * - TODO: the Event organizer name and URL for the JSON-LD.
 * - TODO: the venue street address and postal code for the JSON-LD.
 * - TODO: a direct OpsWorld listing URL for this session (the page links
 *   the OpsWorld sessions list already used on /speaking).
 */
import type { Event } from 'schema-dts';
import { ACCEPTED_FUTURE_TALKS, OPSWORLD_2027_EVENT, findTalk } from './speakingData';
import { SITE_ORIGIN } from './siteOrigin';

export interface WorkshopAgendaItem {
  time: string;
  minutes: number;
  segment: string;
  focus: string;
}

export interface WorkshopPage {
  slug: string;
  title: string;
  summary: string;
  event: {
    stage: string;
    conference: string;
    dateLabel: string;
    timeLabel: string;
    dayLabel: string;
    startIso: string;
    endIso: string;
    venue: string;
    attendance: string;
    format: string;
    passNote: string;
    sessionsUrl: string;
  };
  build: {
    intro: string;
    items: readonly string[];
    deliverablesDetail: string | null;
  };
  setup: {
    intro: string;
    // Text between backticks in commandNote and note.body is shown as code.
    items: readonly {
      label: string;
      detail: string;
      command?: string;
      commandNote?: string;
      note?: { lead: string; body: string };
    }[];
    starterRepoVerifyCommand: string | null;
  };
  materials: {
    starterRepoUrl: string | null;
    slidesUrl: string | null;
    recordingUrl: string | null;
  };
  agenda: {
    items: readonly WorkshopAgendaItem[];
    // false: the page labels the split as planned and says it may still change.
    timingConfirmed: boolean;
  };
  concepts: readonly { term: string; body: string }[];
  implementation: {
    heading: string;
    body: string;
  };
  speaker: {
    name: string;
    role: string;
    organization: string;
    paragraphs: readonly string[];
    recognition: readonly string[];
  };
  // Shown as one plain line, and by name only in the Event JSON-LD.
  coFacilitator?: { name: string; role: string; organization: string };
  seo: {
    title: string;
    description: string;
  };
}

const OPSWORLD_TALK = findTalk(ACCEPTED_FUTURE_TALKS, 'opsworld-2027');

export const OPSWORLD_2027_WORKSHOP: WorkshopPage = {
  slug: 'opsworld-2027',
  title: OPSWORLD_TALK.title,
  summary:
    'A 50-minute hands-on workshop on closing incidents with committed solution docs and checking runbook freshness with git and Python 3.11+.',
  event: {
    stage: 'OpsWorld Stage (PRO)',
    conference: 'DeveloperWeek 2027',
    dateLabel: 'Tuesday, February 9, 2027',
    timeLabel: '1:00 to 1:50 PM PST',
    dayLabel: 'PRO Workshops day',
    startIso: OPSWORLD_2027_EVENT.startIso,
    endIso: OPSWORLD_2027_EVENT.endIso,
    venue: 'Santa Clara Convention Center',
    attendance: 'Live, in person',
    format: '50-minute hands-on workshop; attendees follow along on their laptops',
    passNote: 'Open to PRO and PREMIUM pass holders',
    sessionsUrl: OPSWORLD_TALK.scheduleUrl,
  },
  build: {
    intro:
      'You work on your own laptop inside a local git repository using Python 3.11+. By the end of the session you have a working local setup you can bring back to your own repository:',
    items: [
      'A structured solution doc template committed in git to close an incident beside the affected code.',
      'Runbook freshness fields that state when a runbook was last verified and what it depends on.',
      'A Python 3.11+ freshness check script that scans runbooks and flags stale or incomplete entries before the next outage.',
      'A repeatable local verification run that turns silent documentation drift into a visible failure.',
    ],
    // TODO: confirm exact deliverables once the starter repo and exercise list are final.
    deliverablesDetail: null,
  },
  setup: {
    intro:
      'Complete these checks before the session starts so you spend the 50 minutes building, not installing tools:',
    items: [
      { label: 'Laptop', detail: 'Bring a charged laptop. This is a live, follow-along workshop.' },
      { label: 'git', detail: 'Confirm git works in your terminal.', command: 'git --version' },
      {
        label: 'Python 3.11+',
        detail: 'Confirm Python 3.11 or newer works in your terminal.',
        command: 'python3 --version',
        commandNote: '(on Windows: `py --version`, or `python --version` if `py` is not found)',
        note: {
          lead: 'On a Mac, do this a few days before.',
          body: "If a window offers to install the command line developer tools, click Install and let it finish. If `python3 --version` says 3.9, that is Apple's own copy and too old: install Python from python.org. On a company laptop, ask your IT department for both.",
        },
      },
    ],
    // TODO: add the setup verification command for the starter repo.
    starterRepoVerifyCommand: null,
  },
  materials: {
    // TODO: add the starter repo URL.
    starterRepoUrl: null,
    // TODO: add the slides link.
    slidesUrl: null,
    // TODO: add the recording link.
    recordingUrl: null,
  },
  agenda: {
    items: [
      {
        time: '1:00 to 1:05 PM',
        minutes: 5,
        segment: 'Setup check and framing',
        focus: 'Confirm local tools and define why incident lessons vanish and runbooks go stale.',
      },
      {
        time: '1:05 to 1:20 PM',
        minutes: 15,
        segment: 'Close the Incident in Git',
        focus: 'Close an incident by writing and committing a structured solution doc in git.',
      },
      {
        time: '1:20 to 1:35 PM',
        minutes: 15,
        segment: 'Prove the Runbook Is Current',
        focus: 'Add freshness metadata to a runbook and run a Python 3.11+ check that flags stale docs.',
      },
      {
        time: '1:35 to 1:45 PM',
        minutes: 10,
        segment: 'Validate Both with One Check',
        focus: 'Combine the incident-close record and the freshness check into one repeatable local check.',
      },
      {
        time: '1:45 to 1:50 PM',
        minutes: 5,
        segment: 'Recap and Q&A',
        focus: 'Review the take-home checklist and open questions.',
      },
    ],
    // TODO: set to true once the minute split is final.
    timingConfirmed: false,
  },
  concepts: [
    {
      term: 'Solution doc',
      body: 'A solution doc is a short, structured record committed to the affected repository before an incident is marked closed. It states what broke, the root cause, the fix, and how to confirm recovery, in plain text next to the code. Keeping the record in git gives the next responder working context inside the repo instead of a search through old chat threads or closed tickets.',
    },
    {
      term: 'Runbook freshness',
      body: 'Runbook freshness treats operational documentation as something you check, not something you write once and forget. Each runbook carries explicit freshness metadata, such as when it was last reviewed and what it relies on, so a script can verify it. When a runbook passes its review window or drops required fields, the check flags it before the next incident turns stale instructions into downtime.',
    },
  ],
  implementation: {
    heading: "Want this in your team's workflow?",
    body: "If you want help putting incident solution docs, runbook freshness checks, or governed AI workflows into your team's production operations, implementation work runs through Orion Intelligence Agency.",
  },
  speaker: {
    name: 'Dan Mercede',
    role: 'Principal AI Systems Engineer',
    organization: 'Orion Intelligence Agency',
    paragraphs: [
      'Operator first, then builder. Dan builds AI workflows with clear ownership: the first working version, then the tools, controls, and handoffs that keep it running.',
      'At 24 Hour Fitness from 2021 to 2025, Dan moved up from sales to General Manager of the Escondido club, where he owned a $3M+ annual P&L and led a team of about 20. He has built AI systems full time since 2025, and the reusable parts ship as open-source tools, including failclosed (merge admission for AI-written code), schemafit (structured-output schema linting, on PyPI), and mcp-context-budget (MCP tool-surface budget checks, on PyPI).',
    ],
    recognition: [
      "Speaker, NODES 2026 by Neo4j (November 12, 2026): Don't Flatten the Tree: Ingesting Branched Conversations into a Knowledge Graph",
      'Finalist, UiPath AgentHack 2026 (Track 3, UiPath Test Cloud), for Proctor',
    ],
  },
  // As listed for this session on the public conference schedule.
  coFacilitator: { name: 'Lucas Cooper-Bey', role: 'Founder', organization: 'San Diego AI Studio' },
  seo: {
    title: 'OpsWorld 2027: Solution Docs and Runbook Freshness | Dan Mercede',
    description:
      '50-minute hands-on OpsWorld 2027 workshop by Dan Mercede: close incidents with solution docs and check runbook freshness with git and Python 3.11+.',
  },
};

export const WORKSHOP_PAGES: readonly WorkshopPage[] = [OPSWORLD_2027_WORKSHOP];

export const workshopPath = (w: Pick<WorkshopPage, 'slug'>): string => `/workshops/${w.slug}`;

export const findWorkshop = (slug: string | undefined): WorkshopPage | undefined =>
  WORKSHOP_PAGES.find((w) => w.slug === slug);

// Number of open TODO slots: every null value anywhere in the page data.
export function countPendingSlots(value: unknown): number {
  if (value === null) return 1;
  if (typeof value !== 'object') return 0;
  const children: unknown[] = Array.isArray(value) ? value : Object.values(value as Record<string, unknown>);
  return children.reduce<number>((n, v) => n + countPendingSlots(v), 0);
}

// One line naming what is still open, or null when every slot is filled. The setup
// check command and exercise outputs belong to the starter files, so they are named
// by themselves only once the files are linked.
export function availabilityNotice(w: Pick<WorkshopPage, 'build' | 'setup' | 'materials'>): string | null {
  const { starterRepoUrl, slidesUrl, recordingUrl } = w.materials;
  const open: string[] = [];
  if (starterRepoUrl === null) {
    open.push('starter files');
  } else {
    if (w.build.deliverablesDetail === null) open.push('exercise outputs');
    if (w.setup.starterRepoVerifyCommand === null) open.push('setup check command');
  }
  if (slidesUrl === null) open.push('slides');
  if (recordingUrl === null) open.push('recording');
  if (open.length === 0) return null;
  const list = open.length === 1 ? open[0] : `${open.slice(0, -1).join(', ')} and ${open[open.length - 1]}`;
  return `The ${list} will be added to this page when ready.`;
}

// The page's schema.org Event. It backrefs the canonical #person for Dan, names a
// co-facilitator by name only, and carries only confirmed facts; organizer and
// street address stay out until they are confirmed (see the TODO list above).
export function workshopEventJsonLd(w: WorkshopPage): Event {
  const url = `${SITE_ORIGIN}${workshopPath(w)}`;
  return {
    '@type': 'Event',
    '@id': `${url}#event`,
    name: w.title,
    description: w.summary,
    url,
    startDate: w.event.startIso,
    endDate: w.event.endIso,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    inLanguage: 'en',
    location: {
      '@type': 'Place',
      name: w.event.venue,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Santa Clara',
        addressRegion: 'CA',
        addressCountry: 'US',
      },
    },
    superEvent: { '@type': 'Event', name: `${w.event.stage} at ${w.event.conference}` },
    performer: [
      { '@id': `${SITE_ORIGIN}/#person` },
      ...(w.coFacilitator ? [{ '@type': 'Person' as const, name: w.coFacilitator.name }] : []),
    ],
  };
}
