import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FEATURED_ESSAY_SLUGS, featuredEssays, WORKS_HUB, THOUGHTS, WORKS, WORKS_PRIORITY, WORKS_SECTIONS, worksByPriority } from '../constants';
import { WorkCard } from '../components/WorkCard';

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
    'Available for staff/principal AI-systems roles and speaking.',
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
  for (const category of ['Open Source', 'Agent Project']) {
    const expected = WORKS_PRIORITY.filter((s) => WORKS.find((w) => w.slug === s)!.category === category);
    assert.deepEqual(worksByPriority(category).map((w) => w.slug), expected, category);
  }
  assert.equal(worksByPriority('Open Source')[0].slug, 'failclosed', 'flagship open-source work leads');
  assert.equal(worksByPriority('Agent Project')[0].slug, 'proctor', 'the finalist agent project leads');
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
