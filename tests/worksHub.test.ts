import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FEATURED_ESSAY_SLUGS, featuredEssays, WORKS_HUB, THOUGHTS, WORKS, WORKS_PRIORITY, WORKS_SECTIONS, worksByPriority } from '../constants';
import { WorkCard } from '../components/WorkCard';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AI_RELIABILITY_AUDIT, AI_RELIABILITY_BRIDGE, OFFER_PATH, READINESS_SCAN, offerPath } from '../constants';

// ---------------------------------------------------------------------------
// AC1 — the curated-pointer hard cap is code-enforced (load-bearing)
// ---------------------------------------------------------------------------

test('FEATURED_ESSAY_SLUGS is hard-capped at 3-5 entries (keeps /works from becoming a second /thoughts)', () => {
  assert.ok(
    FEATURED_ESSAY_SLUGS.length >= 3 && FEATURED_ESSAY_SLUGS.length <= 5,
    `FEATURED_ESSAY_SLUGS must hold 3-5 slugs, got ${FEATURED_ESSAY_SLUGS.length}`,
  );
  assert.equal(
    new Set(FEATURED_ESSAY_SLUGS).size,
    FEATURED_ESSAY_SLUGS.length,
    'featured slugs must be unique (no duplicate pointer)',
  );
});

test('every featured slug resolves to a THOUGHTS entry; featuredEssays() preserves order + titles', () => {
  const resolved = featuredEssays();
  assert.equal(resolved.length, FEATURED_ESSAY_SLUGS.length);
  resolved.forEach((e, i) => {
    assert.equal(e.slug, FEATURED_ESSAY_SLUGS[i], 'order preserved');
    const t = THOUGHTS.find((th) => th.slug === e.slug);
    assert.ok(t, `slug ${e.slug} present in THOUGHTS`);
    assert.equal(e.title, t!.title, 'title kept in sync with the corpus');
  });
});

test('featuredEssays() is FAIL-LOUD on an unresolved slug (no dangling internal links)', () => {
  assert.throws(
    () => featuredEssays(['this-slug-does-not-exist']),
    /not in THOUGHTS/,
    'a featured slug missing from THOUGHTS must throw at build/test, never ship a dangling link',
  );
});

test('WORKS_HUB carries the single CTA copy + contact/outbound rail', () => {
  assert.match(WORKS_HUB.availability, /Available for/);
  assert.equal(WORKS_HUB.contactHref, '/connect');
  assert.equal(WORKS_HUB.githubUrl, 'https://github.com/OrionArchitekton');
  assert.equal(WORKS_HUB.signalUrl, 'https://www.danmercede.com/notes');
});

// The pilot qualifier sits BESIDE the roles line, it does not replace it. The roles
// lane is the higher-dollar one; a pilot CTA that overwrites it dilutes both. This
// test is the guard against a future edit quietly collapsing the two into one.
test('WORKS_HUB.pilot adds a second qualifier without touching the roles line', () => {
  assert.equal(
    WORKS_HUB.availability,
    'Available for AI adoption, implementation, and operations roles, and for speaking.',
    'the roles availability line must stay byte-identical; the pilot line is additive',
  );
  assert.ok(
    typeof WORKS_HUB.pilot === 'string' && WORKS_HUB.pilot.trim().length > 0,
    'WORKS_HUB.pilot must be non-empty copy',
  );
  assert.notEqual(WORKS_HUB.pilot, WORKS_HUB.availability, 'pilot must be distinct copy, not a duplicate');
  for (const dash of ['—', '–', '―']) {
    assert.ok(!WORKS_HUB.pilot.includes(dash), `pilot copy must not contain a long dash (${dash})`);
  }
});

// ---------------------------------------------------------------------------
// /works order is by importance (WORKS_PRIORITY), and cards carry no ship date
// ---------------------------------------------------------------------------
// Dates made the page read as a publishing calendar (many ships landed in one
// month), and date order buried the flagship work. The page now shows no date
// and follows an explicit priority list. Structured data keeps datePublished
// (tests/worksJsonLd.test.ts); only the visible card changed.

test('WORKS_PRIORITY lists every work exactly once, so a new ship must be placed deliberately', () => {
  const slugs = WORKS.map((w) => w.slug);
  assert.equal(new Set(WORKS_PRIORITY).size, WORKS_PRIORITY.length, 'no duplicate priority slugs');
  assert.deepEqual([...WORKS_PRIORITY].sort(), [...slugs].sort(), 'priority list and WORKS must hold the same slugs');
});

