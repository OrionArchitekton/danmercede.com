import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import SpeakingView from '../components/SpeakingView';
import { SpeakingClip, SpeakingTestimonials, WorkshopFeeBands } from '../components/SpeakingExtras';
import WorkshopView from '../components/WorkshopView';
import { AI_RELIABILITY_BRIDGE } from '../constants';
import { routeJsonLdText, routeMetaFor, workshopMeta, workshopPaths, renderWorkshopSitemapEntries, SITE_ORIGIN } from '../seoMeta';
import { buildSitemapExtraEntries, collectRoutes } from '../scripts/injectRouteMeta';
import {
  ACCEPTED_FUTURE_TALKS,
  DELIVERED_TALKS,
  SPEAKING_CLIP,
  SPEAKING_TESTIMONIALS,
  STAGE_PROOF_STRIP,
  WORKSHOP_FEE_BANDS,
  findTalk,
  publishableFeeBands,
  publishableTestimonials,
  type SpeakingTestimonial,
  type WorkshopFeeBand,
} from '../speakingData';
import { OPSWORLD_2027_WORKSHOP, WORKSHOP_PAGES, availabilityNotice, countPendingSlots, type WorkshopPage } from '../workshopData';

// Since 2026-12-18 /speaking has workshop fee bands, real
// testimonials and an embedded talk clip, plus the OpsWorld 2027 companion page.
// Fee bands and testimonials are gated: nothing renders until real,
// complete values are set, so no price or quote can be invented by default.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LONG_DASH_RE = /[\u2013\u2014\u2015]/;
const html = (el: React.ReactElement, at = '/speaking') =>
  renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [at] }, el));
const speakingHtml = () => html(React.createElement(SpeakingView));

// ---------------------------------------------------------------- fee bands

const band = (over: Partial<WorkshopFeeBand> = {}): WorkshopFeeBand => ({
  workshopId: 'WORKSHOP-A',
  label: 'Fixture workshop',
  minUsd: null,
  maxUsd: null,
  ...over,
});

test('fee bands stay hidden while the values are unset (the shipped state)', () => {
  assert.ok(WORKSHOP_FEE_BANDS.length > 0, 'expected a fee band slot per private workshop');
  assert.equal(html(React.createElement(WorkshopFeeBands, { bands: [band(), band({ workshopId: 'WORKSHOP-B' })] })), '');
  // A half-filled band is not a band: one bound alone never renders.
  assert.equal(html(React.createElement(WorkshopFeeBands, { bands: [band({ minUsd: 2500 })] })), '');
  assert.equal(html(React.createElement(WorkshopFeeBands, { bands: [band({ maxUsd: 4000 })] })), '');
  // Nonsense values fail closed.
  for (const bad of [band({ minUsd: 5000, maxUsd: 1000 }), band({ minUsd: -1, maxUsd: 10 }), band({ minUsd: Number.NaN, maxUsd: 10 }), band({ minUsd: 0, maxUsd: 0 })]) {
    assert.deepEqual(publishableFeeBands([bad]), [], JSON.stringify(bad));
  }
  assert.equal(html(React.createElement(WorkshopFeeBands, { bands: [] })), '');
});

test('fee bands render once real values are set, as a plain range with no long dash', () => {
  const out = html(React.createElement(WorkshopFeeBands, { bands: [band({ minUsd: 2500, maxUsd: 4000 }), band({ workshopId: 'WORKSHOP-B' })] }));
  assert.match(out, /id="workshop-fee-bands"/);
  assert.match(out, /Fixture workshop/);
  assert.match(out, /\$2,500 to \$4,000/);
  assert.equal((out.match(/<li\b/g) ?? []).length, 1, 'only the complete band renders');
  assert.ok(!LONG_DASH_RE.test(out));
});

