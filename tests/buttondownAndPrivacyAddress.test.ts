import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUTTONDOWN_FREE_TIER_MAX_SUBSCRIBERS,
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

// The site gives a name and an email address. It gives no postal address: the shared
// check for a state and a ZIP code is in tests/phase0bFactbaseAndFirewall.test.ts.
test('the imprint, the privacy page and the signup forms give an email contact and no postal address', () => {
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
  const app = read('App.tsx');
  const imprint = app.slice(app.indexOf('const ImprintPage'), app.indexOf('const NotFoundPage'));
  for (const kept of ['Operating Entity', 'Responsible Person', 'Dan Mercede', 'contact@danmercede.com', 'Jurisdiction']) {
    assert.ok(imprint.includes(kept), `the imprint keeps: ${kept}`);
  }

  const privacyText = PRIVACY_SECTIONS.map((s) => `${s.heading}\n${s.body}`).join('\n\n');
  assert.ok(/Buttondown/i.test(privacyText), 'the privacy page names Buttondown');
  assert.ok(privacyText.includes('write to contact@danmercede.com'), 'the privacy page keeps the email contact');
  assert.doesNotMatch(privacyText, /\bCalifornia\b|\bSan Diego\b|\bEscondido\b|\bPMB\b/i, 'no place in the privacy text');

  const surfaces: Array<[string, string]> = [
    ['imprint', imprint],
    // The change note may say that the address is gone. Nothing else may name one.
    ['privacy', privacyText.replace('What changed: section 6 no longer lists a postal address.', '')],
    ['email signup', read('components/EmailSignup.tsx')],
    ['follow field notes', read('components/FollowFieldNotes.tsx')],
    ['speaking', read('components/SpeakingView.tsx')],
    ['newsletter config', read('analytics/newsletterConfig.ts')],
  ];
  for (const [name, text] of surfaces) {
    assert.doesNotMatch(text, /mailing[ _]address|postal address/i, `${name}: no postal address line`);
  }
  assert.doesNotMatch(read('components/FollowFieldNotes.tsx'), /free tier up to 100/i, 'no plan details in the follow box');
  for (const rel of ['constants.ts', 'index.html', 'components/FollowFieldNotes.tsx']) {
    assert.doesNotMatch(read(rel), /\bPMB\s+#?\d+/i, `${rel} must not contain a PMB box`);
  }
});