test('each /works section renders in priority order, not by date', () => {
  for (const category of WORKS_SECTIONS) {
    const expected = WORKS_PRIORITY.filter((s) => WORKS.find((w) => w.slug === s)!.category === category);
    assert.deepEqual(worksByPriority(category).map((w) => w.slug), expected, category);
  }
  assert.equal(worksByPriority('Open Source')[0].slug, 'failclosed', 'flagship open-source work leads');
  assert.equal(worksByPriority('Agent Project')[0].slug, 'proctor', 'the finalist agent project leads');
  assert.deepEqual([...WORKS_SECTIONS], ['Open Source', 'Agent Project', 'Personal Project'], 'personal projects come last');
  assert.deepEqual(worksByPriority('Personal Project').map((w) => w.slug), ['night-chopper']);
});

test('worksByPriority fails loud when a work is missing from the priority list', () => {
  const works = [
    { title: 'A', description: 'a', category: 'Open Source', repo: 'r', slug: 'a' },
    { title: 'B', description: 'b', category: 'Open Source', repo: 'r', slug: 'b' },
  ];
  assert.deepEqual(worksByPriority('Open Source', works, ['b', 'a']).map((w) => w.slug), ['b', 'a']);
  assert.throws(() => worksByPriority('Open Source', works, ['a']), /b/);
});

test('a Works card shows no ship date', () => {
  const dated = WORKS.filter((w) => w.date);
  assert.ok(dated.length > 0, 'guards against a vacuous pass: some works carry a date');
  for (const work of dated) {
    const html = renderToStaticMarkup(createElement(WorkCard, { work }));
    assert.ok(html.includes(work.category), `${work.slug}: category still shown`);
    assert.ok(!html.includes(work.date!), `${work.slug}: date must not render`);
    assert.doesNotMatch(html, /\b20\d\d-\d\d-\d\d\b/, `${work.slug}: no ISO date of any kind`);
  }
});

test('every work belongs to a section the page renders, so none is dropped silently', () => {
  for (const work of WORKS) {
    assert.ok(
      (WORKS_SECTIONS as readonly string[]).includes(work.category),
      `${work.slug}: category "${work.category}" is not a /works section (${WORKS_SECTIONS.join(', ')})`,
    );
  }
  assert.throws(() => worksByPriority('Open source'), /not a \/works section/);
});

// n1956 (1) OFFER PATH, a conversion change. The /works "five-day readout" line was
// a dead end (no scope, price, intake, or delivery anywhere; AUDIT-CLAIMS-VERIFIED
// section 3). It now routes to OIA's AI reliability audit, and every commercial CTA
// on these pages resolves to AI_RELIABILITY_BRIDGE.href so the Track B flag moves
// them together. /connect is out of scope here (PR 314 reorders it).

const LONG_DASHES = /[\u2013\u2014\u2015]/;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');

test('/works no longer offers the five-day log readout', () => {
  assert.doesNotMatch(WORKS_HUB.pilot, /five-day|readout|own logs/i);
  assert.doesNotMatch(appSrc, /five-day readout|readout on your own logs/i);
});

test('the live audit line quotes OIA /ai-reliability facts verbatim', () => {
  assert.equal(AI_RELIABILITY_AUDIT.name, '1-Workflow AI Reliability Audit');
  assert.equal(AI_RELIABILITY_AUDIT.price, '$1,500');
  assert.equal(AI_RELIABILITY_AUDIT.terms, 'One-time fixed fee (5 business days delivery)');
  assert.equal(
    AI_RELIABILITY_AUDIT.scope,
    'Remote review of 1 LLM or MCP workflow repository covering JSON-Schema contracts, tool ceilings, prompt/model drift points, and escalation boundaries',
  );
  const live = offerPath(true);
  assert.ok(live.line.includes(AI_RELIABILITY_AUDIT.name));
  assert.ok(live.line.includes(AI_RELIABILITY_AUDIT.price));
  assert.ok(live.line.includes(AI_RELIABILITY_AUDIT.terms));
  assert.ok(live.line.toLowerCase().includes(AI_RELIABILITY_AUDIT.scope.toLowerCase()));
  assert.equal(live.href, AI_RELIABILITY_BRIDGE.targetHref);
});

test('with Track B off, the copy names no audit fact the fallback page does not sell', () => {
  const off = offerPath(false);
  assert.equal(off.href, AI_RELIABILITY_BRIDGE.fallbackHref);
  for (const fact of [AI_RELIABILITY_AUDIT.name, AI_RELIABILITY_AUDIT.price, '5 business days']) {
    for (const text of [off.line, off.cta, off.home, off.detail]) {
      assert.ok(!text.includes(fact), `fallback copy must not claim "${fact}": ${text}`);
    }
  }
});