test('/speaking shows the fee bands block exactly when a shipped band is complete', () => {
  const out = speakingHtml();
  const shown = /id="workshop-fee-bands"/.test(out);
  assert.equal(shown, publishableFeeBands(WORKSHOP_FEE_BANDS).length > 0);
  for (const b of WORKSHOP_FEE_BANDS) {
    const bothSet = b.minUsd !== null && b.maxUsd !== null;
    const bothUnset = b.minUsd === null && b.maxUsd === null;
    assert.ok(bothSet || bothUnset, `${b.workshopId}: set both bounds or neither`);
    if (bothSet) assert.equal(publishableFeeBands([b]).length, 1, `${b.workshopId}: a set band must be valid`);
  }
});

// ------------------------------------------------------------- testimonials

const quote = (over: Partial<SpeakingTestimonial> = {}): SpeakingTestimonial => ({
  quote: 'Fixture quote for the renderer only.',
  name: 'Fixture Person',
  role: 'Fixture Role',
  organization: 'Fixture Org',
  sourceUrl: 'https://example.org/fixture-source',
  ...over,
});

test('testimonials render nothing when there are none, and drop any entry that is not fully attributable', () => {
  assert.equal(html(React.createElement(SpeakingTestimonials, { items: [] })), '');
  for (const bad of [
    quote({ name: '' }),
    quote({ role: ' ' }),
    quote({ organization: '' }),
    quote({ quote: '' }),
    quote({ sourceUrl: '' }),
    quote({ sourceUrl: 'http://example.org/insecure' }),
    quote({ sourceUrl: 'javascript:alert(1)' }),
    quote({ sourceUrl: 'not a url' }),
  ]) {
    assert.deepEqual(publishableTestimonials([bad]), [], JSON.stringify(bad));
    assert.equal(html(React.createElement(SpeakingTestimonials, { items: [bad] })), '');
  }
});

test('a complete testimonial renders with name, role, organization and a source link', () => {
  const out = html(React.createElement(SpeakingTestimonials, { items: [quote(), quote({ name: '' })] }));
  assert.match(out, /id="speaking-testimonials"/);
  assert.equal((out.match(/<blockquote\b/g) ?? []).length, 1);
  assert.match(out, /Fixture Person/);
  assert.match(out, /Fixture Role/);
  assert.match(out, /Fixture Org/);
  assert.match(out, /<a[^>]*href="https:\/\/example\.org\/fixture-source"[^>]*rel="noopener noreferrer"/);
});

test('shipped testimonials: none invented, every entry complete, /speaking renders the block only when one exists', () => {
  assert.deepEqual(publishableTestimonials(SPEAKING_TESTIMONIALS), [...SPEAKING_TESTIMONIALS], 'every shipped testimonial must be fully attributable');
  assert.equal(/id="speaking-testimonials"/.test(speakingHtml()), SPEAKING_TESTIMONIALS.length > 0);
});

// --------------------------------------------------------------------- clip

test('the clip is the real NODES 2026 recording, embedded click-to-load from youtube-nocookie', () => {
  const out = speakingHtml();
  assert.equal(/id="speaking-clip"/.test(out), SPEAKING_CLIP !== null, 'null hides the clip');
  if (SPEAKING_CLIP === null) return;
  // Review finding (PR 317): by id, so a newer talk listed first cannot swap the recording.
  const nodes = findTalk(DELIVERED_TALKS, 'nodes-2026');
  assert.equal(SPEAKING_CLIP.videoId, nodes.videoId);
  assert.equal(SPEAKING_CLIP.title, nodes.title);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'speakingData.ts'), 'utf8'), /DELIVERED_TALKS\[/);
  // At rest: a play button over a lazy preview image, no YouTube frame.
  assert.doesNotMatch(out, /<iframe\b/);
  assert.match(out, /aria-label="Play video: [^"]*Flatten the Tree/);
  assert.match(out, new RegExp(`i\\.ytimg\\.com/vi/${SPEAKING_CLIP.videoId}/hqdefault\\.jpg"[^>]*loading="lazy"|loading="lazy"[^>]*i\\.ytimg\\.com/vi/${SPEAKING_CLIP.videoId}`));
  const player = fs.readFileSync(path.join(root, 'components', 'GuideVideo.tsx'), 'utf8');
  assert.match(player, /YOUTUBE_EMBED_ORIGIN = 'https:\/\/www\.youtube-nocookie\.com'/);
  assert.match(player, /title=\{`Video: \$\{title\}`\}/);
});

