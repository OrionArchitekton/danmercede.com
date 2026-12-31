import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import SpeakingView from '../components/SpeakingView';
import { GUIDES } from '../constants.guides.generated';
import { routeJsonLdText, routeMetaFor } from '../seoMeta';
import {
  ACCEPTED_FUTURE_TALKS,
  CORPORATE_WORKSHOPS,
  DELIVERED_TALKS,
  ORGANIZER_PRESS_KIT,
  SPEAKING_IDENTITY,
} from '../speakingData';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LONG_DASH_RE = /[\u2013\u2014\u2015]/;

test('flagship grok-bot guide carries verified HytRSllxX1Y video, updated review stamps, OSS links, and zero PyPI failclosed attribution', () => {
  const grok = GUIDES.find((g) => g.slug === 'claude-code-controls-grok-bot');
  assert.ok(grok, 'claude-code-controls-grok-bot must be present in compiled guides');
  assert.equal(grok.youtube, 'HytRSllxX1Y');
  assert.equal(grok.reviewed, '2026-12-01');
  assert.equal(grok.modified, '2026-12-08');
  assert.match(grok.body, /https:\/\/github\.com\/OrionArchitekton\/failclosed/);
  assert.match(grok.body, /https:\/\/pypi\.org\/project\/schemafit\//);
  assert.match(grok.body, /https:\/\/pypi\.org\/project\/mcp-context-budget\//);
  assert.doesNotMatch(grok.body, /pypi\.org\/project\/failclosed/i);
  assert.doesNotMatch(grok.body, /orionintelligenceagency\.com\/ai-reliability/i);
  assert.ok(!LONG_DASH_RE.test(grok.body));
});

test('/speaking separates delivered NODES 2026 from accepted OpsWorld 2027, removes workshop pricing/booking buttons, links single CTA to /connect, and emits valid JSON-LD without FAQPage', () => {
  const meta = routeMetaFor('/speaking');
  assert.ok(meta && meta.title.includes('Speaking'));
  const jsonLd = routeJsonLdText('/speaking', meta);
  assert.doesNotMatch(jsonLd, /FAQPage/);
  assert.match(jsonLd, /"@type":\s*"ProfilePage"/);
  assert.match(jsonLd, /"@type":\s*"VideoObject"/);
  assert.match(jsonLd, /"@type":\s*"Event"/);
  assert.match(jsonLd, /UNQyEG5QIO0/);

  assert.equal(DELIVERED_TALKS[0].status, 'DELIVERED');
  assert.equal(DELIVERED_TALKS[0].event, 'NODES 2026 by Neo4j');
  assert.equal(ACCEPTED_FUTURE_TALKS[0].status, 'ACCEPTED_UPCOMING');
  assert.equal(ACCEPTED_FUTURE_TALKS[0].event, 'OpsWorld 2027');

  assert.match(SPEAKING_IDENTITY.microBio50w, /\$3M\+/);
  assert.equal(SPEAKING_IDENTITY.businessContact, 'Orion Intelligence Agency, LLC, contact@danmercede.com');
  assert.doesNotMatch(JSON.stringify(SPEAKING_IDENTITY), /\$6M|pypi\.org\/project\/failclosed|\b(?:shawn|lucas|simplilearn)\b/i);

  // W1 ruling: zero workshop dollar pricing, zero Book/Stripe booking buttons, single /connect inquiry CTA.
  const workshopsJson = JSON.stringify(CORPORATE_WORKSHOPS);
  assert.doesNotMatch(workshopsJson, /\$\d/, 'workshops data must not publish dollar prices');
  assert.doesNotMatch(workshopsJson, /\b(?:Book Workshop|stripe)\b/i);
  for (const ws of CORPORATE_WORKSHOPS) {
    const record = ws as unknown as Record<string, unknown>;
    assert.equal('priceUsd' in record, false, 'priceUsd property must be removed');
    assert.equal('creditPolicy' in record, false, 'creditPolicy property must be removed');
    assert.equal('ctaLabel' in record, false, 'ctaLabel property must be removed');
    assert.equal('ctaHref' in record, false, 'ctaHref property must be removed');
  }

  const speakingSrc = fs.readFileSync(path.join(root, 'components', 'SpeakingView.tsx'), 'utf8');
  assert.doesNotMatch(speakingSrc, /oia_workshop|priceUsd|creditPolicy|ctaLabel|ctaHref|Book Workshop|stripe/i);
  assert.match(speakingSrc, /<Link[\s\S]*?to="\/connect"[\s\S]*?min-h-\[44px\][\s\S]*?>[\s\S]*?Workshops and talks/);

  const html = renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: ['/speaking'] }, React.createElement(SpeakingView)),
  );
  // Prices stay off this page, with one block as the exception (2026-12-18):
  // fee bands may show dollar ranges inside #workshop-fee-bands once they are set.
  // Everywhere else on the page, and in CORPORATE_WORKSHOPS, prices stay out.
  const htmlWithoutPnl = html
    .replace(/<section[^>]*id="workshop-fee-bands"[\s\S]*?<\/section>/, '')
    .replace(/\$3M\+/g, '');
  assert.doesNotMatch(htmlWithoutPnl, /\$\d/, '/speaking must render zero dollar prices');
  assert.doesNotMatch(html, /\bBook Workshop\b|stripe|\/ai-reliability|\/readiness-scan/i);
  const ctaMatches = html.match(/<a[^>]*href="\/connect"[^>]*>Workshops and talks\b/g) ?? [];
  assert.equal(ctaMatches.length, 1, '/speaking must render exactly one "Workshops and talks" CTA linking to /connect');
  assert.match(ctaMatches[0], /min-h-\[44px\]/);

  assert.ok(fs.existsSync(path.join(root, 'public', 'assets', ORGANIZER_PRESS_KIT.pressKitZipFilename)));
  assert.ok(fs.existsSync(path.join(root, 'public', 'assets', 'Speaking_One_Sheet.pdf')));
  assert.ok(!LONG_DASH_RE.test(fs.readFileSync(path.join(root, 'speakingData.ts'), 'utf8')));
  assert.ok(!LONG_DASH_RE.test(speakingSrc));
});

// The line above the talks promises only what every talk has.
test('the line above the conference talks promises open-source artifacts and no backup recording', () => {
  const html = renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: ['/speaking'] }, React.createElement(SpeakingView)),
  );
  const talks = html.match(/<section aria-labelledby="signature-talks-heading"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(talks, /<\/h2><p[^>]*>Every talk comes with open-source artifacts you can run yourself\.<\/p>/);
  assert.doesNotMatch(talks, /backup recording/i);
});
