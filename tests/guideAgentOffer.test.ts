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

test('a guide outside the agent-systems lens keeps the general next step', () => {
  const slug = Object.keys(GUIDE_JOURNEYS).find((s) => !guideMatchesLens({ slug: s }, 'agent-systems'))!;
  assert.ok(slug);
  const doc = shelf(slug);
  assert.equal(doc.querySelector(`a[href="${AI_RELIABILITY_BRIDGE.href}"]`), null);
  assert.ok(doc.body.textContent!.includes('NEXT STEP // APPLY THIS PATTERN'));
});

test('every agent-systems guide has a journey, so every one shows the matched offer', () => {
  const lens = GUIDE_LENSES.find((l) => l.id === 'agent-systems')!;
  for (const slug of lens.slugs) assert.ok(GUIDE_JOURNEYS[slug], `${slug} needs a GUIDE_JOURNEYS entry`);
});
