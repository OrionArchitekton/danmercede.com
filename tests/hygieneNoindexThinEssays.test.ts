import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THOUGHTS } from '../constants.generated';
import { THOUGHTS_META } from '../constants.meta.generated';
import {
  DEFAULT_ROBOTS,
  NOINDEX_ROBOTS,
  THIN_ESSAY_WORD_THRESHOLD,
  renderSeoBlock,
  routeMetaFor,
  thoughtMeta,
} from '../seoMeta';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

test('thin essay threshold noindexes essays under 250 words and indexes 250+ words', () => {
  assert.equal(THIN_ESSAY_WORD_THRESHOLD, 250);
  assert.equal(NOINDEX_ROBOTS, 'noindex, follow');
  assert.equal(DEFAULT_ROBOTS, 'index, follow, max-image-preview:large');

  const synthetic = [
    {
      slug: '2026-01-01-short-essay',
      title: 'Short Essay',
      preview: 'A short preview.',
      date: '2026-01-01',
      wordCount: 249,
    },
    {
      slug: '2026-01-02-threshold-essay',
      title: 'Threshold Essay',
      preview: 'A threshold preview.',
      date: '2026-01-02',
      wordCount: 250,
    },
  ];

  const shortMeta = thoughtMeta('2026-01-01-short-essay', synthetic);
  assert.equal(shortMeta.robots, NOINDEX_ROBOTS);
  const shortHead = renderSeoBlock('/thoughts/2026-01-01-short-essay', shortMeta);
  assert.match(shortHead, /<meta name="robots" content="noindex, follow" \/>/);
  assert.match(shortHead, /<link rel="canonical" href="https:\/\/www\.danmercede\.com\/thoughts\/2026-01-01-short-essay" \/>/);

  const longMeta = thoughtMeta('2026-01-02-threshold-essay', synthetic);
  assert.equal(longMeta.robots, undefined);
  const longHead = renderSeoBlock('/thoughts/2026-01-02-threshold-essay', longMeta);
  assert.match(longHead, /<meta name="robots" content="index, follow, max-image-preview:large" \/>/);
});

test('every essay in THOUGHTS retains content and sets robots meta from its body word count', () => {
  assert.equal(THOUGHTS.length, 54, 'must not delete essays');
  assert.equal(THOUGHTS_META.length, THOUGHTS.length);

  let noindexed = 0;
  let indexed = 0;
  for (const essay of THOUGHTS) {
    const metaEntry = THOUGHTS_META.find((t) => t.slug === essay.slug);
    assert.ok(metaEntry, `missing THOUGHTS_META entry for ${essay.slug}`);
    const words = countWords(essay.body);
    assert.equal(metaEntry.wordCount, words, `wordCount mismatch for ${essay.slug}`);

    const routePath = `/thoughts/${essay.slug}`;
    const routeMeta = routeMetaFor(routePath);
    assert.ok(routeMeta, `missing routeMetaFor(${routePath})`);
    const head = renderSeoBlock(routePath, routeMeta);
    if (words < THIN_ESSAY_WORD_THRESHOLD) {
      noindexed += 1;
      assert.equal(routeMeta.robots, NOINDEX_ROBOTS, `${essay.slug} (${words} words) must be noindex`);
      assert.match(head, /<meta name="robots" content="noindex, follow" \/>/);
    } else {
      indexed += 1;
      assert.equal(routeMeta.robots, undefined, `${essay.slug} (${words} words) must remain indexable`);
      assert.match(head, /<meta name="robots" content="index, follow, max-image-preview:large" \/>/);
    }
  }

  assert.ok(noindexed > 0, 'expected thin essays to be noindexed');
  assert.ok(indexed > 0, 'expected substantive essays to stay indexable');

  const auditExample = thoughtMeta('2026-02-17-why-enterprise-ai-fails-at-runtime-not-capability');
  assert.equal(auditExample.robots, NOINDEX_ROBOTS);
});

test('runtime usePageMeta forwards RouteMeta.robots to the robots meta tag', () => {
  const app = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const hookStart = app.indexOf('const usePageMeta = ');
  const hook = app.slice(hookStart, app.indexOf('\n};', hookStart));
  assert.match(hook, /override\?\.robots/);
  assert.match(hook, /base\.robots/);
});
