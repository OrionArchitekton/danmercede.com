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
  WORKSHOP_FEE_BANDS,
  publishableFeeBands,
  publishableTestimonials,
  type SpeakingTestimonial,
  type WorkshopFeeBand,
} from '../speakingData';
import { OPSWORLD_2027_WORKSHOP, WORKSHOP_PAGES, countPendingSlots } from '../workshopData';

// n1956 item 2 (Dan 2026-12-18): /speaking gains workshop fee bands, real
// testimonials and an embedded talk clip, plus the OpsWorld 2027 companion page.
// Fee bands and testimonials are gated: nothing renders until Dan sets real,
// complete values, so no price or quote can be invented by default.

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

test('fee bands stay hidden while the values are unset (the shipped TODO(Dan) state)', () => {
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
  assert.ok(SPEAKING_CLIP, 'a public talk recording exists, so the clip slot is filled');
  assert.equal(SPEAKING_CLIP!.videoId, DELIVERED_TALKS[0].videoId);
  const out = speakingHtml();
  assert.match(out, /id="speaking-clip"/);
  // At rest: a play button over a lazy preview image, no YouTube frame.
  assert.doesNotMatch(out, /<iframe\b/);
  assert.match(out, /aria-label="Play video: [^"]*Flatten the Tree/);
  assert.match(out, new RegExp(`i\\.ytimg\\.com/vi/${SPEAKING_CLIP!.videoId}/hqdefault\\.jpg"[^>]*loading="lazy"|loading="lazy"[^>]*i\\.ytimg\\.com/vi/${SPEAKING_CLIP!.videoId}`));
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
  assert.equal(ACCEPTED_FUTURE_TALKS[0].companionPageHref, WORKSHOP_ROUTE);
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
  assert.deepEqual(event!['performer'], { '@id': `${SITE_ORIGIN}/#person` });
  assert.equal(event!['url'], `${SITE_ORIGIN}${WORKSHOP_ROUTE}`);
  assert.ok(!graph.some((n) => n['@type'] === 'Person'), 'no second Person node');
  assert.doesNotMatch(text, /TODO|To be announced/i);
  const crumbs = graph.find((n) => n['@type'] === 'BreadcrumbList') as { itemListElement: Array<{ name: string }> };
  assert.deepEqual(crumbs.itemListElement.map((i) => i.name).slice(0, 2), ['Home', 'Speaking']);
});

test('the companion page renders the locked facts, shows every open TODO(Dan) as "To be announced", and routes implementation to OIA', () => {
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
  // No minimum: filling a TODO(Dan) slot must never fail this test.
  const pending = countPendingSlots(OPSWORLD_2027_WORKSHOP);
  assert.equal((out.match(/To be announced/g) ?? []).length, pending, 'each open slot renders exactly once');
  assert.equal((out.match(/data-tba=""/g) ?? []).length, pending);
  assert.doesNotMatch(out, /TODO/, 'the raw marker never reaches the page');
  const cta = out.match(/<a[^>]*data-cta-location="workshop_implementation"[^>]*>/);
  assert.ok(cta, 'expected the implementation CTA');
  assert.ok(cta![0].includes(`href="${AI_RELIABILITY_BRIDGE.href.replace(/&/g, '&amp;')}"`), 'CTA must use AI_RELIABILITY_BRIDGE.href');
  assert.match(out, /<a[^>]*href="\/speaking"/, 'links back to /speaking');
  assert.ok(!LONG_DASH_RE.test(out));
});

test('a filled slot renders its value instead of "To be announced"', () => {
  const filled = {
    ...OPSWORLD_2027_WORKSHOP,
    materials: { ...OPSWORLD_2027_WORKSHOP.materials, slidesUrl: 'https://example.org/slides' },
  };
  const out = html(React.createElement(WorkshopView, { workshop: filled }), WORKSHOP_ROUTE);
  assert.equal(countPendingSlots(filled), countPendingSlots(OPSWORLD_2027_WORKSHOP) - 1);
  assert.equal((out.match(/To be announced/g) ?? []).length, countPendingSlots(filled));
  assert.match(out, /href="https:\/\/example\.org\/slides"/);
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

// Review finding (PR 317): while the starter repo is unannounced, the checklist must
// not tell attendees to clone it before they arrive.
test('the starter repo checklist item asks for a clone only once the repo is announced', () => {
  const render = (w: typeof OPSWORLD_2027_WORKSHOP) => html(React.createElement(WorkshopView, { workshop: w }), WORKSHOP_ROUTE);
  const unset = render({ ...OPSWORLD_2027_WORKSHOP, materials: { ...OPSWORLD_2027_WORKSHOP.materials, starterRepoUrl: null } });
  assert.doesNotMatch(unset, /Clone the starter repository[^<]*before you arrive/);
  assert.match(unset, /once it is announced/);
  const set = render({ ...OPSWORLD_2027_WORKSHOP, materials: { ...OPSWORLD_2027_WORKSHOP.materials, starterRepoUrl: 'https://example.org/repo' } });
  assert.match(set, /Clone the starter repository before you arrive/);
  assert.doesNotMatch(set, /once it is announced/);
});
