import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDE_LENSES, guideMatchesLens } from '../constants';
import { GUIDES_META } from '../constants.meta.generated';
import { groupGuidesByLensTracks } from '../contentDiscovery';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('groupGuidesByLensTracks organizes guides into the exact 3 curated GUIDE_LENSES tracks plus unlensed remainder', () => {
  const curated = GUIDE_LENSES.filter((lens) => lens.id !== 'all');
  assert.equal(curated.length, 3);

  const grouped = groupGuidesByLensTracks(GUIDES_META);
  assert.deepEqual(
    grouped.tracks.map((t) => ({ id: t.id, label: t.label, description: t.description })),
    curated.map((l) => ({ id: l.id, label: l.label, description: l.description })),
  );

  for (const track of grouped.tracks) {
    const expected = GUIDES_META.filter((g) => guideMatchesLens(g, track.id)).map((g) => g.slug);
    assert.deepEqual(track.guides.map((g) => g.slug), expected);
    assert.ok(track.guides.length > 0, `track ${track.id} must not be empty`);
  }

  // Every published guide is covered by at least one track or the unlensed remainder.
  const covered = new Set([
    ...grouped.tracks.flatMap((t) => t.guides.map((g) => g.slug)),
    ...grouped.unlensed.map((g) => g.slug),
  ]);
  for (const guide of GUIDES_META) {
    assert.ok(covered.has(guide.slug), `${guide.slug} missing from /guides track grouping`);
  }
  for (const extra of grouped.unlensed) {
    assert.ok(
      !curated.some((lens) => guideMatchesLens(extra, lens.id)),
      `unlensed guide ${extra.slug} actually belongs to a curated lens`,
    );
  }
});

test('GuidesPage renders the 3 curated lens tracks by default and switches to filtered list on lens or search', () => {
  const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const start = appSrc.indexOf('const GuidesPage = ');
  const end = appSrc.indexOf('const GuideDetailPage = ');
  assert.ok(start > 0 && end > start, 'GuidesPage boundary must exist in App.tsx');
  const slice = appSrc.slice(start, end);

  assert.match(slice, /groupGuidesByLensTracks\(GUIDES\)/);
  assert.match(slice, /isTrackGroupedView\s*=\s*activeLens === 'all' && !normalizedQuery/);
  assert.match(slice, /data-guide-track=\{track\.id\}/);
  assert.match(slice, /<h3[^>]*>\{track\.label\}<\/h3>/);
  assert.match(slice, /unlensedGuides\.length > 0/);
  assert.match(slice, /visibleGuides\.map\(/);
});
