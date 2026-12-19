import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { RelatedContentShelf } from '../components/ArticleEngagement';
import { AI_RELIABILITY_BRIDGE, AGENT_GUIDE_NEXT_STEP, GUIDE_LENSES, NEWSLETTER, guideMatchesLens } from '../constants';
import { GUIDE_JOURNEYS } from '../contentDiscovery';

// Agent guides (the curated agent-systems lens) end with a next step matched to the
// reader: people running Claude Code agents who want them reliable for a team. It
// points at the existing OIA bridge link (AI reliability when Track B is live, the
// Readiness Scan otherwise), and keeps Contact Dan. Other guides are unchanged.
const shelf = (slug: string) => new JSDOM(renderToString(
  React.createElement(MemoryRouter, null, React.createElement(RelatedContentShelf, { kind: 'guide', currentSlug: slug })),
)).window.document;

test('an agent guide shelf leads with the OIA reliability offer and keeps Contact Dan', () => {
  const slug = 'claude-code-controls-grok-bot';
  assert.ok(guideMatchesLens({ slug }, 'agent-systems'));
  const doc = shelf(slug);
  const aside = doc.querySelector('aside[aria-label="Continue reading"]')!;
  assert.ok(aside.textContent!.includes(AGENT_GUIDE_NEXT_STEP.body));
  assert.ok(aside.textContent!.includes(AGENT_GUIDE_NEXT_STEP.eyebrow));
  const oia = aside.querySelector(`a[href="${AI_RELIABILITY_BRIDGE.href}"]`);
  assert.ok(oia, 'links the existing OIA bridge target');
  assert.equal(oia.getAttribute('data-cta-location'), 'guide_journey_oia');
  assert.ok(oia.hasAttribute('data-guide-next-step'));
  assert.equal(oia.getAttribute('target'), '_blank');
  assert.ok(aside.querySelector('a[href="/connect"][data-guide-next-step]'), 'Contact Dan stays');
  // The email form renders nothing until Buttondown is enabled, so the tracked
  // newsletter link stays on the shelf either way.
  assert.ok(aside.querySelector(`a[href="${NEWSLETTER.href}"][data-guide-next-step]`), 'newsletter link stays');
  assert.deepEqual([...aside.querySelectorAll('a[href]')], [...aside.querySelectorAll('a[data-guide-next-step][href]')]);
});

// Every other guide keeps the general next step (Contact Dan first) and gains one
// subtle text link to the same OIA bridge target (Dan n2038, 2026-12-19). It is
// tracked apart from the agent-guide offer so GA4 can tell the two apart.
test('a guide outside the agent-systems lens keeps the general next step plus one subtle OIA link', () => {
  const slugs = Object.keys(GUIDE_JOURNEYS).filter((s) => !guideMatchesLens({ slug: s }, 'agent-systems'));
  assert.ok(slugs.length > 0);
  for (const slug of slugs) {
    const doc = shelf(slug);
    const aside = doc.querySelector('aside[aria-label="Continue reading"]')!;
    assert.ok(aside.textContent!.includes('NEXT STEP // APPLY THIS PATTERN'), slug);
    assert.equal(aside.textContent!.includes(AGENT_GUIDE_NEXT_STEP.body), false, `${slug} must not show the agent offer`);
    const oia = [...aside.querySelectorAll(`a[href="${AI_RELIABILITY_BRIDGE.href}"]`)];
    assert.equal(oia.length, 1, `${slug} has exactly one OIA bridge link`);
    assert.equal(oia[0].getAttribute('data-cta-location'), 'guide_journey_oia_subtle');
    assert.ok(oia[0].hasAttribute('data-guide-next-step'));
    assert.equal(oia[0].getAttribute('target'), '_blank');
    assert.match(oia[0].getAttribute('rel') ?? '', /noopener/);
    assert.match(oia[0].className, /min-h-\[44px\]/, 'keeps a 44 px tap target');
    assert.ok(aside.querySelector('a[href="/connect"][data-cta-location="guide_journey"]'), 'Contact Dan stays');
    assert.doesNotMatch(aside.textContent!, /[\u2013\u2014\u2015]/);
  }
});

test('an agent guide shows its OIA offer once, with no subtle duplicate', () => {
  const lens = GUIDE_LENSES.find((l) => l.id === 'agent-systems')!;
  for (const slug of lens.slugs) {
    const aside = shelf(slug).querySelector('aside[aria-label="Continue reading"]')!;
    assert.equal(aside.querySelectorAll(`a[href="${AI_RELIABILITY_BRIDGE.href}"]`).length, 1, slug);
    assert.equal(aside.querySelector('[data-cta-location="guide_journey_oia_subtle"]'), null, slug);
  }
});

test('every agent-systems guide has a journey, so every one shows the matched offer', () => {
  const lens = GUIDE_LENSES.find((l) => l.id === 'agent-systems')!;
  for (const slug of lens.slugs) assert.ok(GUIDE_JOURNEYS[slug], `${slug} needs a GUIDE_JOURNEYS entry`);
});
