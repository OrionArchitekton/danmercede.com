import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AI_RELIABILITY_AUDIT,
  AI_RELIABILITY_BRIDGE,
  OFFER_PATH,
  READINESS_SCAN,
  WORKS_HUB,
  offerPath,
} from '../constants';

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
