import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  assert.equal(grok.modified, '2026-12-01');
  assert.match(grok.body, /https:\/\/github\.com\/OrionArchitekton\/failclosed/);
  assert.match(grok.body, /https:\/\/pypi\.org\/project\/schemafit\//);
  assert.match(grok.body, /https:\/\/pypi\.org\/project\/mcp-context-budget\//);
  assert.doesNotMatch(grok.body, /pypi\.org\/project\/failclosed/i);
  assert.doesNotMatch(grok.body, /orionintelligenceagency\.com\/ai-reliability/i);
  assert.ok(!LONG_DASH_RE.test(grok.body));
});

test('/speaking separates delivered NODES 2026 from accepted OpsWorld 2027, gates Track B, and emits valid JSON-LD without FAQPage', () => {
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
  assert.match(SPEAKING_IDENTITY.businessAddress, /46 Shopping Plaza, Chagrin Falls, OH 44022/);
  assert.doesNotMatch(JSON.stringify(SPEAKING_IDENTITY), /\$6M|pypi\.org\/project\/failclosed|\b(?:shawn|lucas|simplilearn)\b/i);

  for (const ws of CORPORATE_WORKSHOPS) {
    assert.doesNotMatch(ws.ctaHref, /\/ai-reliability\b/, 'live Track B 404 target must be gated behind OIA_TRACK_B_LIVE');
    assert.match(ws.ctaHref, /\/readiness-scan\?/);
  }

  assert.ok(fs.existsSync(path.join(root, 'public', 'assets', ORGANIZER_PRESS_KIT.pressKitZipFilename)));
  assert.ok(fs.existsSync(path.join(root, 'public', 'assets', 'Speaking_One_Sheet.pdf')));
  assert.ok(!LONG_DASH_RE.test(fs.readFileSync(path.join(root, 'speakingData.ts'), 'utf8')));
  assert.ok(!LONG_DASH_RE.test(fs.readFileSync(path.join(root, 'components', 'SpeakingView.tsx'), 'utf8')));
});
