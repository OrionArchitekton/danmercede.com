import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { visitorOptedOut } from '../analytics/privacySignals';
import { ensureCfBeacon } from '../analytics/cfBeacon';
import { trackEvent } from '../analytics/gaConfig';

/**
 * 2026-12-22: when the browser sends Global Privacy Control or Do Not Track, no
 * analytics load and none are sent: no Google Analytics, no Cloudflare beacon, no page
 * views and no clicks.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Global Privacy Control and Do Not Track are read as an opt-out', () => {
  for (const navigator of [
    { globalPrivacyControl: true },
    { doNotTrack: '1' },
    { doNotTrack: 'yes' },
    { globalPrivacyControl: true, doNotTrack: '0' },
    { globalPrivacyControl: false, doNotTrack: '1' },
  ]) {
    assert.equal(visitorOptedOut({ navigator }), true, JSON.stringify(navigator));
  }
  assert.equal(visitorOptedOut({ navigator: {}, doNotTrack: '1' }), true, 'older Safari sets it on the window');
});

// Browsers and extensions write "on" in different ways.
test('1, "1" and true are "on" for both signals', () => {
  for (const on of [1, '1', true]) {
    assert.equal(visitorOptedOut({ navigator: { globalPrivacyControl: on } }), true, `GPC ${JSON.stringify(on)}`);
    assert.equal(visitorOptedOut({ navigator: { doNotTrack: on } }), true, `DNT ${JSON.stringify(on)}`);
    assert.equal(visitorOptedOut({ navigator: {}, doNotTrack: on }), true, `DNT on the window ${JSON.stringify(on)}`);
  }
  for (const off of [0, '0', false, '']) {
    assert.equal(visitorOptedOut({ navigator: { globalPrivacyControl: off, doNotTrack: off } }), false, JSON.stringify(off));
  }
});

test('no signal, or a signal that is off, is not an opt-out', () => {
  for (const navigator of [
    {},
    { globalPrivacyControl: false },
    { globalPrivacyControl: undefined, doNotTrack: null },
    { doNotTrack: '0' },
    { doNotTrack: 'no' },
    { doNotTrack: 'unspecified' },
  ]) {
    assert.equal(visitorOptedOut({ navigator }), false, JSON.stringify(navigator));
  }
});

test('a signal that cannot be read counts as an opt-out', () => {
  const navigator = Object.defineProperty({}, 'globalPrivacyControl', { get() { throw new Error('blocked'); } });
  assert.equal(visitorOptedOut({ navigator }), true);
  assert.equal(visitorOptedOut(null), true);
});

function beaconWindow(navigator: Record<string, unknown>) {
  const appended: unknown[] = [];
  return {
    appended,
    win: {
      navigator,
      location: { hostname: 'www.danmercede.com', search: '', href: 'https://www.danmercede.com/' },
      document: {
        referrer: '',
        head: { appendChild: (node: unknown) => { appended.push(node); return node; } },
        createElement: () => ({ defer: false, src: '', setAttribute() {} }),
        querySelector: () => null,
      },
    },
  };
}

test('the Cloudflare beacon does not load with either signal', () => {
  const token = '0'.repeat(32); // well-formed, belongs to no site
  for (const navigator of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) {
    const { appended, win } = beaconWindow(navigator);
    assert.equal(ensureCfBeacon(win, token), false, JSON.stringify(navigator));
    assert.equal(appended.length, 0);
  }
  const control = beaconWindow({ globalPrivacyControl: false, doNotTrack: '0' });
  assert.equal(ensureCfBeacon(control.win, token), true, 'positive control: it loads without a signal');
  assert.equal(control.appended.length, 1);
});

test('no event is sent with either signal, even where gtag exists', () => {
  const send = (navigator: Record<string, unknown>) => {
    const calls: unknown[][] = [];
    trackEvent({ gtag: (...a: unknown[]) => { calls.push(a); }, navigator }, 'cta_click', { cta_kind: 'connect' });
    return calls.length;
  };
  assert.equal(send({ globalPrivacyControl: true }), 0);
  assert.equal(send({ doNotTrack: '1' }), 0);
  assert.equal(send({}), 1, 'positive control');
});

// The component is the only place that loads Google's script and sends page views.
// This pins the wiring; the behavior was also checked in a real browser.
test('every analytics effect in the component checks the signal first', () => {
  const src = fs.readFileSync(path.join(root, 'components/Analytics.tsx'), 'utf8');
  const effects = src.match(/useEffect\(\(\) => \{[\s\S]*?\n  \}, \[[^\]]*\]\);/g) ?? [];
  assert.equal(effects.length, 4, 'three Google effects and the beacon');
  for (const effect of effects.filter((e) => !e.includes('ensureCfBeacon'))) {
    assert.match(effect, /^useEffect\(\(\) => \{\n    if \(!gaConfig \|\| (?:!pathname\.startsWith\('\/guides\/'\) \|\| )?visitorOptedOut\(window\)\) return;/, effect.slice(0, 120));
  }
  // The page view is sent one frame later, so the signal is read again right there.
  assert.match(src, /requestAnimationFrame\(\(\) => \{\n\s+if \(visitorOptedOut\(window\)\) return;\n\s+window\.gtag\?\.\('event', 'page_view'/);
  // Nothing else in the site may load the script or call gtag past trackEvent.
  assert.equal((src.match(/googletagmanager\.com/g) ?? []).length, 1);
});
