import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AI_RELIABILITY_BRIDGE,
  AI_RELIABILITY_FALLBACK_URL,
  AI_RELIABILITY_TARGET_URL,
  CONTACT_INTENTS,
  OIA_TRACK_B_LIVE,
  READINESS_SCAN,
  THOUGHTS,
  contactHref,
  resolveTrackBBridgeHref,
} from '../constants';
import { ROUTE_META, routeJsonLdText, thoughtMeta } from '../seoMeta';
import { parseRouteJsonLdGraph } from '../routeJsonLd';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('all THOUGHTS slugs follow the dated YYYY-MM-DD-slug shape expected by aeo_structured_data_check.py', () => {
  assert.ok(THOUGHTS.length > 0, 'THOUGHTS corpus must be non-empty');
  for (const thought of THOUGHTS) {
    assert.match(
      thought.slug,
      /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/,
      `undated or malformed thought slug would break Datadog AEO monitor: ${thought.slug}`,
    );
  }
  assert.ok(
    THOUGHTS.some((t) => t.slug === '2026-03-10-extraction-without-a-frozen-contract'),
    'watched Datadog essay slug 2026-03-10-extraction-without-a-frozen-contract must stay present',
  );
});

test('routeJsonLdText and index.html emit valid non-empty JSON-LD graphs across watched and core routes', () => {
  const routesToVerify: Array<{ route: string; meta: (typeof ROUTE_META)[string] }> = [
    { route: '/', meta: ROUTE_META['/'] },
    { route: '/proof', meta: ROUTE_META['/proof'] },
    { route: '/works', meta: ROUTE_META['/works'] },
    { route: '/connect', meta: ROUTE_META['/connect'] },
    { route: '/about', meta: ROUTE_META['/about'] },
    {
      route: '/thoughts/2026-03-10-extraction-without-a-frozen-contract',
      meta: thoughtMeta('2026-03-10-extraction-without-a-frozen-contract'),
    },
  ];

  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const indexLdMatches = [
    ...indexHtml.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi),
  ];
  assert.ok(indexLdMatches.length >= 1, 'index.html must include base application/ld+json');
  for (const m of indexLdMatches) {
    const parsed = JSON.parse(m[1]);
    assert.ok(parsed && typeof parsed === 'object', 'index.html JSON-LD must parse to object');
  }

  for (const { route, meta } of routesToVerify) {
    const ldJson = routeJsonLdText(route, meta);
    const graph = parseRouteJsonLdGraph(ldJson);
    assert.ok(
      Array.isArray(graph['@graph']) && graph['@graph'].length > 0,
      `${route}: empty JSON-LD @graph`,
    );
  }
});

test('founder-to-OIA Track B bridges safely gate behind OIA_TRACK_B_LIVE while preserving UTM attribution without touching /about', () => {
  assert.equal(OIA_TRACK_B_LIVE, false);
  assert.equal(AI_RELIABILITY_BRIDGE.href, AI_RELIABILITY_FALLBACK_URL);
  assert.equal(
    resolveTrackBBridgeHref(false),
    'https://www.orionintelligenceagency.com/readiness-scan?utm_source=danmercede&utm_medium=referral&utm_campaign=track_b_bridge',
  );
  assert.equal(
    resolveTrackBBridgeHref(true),
    AI_RELIABILITY_TARGET_URL,
  );
  assert.doesNotMatch(AI_RELIABILITY_BRIDGE.cta, /[\u2013\u2014\u2015]/);

  assert.equal(CONTACT_INTENTS.length, 4);
  assert.deepEqual(
    CONTACT_INTENTS.map((i) => i.id),
    ['employment', 'speaking', 'collaboration', 'implementation'],
  );

  const implIntent = CONTACT_INTENTS.find((i) => i.id === 'implementation');
  assert.ok(implIntent, 'implementation contact intent must exist');
  assert.equal(contactHref(implIntent), AI_RELIABILITY_BRIDGE.href);
  assert.doesNotMatch(implIntent.detail, /[\u2013\u2014\u2015]/);
  assert.match(READINESS_SCAN.href, /utm_source=danmercede\.com/);

  const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const runnableSlice = appSrc.slice(
    appSrc.indexOf('const RunnableProofCallout'),
    appSrc.indexOf('const EVIDENCE_TIER_ICON'),
  );
  assert.match(runnableSlice, /AI_RELIABILITY_BRIDGE\.href/);

  const aboutSlice = appSrc.slice(
    appSrc.indexOf('const AboutPage'),
    appSrc.indexOf('const EcosystemPage'),
  );
  assert.doesNotMatch(aboutSlice, /AI_RELIABILITY_BRIDGE|READINESS_SCAN/);

  // Operator redline: zero Shawn or Lucas pitches anywhere in bridge/intents/ConnectPage.
  const connectSlice = appSrc.slice(appSrc.indexOf('const ConnectPage'), appSrc.indexOf('const LegalPage'));
  assert.doesNotMatch(connectSlice + JSON.stringify(CONTACT_INTENTS), /\b(?:shawn|lucas|simplilearn)\b/i);

  // /readiness-scan Vercel redirects preserve explicit UTMs and supply fallback UTMs when missing.
  const vercelCfg = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const scanRedirects = vercelCfg.redirects.filter((r: { source: string }) => r.source.startsWith('/readiness-scan'));
  assert.equal(scanRedirects.length, 4);
  assert.ok(scanRedirects.some((r: { has?: unknown[] }) => Array.isArray(r.has)));
  assert.ok(scanRedirects.some((r: { missing?: unknown[]; destination: string }) => Array.isArray(r.missing) && r.destination.includes('utm_source=danmercede.com')));
});
