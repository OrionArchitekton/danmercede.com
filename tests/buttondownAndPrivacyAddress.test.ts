import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUTTONDOWN_FREE_TIER_MAX_SUBSCRIBERS,
  PUBLIC_MAILING_ADDRESS,
  resolveButtondownConfig,
} from '../analytics/newsletterConfig';
import { PRIVACY_SECTIONS } from '../constants';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('resolveButtondownConfig gates hosted Buttondown embed cleanly and avoids custom /api/subscribe endpoints', () => {
  assert.equal(resolveButtondownConfig(undefined), null);
  assert.equal(resolveButtondownConfig(''), null);
  assert.equal(resolveButtondownConfig('   '), null);
  for (const sentinel of [
    'false',
    'FALSE',
    'true',
    'null',
    'undefined',
    'off',
    'no',
    'none',
    'disabled',
    'placeholder',
    'changeme',
    'unset',
  ]) {
    assert.equal(resolveButtondownConfig(sentinel), null, `sentinel "${sentinel}" must resolve to null`);
  }
  assert.equal(resolveButtondownConfig('../evil'), null);
  assert.equal(resolveButtondownConfig('https://buttondown.com/evil'), null);

  const valid = resolveButtondownConfig(' failclosed_notes ');
  assert.deepEqual(valid, {
    username: 'failclosed_notes',
    actionUrl: 'https://buttondown.com/api/emails/embed-subscribe/failclosed_notes',
    hostedUrl: 'https://buttondown.com/failclosed_notes',
  });
  assert.equal(BUTTONDOWN_FREE_TIER_MAX_SUBSCRIBERS, 100);

  assert.equal(fs.existsSync(path.join(root, 'api', 'subscribe.ts')), false);
  assert.equal(fs.existsSync(path.join(root, 'api', 'subscribe.js')), false);
  const vercelRaw = fs.readFileSync(path.join(root, 'vercel.json'), 'utf8');
  assert.ok(!vercelRaw.includes('/api/subscribe'));
});

test('public mailing address uses confirmed Ohio commercial address with zero California postal addresses', () => {
  assert.equal(PUBLIC_MAILING_ADDRESS, '46 Shopping Plaza, Chagrin Falls, OH 44022');

  const privacyText = PRIVACY_SECTIONS.map((s) => `${s.heading}\n${s.body}`).join('\n\n');
  assert.ok(privacyText.includes('46 Shopping Plaza, Chagrin Falls, OH 44022'));
  assert.ok(/Buttondown/i.test(privacyText));
  assert.doesNotMatch(privacyText, /\bCA\s+9\d{4}\b|\bCalifornia\b|\bSan Diego\b|\bEscondido\b|\bPMB\b/i);

  const followSrc = fs.readFileSync(path.join(root, 'components', 'FollowFieldNotes.tsx'), 'utf8');
  assert.ok(followSrc.includes('PUBLIC_MAILING_ADDRESS'));
  assert.doesNotMatch(followSrc, /free tier up to 100/i);
  assert.doesNotMatch(followSrc, /\bCA\s+9\d{4}\b|\bCalifornia\b|\bSan Diego\b|\bEscondido\b|\bPMB\b/i);

  // Verify no California ZIP code or PMB postal address appears anywhere in constants, components, or index.html.
  for (const rel of ['constants.ts', 'index.html', 'components/FollowFieldNotes.tsx']) {
    const raw = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(raw, /\bCA\s+9\d{4}\b/, `${rel} must not contain a California ZIP postal address`);
    assert.doesNotMatch(raw, /\bPMB\s+#?\d+/i, `${rel} must not contain a PMB box`);
  }
});