test('offer copy is plain: no long dashes, non-empty, distinct from the roles line', () => {
  for (const o of [offerPath(true), offerPath(false)]) {
    for (const text of [o.line, o.cta, o.home, o.detail]) {
      assert.ok(text.trim().length > 0);
      assert.doesNotMatch(text, LONG_DASHES);
    }
  }
  assert.equal(OFFER_PATH.href, AI_RELIABILITY_BRIDGE.href);
  assert.equal(WORKS_HUB.pilot, OFFER_PATH.line);
  assert.equal(WORKS_HUB.pilotHref, AI_RELIABILITY_BRIDGE.href);
  assert.notEqual(WORKS_HUB.pilot, WORKS_HUB.availability);
});

// Every commercial CTA (offer, hire, audit, readiness) resolves to the bridge, so the
// Track B flag moves them together. Non-commercial OIA links (the /ecosystem venture
// card, /proof evidence sources, Organization JSON-LD) are not CTA locations and are
// left alone. builtPageRender.test.ts checks the same set in the built pages.
const COMMERCIAL_CTA_LOCATIONS = [
  'home_implementation',
  'ecosystem_readiness',
  'proof_readiness',
  'proof_runnable_callout',
  'case_study',
  'thoughts_routing',
  'works_outbound_rail',
] as const;

test('every commercial CTA anchor in App.tsx links AI_RELIABILITY_BRIDGE.href', () => {
  for (const loc of COMMERCIAL_CTA_LOCATIONS) {
    const at = appSrc.indexOf(`data-cta-location="${loc}"`);
    assert.ok(at > 0, `${loc}: location must exist`);
    assert.equal(appSrc.indexOf(`data-cta-location="${loc}"`, at + 1), -1, `${loc}: one anchor`);
    const tag = appSrc.slice(appSrc.lastIndexOf('<a', at), appSrc.indexOf('>', at));
    assert.match(tag, /href=\{AI_RELIABILITY_BRIDGE\.href\}/, `${loc}: ${tag}`);
  }
  const works = appSrc.indexOf('data-cta-location="works_availability"');
  assert.match(appSrc.slice(works, appSrc.indexOf('</div>', works)), /href=\{WORKS_HUB\.pilotHref\}/);
});

test('the hub-side Readiness Scan href survives only on /connect (out of scope, PR 314)', () => {
  const connect = appSrc.slice(appSrc.indexOf('const ConnectPage'), appSrc.indexOf('const LegalPage'));
  const outside = appSrc.replace(connect, '');
  assert.ok(connect.includes('READINESS_SCAN.href'), 'control: /connect still carries it');
  assert.doesNotMatch(outside, /READINESS_SCAN\.href/);
  // The bridge fallback is also /readiness-scan, but with its own Track B UTMs, so
  // the old hub_cta href stays distinguishable under either flag state.
  assert.notEqual(READINESS_SCAN.href, AI_RELIABILITY_BRIDGE.href);
});

// Review round 1 (PR 316): with Track B off the bridge lands on the Readiness Scan,
// which OIA scopes to public websites ("LLM/MCP repositories qualify for the ...
// AI Reliability Audit"), so the fallback /works line must not invite agent, LLM,
// or MCP teams. And the longer live label must be free to wrap on a 320 px screen.
test('the Track B off /works line does not invite agent or LLM workflow buyers', () => {
  assert.doesNotMatch(offerPath(false).line, /agent|LLM|MCP|production/i);
});

test('anchors that render the offer label may wrap (no whitespace-nowrap)', () => {
  for (const loc of ['proof_readiness', 'ecosystem_readiness']) {
    const at = appSrc.indexOf(`data-cta-location="${loc}"`);
    const tag = appSrc.slice(appSrc.lastIndexOf('<a', at), appSrc.indexOf('>', at));
    assert.doesNotMatch(tag, /whitespace-nowrap/, loc);
  }
});

// A filter or a search hides whole sections of /works. The jump links to those sections
// must show everything first, or a click leads nowhere.
test('every /works jump link to a filtered section shows all builds first', () => {
  const app = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const page = app.slice(app.indexOf('const WorksPage = '), app.indexOf('id="open-source"'));
  assert.match(page, /const showAllBuilds = \(\) => \{\s*setCategoryFilter\('all'\);\s*setWorkQuery\(''\);\s*\};/);
  for (const id of ['open-source', 'agent-projects', 'personal-projects']) {
    assert.ok(app.includes(`id="${id}"`), `${id}: the section exists`);
    assert.ok(page.includes(`<a href="#${id}" onClick={showAllBuilds}`), `${id}: the link resets the filters`);
  }
});