test('an empty clip slot renders nothing', () => {
  assert.equal(html(React.createElement(SpeakingClip, { clip: null })), '');
  assert.equal(html(React.createElement(SpeakingClip, { clip: { videoId: 'bad id', title: 'x', caption: 'x' } })), '');
});

// -------------------------------------------------- OpsWorld companion page

const WORKSHOP_ROUTE = '/workshops/opsworld-2027';

test('/speaking links its OpsWorld entry to the companion page', () => {
  assert.equal(findTalk(ACCEPTED_FUTURE_TALKS, 'opsworld-2027').companionPageHref, WORKSHOP_ROUTE);
  assert.match(speakingHtml(), /<a[^>]*href="\/workshops\/opsworld-2027"[^>]*>[^<]*Workshop companion page/);
});

test('the companion page is a published route with meta, sitemap entry and prerender', () => {
  assert.deepEqual(workshopPaths(), [WORKSHOP_ROUTE]);
  assert.deepEqual(WORKSHOP_PAGES.map((w) => w.slug), ['opsworld-2027']);
  const meta = routeMetaFor(WORKSHOP_ROUTE);
  assert.ok(meta, 'routeMetaFor must resolve the workshop route');
  assert.deepEqual(routeMetaFor(`${WORKSHOP_ROUTE}/`), meta);
  assert.match(meta!.title, / \| Dan Mercede$/);
  assert.ok(meta!.title.length <= 70, `title is ${meta!.title.length} chars`);
  assert.ok(meta!.description && meta!.description.length <= 155, 'meta description under 155 chars');
  assert.match(workshopMeta('nope').title, /Not Found/);
  assert.ok(collectRoutes().some((r) => r.path === WORKSHOP_ROUTE), 'prerendered by injectRouteMeta');
  const sitemap = renderWorkshopSitemapEntries();
  assert.match(sitemap, new RegExp(`<loc>${SITE_ORIGIN}/workshops/opsworld-2027</loc>`));
  assert.ok(buildSitemapExtraEntries().includes(sitemap), 'the built sitemap carries the workshop entry');
  const committed = fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8');
  assert.doesNotMatch(committed, /\/workshops\//, 'workshop entries are build-generated, never committed');
});

test('the companion page JSON-LD is an Event performed by the canonical #person, with no placeholder text', () => {
  const meta = routeMetaFor(WORKSHOP_ROUTE)!;
  const text = routeJsonLdText(WORKSHOP_ROUTE, meta);
  const graph = JSON.parse(text)['@graph'] as Array<Record<string, unknown>>;
  const event = graph.find((n) => n['@type'] === 'Event');
  assert.ok(event, 'expected an Event node');
  assert.equal(event!['startDate'], '2027-02-09T13:00:00-08:00');
  assert.equal(event!['endDate'], '2027-02-09T13:50:00-08:00');
  // Dan by reference to the hub #person, then the co-facilitator by name only.
  assert.deepEqual(event!['performer'], [
    { '@id': `${SITE_ORIGIN}/#person` },
    { '@type': 'Person', name: 'Lucas Cooper-Bey' },
  ]);
  assert.equal(event!['url'], `${SITE_ORIGIN}${WORKSHOP_ROUTE}`);
  assert.ok(!graph.some((n) => n['@type'] === 'Person'), 'no second Person node');
  assert.doesNotMatch(text, /TODO|To be announced/i);
  const crumbs = graph.find((n) => n['@type'] === 'BreadcrumbList') as { itemListElement: Array<{ name: string }> };
  assert.deepEqual(crumbs.itemListElement.map((i) => i.name).slice(0, 2), ['Home', 'Speaking']);
});

test('the companion page renders the locked facts, carries no placeholder text, and routes implementation to OIA', () => {
  const out = html(React.createElement(WorkshopView, { workshop: OPSWORLD_2027_WORKSHOP }), WORKSHOP_ROUTE);
  for (const fact of [
    'Close Incidents With Solution Docs and Check Runbook Freshness',
    'OpsWorld Stage (PRO)',
    'DeveloperWeek 2027',
    'Santa Clara Convention Center',
    'Tuesday, February 9, 2027',
    '1:00 to 1:50 PM PST',
    '50-minute hands-on workshop',
    'Principal AI Systems Engineer',
    'Orion Intelligence Agency',
  ]) {
    assert.ok(out.includes(fact), `missing fact: ${fact}`);
  }
  assert.equal((out.match(/<h1\b/g) ?? []).length, 1);
  assert.doesNotMatch(out, /TODO|to be announced|announced|\bTBA\b|>null</i, 'no placeholder reaches the page');
  const cta = out.match(/<a[^>]*data-cta-location="workshop_implementation"[^>]*>/);
  assert.ok(cta, 'expected the implementation CTA');
  assert.ok(cta![0].includes(`href="${AI_RELIABILITY_BRIDGE.href.replace(/&/g, '&amp;')}"`), 'CTA must use AI_RELIABILITY_BRIDGE.href');
  assert.match(out, /<a[^>]*href="\/speaking"/, 'links back to /speaking');
  assert.ok(!LONG_DASH_RE.test(out));
});

test('the page says once, in the header, which conference passes include the workshop', () => {
  // The approved words (2026-12-22); the conference feed lists the PRO and PREMIUM passes.
  const line = 'Open to PRO and PREMIUM pass holders';
  assert.equal(OPSWORLD_2027_WORKSHOP.event.passNote, line);
  const out = html(React.createElement(WorkshopView, { workshop: OPSWORLD_2027_WORKSHOP }), WORKSHOP_ROUTE);
  const header = out.slice(out.indexOf('<header'), out.indexOf('</header>'));
  assert.ok(header.includes(`>${line}</p>`), 'the pass line is its own paragraph in the header');
  assert.equal(out.split(line).length - 1, 1, 'and appears once');
});

// Some laptops cannot be repaired in the room, so the page says before the day what to
// check on Windows and on a Mac. Every command keeps the code look inside the sentence.
test('the Python check gives the Windows commands and tells Mac users to start days before', () => {
  const out = html(React.createElement(WorkshopView, { workshop: OPSWORLD_2027_WORKSHOP }), WORKSHOP_ROUTE);
  const item = out.match(/<li\b[^>]*><strong[^>]*>Python 3\.11\+:<\/strong>[\s\S]*?<\/li>/)?.[0] ?? '';
  const paragraphs = item.split(/<p\b[^>]*>/).map((part) => part.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").trim());
  assert.deepEqual(paragraphs, [
    'Python 3.11+: Confirm Python 3.11 or newer works in your terminal. python3 --version (on Windows: py --version, or python --version if py is not found)',
    "On a Mac, do this a few days before. If a window offers to install the command line developer tools, click Install and let it finish. If python3 --version says 3.9, that is Apple's own copy and too old: install Python from python.org. On a company laptop, ask your IT department for both.",
  ]);
  assert.deepEqual(
    [...item.matchAll(/<code class="[^"]*\bfont-mono\b[^"]*">([^<]*)<\/code>/g)].map((m) => m[1]),
    ['python3 --version', 'py --version', 'python --version', 'py', 'python3 --version'],
  );
  assert.match(item, /<strong[^>]*>On a Mac, do this a few days before\.<\/strong>/);
  assert.doesNotMatch(item, /`/, 'no raw backtick reaches the page');
});

// The five open slots, filled or not, in every combination.
const SLOT_VALUES = {
  deliverablesDetail: 'Fixture deliverables detail',
  starterRepoVerifyCommand: 'python3 fixture_check.py',
  starterRepoUrl: 'https://example.org/repo',
  slidesUrl: 'https://example.org/slides',
  recordingUrl: 'https://example.org/recording',
} as const;
type Slot = keyof typeof SLOT_VALUES;
const SLOTS = Object.keys(SLOT_VALUES) as Slot[];
const withFilled = (filled: readonly Slot[]): WorkshopPage => {
  const v = (slot: Slot) => (filled.includes(slot) ? SLOT_VALUES[slot] : null);
  const w = OPSWORLD_2027_WORKSHOP;
  return {
    ...w,
    build: { ...w.build, deliverablesDetail: v('deliverablesDetail') },
    setup: { ...w.setup, starterRepoVerifyCommand: v('starterRepoVerifyCommand') },
    materials: { starterRepoUrl: v('starterRepoUrl'), slidesUrl: v('slidesUrl'), recordingUrl: v('recordingUrl') },
  };
};
const renderWorkshop = (w: WorkshopPage) => html(React.createElement(WorkshopView, { workshop: w }), WORKSHOP_ROUTE);

test('open slots share one availability notice that shrinks as values arrive and then disappears', () => {
  const notice = (...filled: Slot[]) => availabilityNotice(withFilled(filled));
  assert.equal(notice(), 'The starter files, slides and recording will be added to this page when ready.');
  assert.equal(notice('slidesUrl'), 'The starter files and recording will be added to this page when ready.');
  assert.equal(notice('starterRepoUrl', 'deliverablesDetail', 'starterRepoVerifyCommand', 'slidesUrl'), 'The recording will be added to this page when ready.');
  // Once the files are linked, whatever is still missing about them is named by itself.
  assert.equal(notice('starterRepoUrl', 'slidesUrl', 'recordingUrl'), 'The exercise outputs and setup check command will be added to this page when ready.');
  assert.equal(notice(...SLOTS), null);
});

test('each filled slot shows in its own place, each empty one shows nothing, in all 32 combinations', () => {
  for (let mask = 0; mask < 2 ** SLOTS.length; mask += 1) {
    const filled = SLOTS.filter((_, i) => mask & (1 << i));
    const w = withFilled(filled);
    const out = renderWorkshop(w);
    const at = filled.join('+') || 'none filled';
    assert.equal(countPendingSlots(w), SLOTS.length - filled.length, `${at}: only these five slots can be open`);
    for (const slot of SLOTS) {
      assert.equal(out.includes(SLOT_VALUES[slot]), filled.includes(slot), `${at}: ${slot}`);
    }
    for (const [slot, label] of [
      ['deliverablesDetail', 'Exact starter files and exercise outputs:'],
      ['starterRepoVerifyCommand', 'Setup check command:'],
      ['starterRepoUrl', 'Starter repo:'],
      ['starterRepoUrl', 'Starter repository:'],
      ['slidesUrl', 'Slides:'],
      ['recordingUrl', 'Recording:'],
    ] as const) {
      assert.equal(out.includes(label), filled.includes(slot), `${at}: label "${label}"`);
    }
    const text = availabilityNotice(w);
    assert.equal(text === null, countPendingSlots(w) === 0, `${at}: notice shows exactly while something is open`);
    assert.equal((out.match(/data-availability-notice=""/g) ?? []).length, text === null ? 0 : 1, at);
    if (text !== null) assert.ok(out.includes(`>${text}<`), at);
    assert.doesNotMatch(out, /announced|TODO/i, at);
  }
});

test('filled links are real links, and the shipped page renders its own notice', () => {
  const out = renderWorkshop(withFilled(SLOTS));
  for (const url of [SLOT_VALUES.starterRepoUrl, SLOT_VALUES.slidesUrl, SLOT_VALUES.recordingUrl]) {
    assert.match(out, new RegExp(`<a href="${url}" target="_blank" rel="noopener noreferrer"`));
  }
  assert.match(out, /Clone the starter repository before you arrive/);
  const shipped = availabilityNotice(OPSWORLD_2027_WORKSHOP);
  assert.equal(renderWorkshop(OPSWORLD_2027_WORKSHOP).includes('data-availability-notice'), shipped !== null);
});

test('the speaker section names the co-facilitator directly under Dan, as plain text from the page data', () => {
  assert.deepEqual(OPSWORLD_2027_WORKSHOP.coFacilitator, {
    name: 'Lucas Cooper-Bey',
    role: 'Founder',
    organization: 'San Diego AI Studio',
  });
  const out = html(React.createElement(WorkshopView, { workshop: OPSWORLD_2027_WORKSHOP }), WORKSHOP_ROUTE);
  const speaker = out.slice(out.indexOf('id="workshop-speaker-heading"'));
  assert.match(speaker, /^[^>]*>Speaker<\/h2>/);
  assert.match(
    speaker,
    /<strong>Dan Mercede<\/strong>, Principal AI Systems Engineer, Orion Intelligence Agency<\/p><p[^>]*>Co-facilitator: Lucas Cooper-Bey, Founder, San Diego AI Studio<\/p>/,
  );
  assert.equal((out.match(/Cooper-Bey/g) ?? []).length, 1, 'named once, with no link, bio or photo');
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'components', 'WorkshopView.tsx'), 'utf8'), /Cooper-Bey|San Diego AI Studio/);
});

// The check reads the review date. It does not notice other missing fields.
test('the freshness text promises only what the check reads', () => {
  const out = html(React.createElement(WorkshopView, { workshop: OPSWORLD_2027_WORKSHOP }), WORKSHOP_ROUTE);
  assert.ok(
    out.includes('When a runbook passes its review window, or its date is missing, the check flags it before the next incident turns stale instructions into downtime.</p>'),
    'the approved sentence closes the paragraph',
  );
  assert.doesNotMatch(out, /required fields/);
});

test('the agenda names all five segments and keeps the 5, 15, 15, 10, 5 minute split', () => {
  assert.deepEqual(
    OPSWORLD_2027_WORKSHOP.agenda.items.map((i) => [i.segment, i.minutes]),
    [
      ['Setup check and framing', 5],
      ['Close the Incident in Git', 15],
      ['Prove the Runbook Is Current', 15],
      ['Validate Both with One Check', 10],
      ['Recap and Q&A', 5],
    ],
  );
  const out = html(React.createElement(WorkshopView, { workshop: OPSWORLD_2027_WORKSHOP }), WORKSHOP_ROUTE);
  for (const name of ['Close the Incident in Git', 'Prove the Runbook Is Current', 'Validate Both with One Check']) {
    assert.match(out, new RegExp(`<td[^>]*>${name}</td>`), name);
  }
});

// Review finding (PR 317): the split is a plan until it is confirmed, so the table must
// say so; the 50-minute slot itself is confirmed and stays visible in both states.
test('the agenda reads as planned until the timing is confirmed', () => {
  const render = (timingConfirmed: boolean) =>
    html(
      React.createElement(WorkshopView, {
        workshop: { ...OPSWORLD_2027_WORKSHOP, agenda: { ...OPSWORLD_2027_WORKSHOP.agenda, timingConfirmed } },
      }),
      WORKSHOP_ROUTE,
    );
  const planned = render(false);
  assert.match(planned, /<h2[^>]*>Planned agenda \(50 minutes\)<\/h2>/);
  assert.match(planned, /The segment times below are planned\. The split may change slightly before the session\./);
  const confirmed = render(true);
  assert.match(confirmed, /<h2[^>]*>Agenda \(50 minutes\)<\/h2>/);
  assert.doesNotMatch(confirmed, /planned|may change/i);
  for (const out of [planned, confirmed]) {
    assert.match(out, /Slot: Tuesday, February 9, 2027, 1:00 to 1:50 PM PST\./);
  }
});

// Review finding (PR 317): the companion page must keep OpsWorld's own title and link
// when another talk is listed first, and must not fall back to a different talk.
test('the OpsWorld talk is found by id, whatever its place in the upcoming list', () => {
  const opsworld = ACCEPTED_FUTURE_TALKS.find((t) => t.id === 'opsworld-2027')!;
  const other = { ...opsworld, id: 'fixture-talk', title: 'Fixture talk', scheduleUrl: 'https://example.org/fixture' };
  assert.equal(findTalk([other, opsworld], 'opsworld-2027'), opsworld);
  assert.throws(() => findTalk([other], 'opsworld-2027'), /opsworld-2027/);
  assert.equal(OPSWORLD_2027_WORKSHOP.title, opsworld.title);
  assert.equal(OPSWORLD_2027_WORKSHOP.event.sessionsUrl, opsworld.scheduleUrl);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'workshopData.ts'), 'utf8'), /ACCEPTED_FUTURE_TALKS\[/);
});

// Review finding (PR 317): the visible dates and times are written by hand, so a
// reschedule in OPSWORLD_2027_EVENT must fail here until every label follows it.
test('every visible OpsWorld date and time matches the event ISO times', () => {
  const { startIso, endIso } = OPSWORLD_2027_WORKSHOP.event;
  const start = Date.parse(startIso);
  const pacific = (ms: number, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', ...opts }).format(ms).replace(/\s/g, ' ');
  const clock = (ms: number) => pacific(ms, { hour: 'numeric', minute: '2-digit' });
  const range = (from: number, to: number) => {
    const [a, b] = [clock(from), clock(to)];
    return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} to ${b}` : `${a} to ${b}`;
  };
  const zone = pacific(start, { timeZoneName: 'short' }).split(' ').pop();
  const longDate = pacific(start, { year: 'numeric', month: 'long', day: 'numeric' });

  const { event, agenda } = OPSWORLD_2027_WORKSHOP;
  assert.equal(event.dateLabel, `${pacific(start, { weekday: 'long' })}, ${longDate}`);
  assert.equal(event.timeLabel, `${range(start, Date.parse(endIso))} ${zone}`);

  let at = start;
  for (const item of agenda.items) {
    const end = at + item.minutes * 60_000;
    assert.equal(item.time, range(at, end), item.segment);
    at = end;
  }
  assert.equal(at, Date.parse(endIso), 'the segments fill the slot exactly');
  assert.equal((at - start) / 60_000, 50, 'the page copy says 50 minutes');

  // The /speaking card and proof strip show the same session.
  const card = ACCEPTED_FUTURE_TALKS.find((t) => t.id === 'opsworld-2027')!;
  assert.equal(card.date, startIso.slice(0, 10));
  assert.equal(card.displayDate, longDate);
  assert.equal(card.time, `${clock(start)} - ${clock(Date.parse(endIso))} ${zone}`);
  const strip = STAGE_PROOF_STRIP.find((p) => p.value === 'OpsWorld 2027')!;
  assert.ok(strip.detail.startsWith(pacific(start, { year: 'numeric', month: 'short', day: 'numeric' })), strip.detail);
});

test('speaking and workshop sources carry no long dashes', () => {
  for (const rel of ['speakingData.ts', 'workshopData.ts', 'components/SpeakingExtras.tsx', 'components/WorkshopView.tsx', 'components/SpeakingView.tsx']) {
    assert.ok(!LONG_DASH_RE.test(fs.readFileSync(path.join(root, rel), 'utf8')), rel);
  }
});

test('analytics attributes the companion page by its own route, and unknown workshop slugs to a bucket', async () => {
  const { routeForAnalytics } = await import('../analytics/ctaClick');
  assert.equal(routeForAnalytics(WORKSHOP_ROUTE), WORKSHOP_ROUTE);
  assert.equal(routeForAnalytics(`${WORKSHOP_ROUTE}/`), WORKSHOP_ROUTE);
  assert.equal(routeForAnalytics('/workshops/someone-typed-this'), '/workshops/other');
});

// Review finding (PR 317): one session, one structured-data identity. /speaking and
// the companion page emit the same Event @id, url and dates.
test('/speaking and the companion page describe OpsWorld 2027 as one Event', () => {
  const eventsOn = (route: string) =>
    (JSON.parse(routeJsonLdText(route, routeMetaFor(route)!))['@graph'] as Array<Record<string, unknown>>).filter(
      (n) => n['@type'] === 'Event' && String(n['@id']).includes('opsworld'),
    );
  const [onSpeaking] = eventsOn('/speaking');
  const [onPage] = eventsOn(WORKSHOP_ROUTE);
  assert.ok(onSpeaking && onPage, 'both routes emit the OpsWorld Event');
  for (const key of ['@id', 'url', 'startDate', 'endDate']) {
    assert.equal(onSpeaking[key], onPage[key], key);
  }
  assert.equal(onPage['@id'], `${SITE_ORIGIN}${WORKSHOP_ROUTE}#event`);
});
