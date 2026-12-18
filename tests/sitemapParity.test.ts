import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_ORIGIN,
  ROUTE_META,
  caseStudyPaths,
  worksMicrositePaths,
  thoughtPaths,
  indexableThoughtPaths,
  NOINDEX_ROBOTS,
  renderThoughtSitemapEntries,
  guidePaths,
  renderGuideSitemapEntries,
  notePaths,
  renderNoteSitemapEntries,
} from '../seoMeta';
import type { Guide } from '../types';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The committed public/sitemap.xml carries ONLY the static (ROUTE_META) + case-study
// routes. The per-thought entries are GENERATED at build (injectRouteMeta writes them
// into build/sitemap.xml from the THOUGHTS corpus) so a weekly/manual substrate-sync —
// which only diffs+commits constants.generated.ts — does not need to also hand-edit the
// sitemap (it would otherwise drift and break CI on every content refresh). This guard
// keeps the committed file in lockstep with the static route source of truth.
const normalize = (u: string) => u.replace(/\/+$/, '');
const toLoc = (p: string) => normalize(new URL(p, SITE_ORIGIN).toString());

test('committed public/sitemap.xml exactly covers ROUTE_META ∪ case-study paths (no thoughts, no drift)', () => {
  const xml = readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8');
  const locList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => normalize(m[1].trim()));
  // A Set hides repeats, so a sitemap with a duplicated <loc> would pass the "exactly covers"
  // check; assert uniqueness against the raw list first.
  const dupes = [...new Set(locList.filter((u, i) => locList.indexOf(u) !== i))];
  assert.deepEqual(dupes, [], `Duplicate <loc> entries in public/sitemap.xml: ${dupes.join(', ')}`);
  const locs = new Set(locList);
  const expected = new Set([
    // A noindex route (for example /notes) renders but is not submitted (PR 318).
    ...Object.entries(ROUTE_META).filter(([, m]) => m.robots !== NOINDEX_ROBOTS).map(([p]) => toLoc(p)),
    ...caseStudyPaths().map(toLoc),
    ...worksMicrositePaths().map(toLoc),
  ]);
  const missing = [...expected].filter((u) => !locs.has(u));
  const extra = [...locs].filter((u) => !expected.has(u));
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    'committed public/sitemap.xml drifted from ROUTE_META ∪ caseStudyPaths (per-thought entries are build-generated, must NOT be committed here).',
  );
});

// R2 structural guard, now self-syncing: the build-time generator must cover EXACTLY the
// published THOUGHTS corpus. Because injectRouteMeta emits this into the served sitemap,
// a substrate-sync that adds/removes a thought stays in lockstep with zero hand-maintenance.
test('renderThoughtSitemapEntries covers exactly the published THOUGHTS corpus (self-syncing)', () => {
  const xml = renderThoughtSitemapEntries();
  const locs = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => normalize(m[1].trim())));
  // Thin essays render noindex and are left out of the sitemap (PR 318).
  const expected = indexableThoughtPaths().map(toLoc);
  assert.ok(expected.length > 0, 'expected at least one published thought');
  assert.ok(expected.length <= thoughtPaths().length);
  const missing = expected.filter((u) => !locs.has(u));
  const extra = [...locs].filter((u) => !expected.includes(u));
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    'generated thought sitemap entries drifted from thoughtPaths()',
  );
});

// Same self-syncing guard for the GUIDES corpus: the build-time generator must
// cover EXACTLY the published guide paths, so a new guide is sitemap-covered with
// zero hand-maintenance.
test('renderGuideSitemapEntries covers exactly the published GUIDES corpus (self-syncing)', () => {
  const xml = renderGuideSitemapEntries();
  const locs = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => normalize(m[1].trim())));
  const expected = guidePaths().map(toLoc);
  assert.ok(expected.length > 0, 'expected at least one published guide');
  const missing = expected.filter((u) => !locs.has(u));
  const extra = [...locs].filter((u) => !expected.includes(u));
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    'generated guide sitemap entries drifted from guidePaths()',
  );
});

test('guide sitemap freshness uses substantive change, never the reread date', () => {
  const guide: Guide = {
    title: 'Fixture', slug: 'fixture', date: '2026-09-01', reviewed: '2026-11-17',
    category: 'Testing', description: 'Fixture.', lead: 'Fixture.', body: 'Fixture.',
  };
  assert.match(renderGuideSitemapEntries([guide]), /<lastmod>2026-09-01<\/lastmod>/);
  assert.match(renderGuideSitemapEntries([{ ...guide, modified: '2026-10-15' }]), /<lastmod>2026-10-15<\/lastmod>/);
  assert.doesNotMatch(renderGuideSitemapEntries([guide]), /2026-11-17/);
});

test('renderNoteSitemapEntries covers exactly the absorbed NOTES corpus', () => {
  const xml = renderNoteSitemapEntries();
  const locs = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => normalize(m[1].trim())));
  const expected = notePaths().map(toLoc);
  assert.ok(expected.length >= 145, `expected 145 absorbed notes, got ${expected.length}`);
  const missing = expected.filter((u) => !locs.has(u));
  const extra = [...locs].filter((u) => !expected.includes(u));
  assert.deepEqual({ missing, extra }, { missing: [], extra: [] });
});
