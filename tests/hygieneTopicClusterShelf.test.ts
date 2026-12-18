import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { GUIDE_LENSES } from '../constants';
import { DIAGRAMS_META, THOUGHTS_META } from '../constants.meta.generated';
import { selectTopicClusterGuides } from '../contentDiscovery';
import { RelatedContentShelf } from '../components/ArticleEngagement';

const curatedSlugs = new Set(
  GUIDE_LENSES.filter((l) => l.id !== 'all').flatMap((l) => [...l.slugs]),
);

test('selectTopicClusterGuides clusters same lens first, then other curated lenses, without recency bias', () => {
  // Audit row 19 example: Enforcement essay must cluster under Proof & review first.
  const enforcement = selectTopicClusterGuides('essay', '2026-07-06-do-my-agents-learn');
  assert.equal(enforcement.length, 3);
  assert.equal(enforcement[0].lensId, 'proof-review');
  assert.equal(enforcement[1].lensId, 'proof-review');
  assert.notEqual(enforcement[2].lensId, 'proof-review');
  assert.equal(new Set(enforcement.map((x) => x.guide.slug)).size, 3);
  for (const item of enforcement) {
    assert.ok(curatedSlugs.has(item.guide.slug), `${item.guide.slug} must come from GUIDE_LENSES`);
    assert.notEqual(item.guide.slug, 'tesla-grok-starts-claude-code-on-home-pc');
  }

  // Architecture essay clusters under Agent systems first.
  const architecture = selectTopicClusterGuides('essay', '2026-09-30-the-knowledge-graph-my-agents-stopped-asking');
  assert.equal(architecture.length, 3);
  assert.equal(architecture[0].lensId, 'agent-systems');
  assert.equal(architecture[1].lensId, 'agent-systems');
  assert.notEqual(architecture[2].lensId, 'agent-systems');

  // Doctrine essay clusters under Governed delivery first.
  const doctrineEssay = THOUGHTS_META.find((t) => t.category === 'Doctrine');
  assert.ok(doctrineEssay, 'expected at least one Doctrine essay');
  const doctrine = selectTopicClusterGuides('essay', doctrineEssay.slug);
  assert.equal(doctrine.length, 3);
  assert.equal(doctrine[0].lensId, 'governed-delivery');
  assert.equal(doctrine[1].lensId, 'governed-delivery');
  assert.notEqual(doctrine[2].lensId, 'governed-delivery');

  // Guide fallback never recommends itself and stays same-lens first.
  const guideCluster = selectTopicClusterGuides('guide', 'regression-test-ai-agent-prompt-model-change');
  assert.equal(guideCluster.length, 3);
  assert.ok(!guideCluster.some((x) => x.guide.slug === 'regression-test-ai-agent-prompt-model-change'));
  assert.equal(guideCluster[0].lensId, 'agent-systems');
  assert.equal(guideCluster[1].lensId, 'agent-systems');
  assert.notEqual(guideCluster[2].lensId, 'agent-systems');
});

test('RelatedContentShelf renders topic-clustered guides across all essays and diagrams', () => {
  const seenSets = new Set<string>();
  const targets: Array<{ kind: 'essay' | 'diagram'; slug: string }> = [
    ...THOUGHTS_META.map((t) => ({ kind: 'essay' as const, slug: t.slug })),
    ...DIAGRAMS_META.map((d) => ({ kind: 'diagram' as const, slug: d.slug })),
  ];
  assert.ok(targets.length >= 70, 'expected full essay + diagram corpus');

  for (const { kind, slug } of targets) {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: [kind === 'essay' ? `/thoughts/${slug}` : `/diagrams/${slug}`] },
        React.createElement(RelatedContentShelf, { kind, currentSlug: slug }),
      ),
    );
    assert.match(html, /Continue exploring/);
    assert.doesNotMatch(html, /tesla-grok-starts-claude-code-on-home-pc/);
    const guideHrefs = [...html.matchAll(/href="\/guides\/([^"]+)"/g)].map((m) => m[1]);
    assert.equal(guideHrefs.length, 3, `${kind}:${slug} should render 3 topic-clustered guide cards`);
    assert.equal(new Set(guideHrefs).size, 3, `${kind}:${slug} guide links must be distinct`);
    for (const gSlug of guideHrefs) {
      assert.ok(curatedSlugs.has(gSlug), `${kind}:${slug} linked non-lens guide ${gSlug}`);
    }
    seenSets.add(guideHrefs.join(','));
  }

  assert.ok(seenSets.size >= 3, `expected at least 3 distinct topic clusters, got ${seenSets.size}`);
});
