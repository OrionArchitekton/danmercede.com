import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// Live proof of #290 (2026-12-05 UTC): a Search click that lands before the
// client hydrates has no React handler yet and is lost. On a cold guide page a
// click at first paint was dropped 7 times in 10. The entry captures such a
// click before it starts loading route data, and the app opens search for it
// once it mounts.
const { captureEarlySearchClicks, takeEarlySearchClick } = await import('../earlySearch');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const setup = () => {
  const dom = new JSDOM('<!doctype html><html><body><header><button type="button" data-search-trigger><span>Search</span></button></header><a id="other" href="/about">About</a></body></html>');
  const doc = dom.window.document;
  const click = (el: Element) => el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
  return { doc, click };
};

test('a Search click before the app mounts is remembered once, then the capture stops', () => {
  const { doc, click } = setup();
  captureEarlySearchClicks(doc);
  click(doc.querySelector('[data-search-trigger] span')!);
  assert.equal(takeEarlySearchClick(doc), true, 'the early click is handed to the app');
  assert.equal(takeEarlySearchClick(doc), false, 'it is handed over only once');
  click(doc.querySelector('[data-search-trigger]')!);
  assert.equal(takeEarlySearchClick(doc), false, 'after the app takes over, clicks are its own');
});

test('other clicks before the app mounts do not open search', () => {
  const { doc, click } = setup();
  captureEarlySearchClicks(doc);
  click(doc.getElementById('other')!);
  assert.equal(takeEarlySearchClick(doc), false);
});

test('the client entry captures before loading route data, and the app opens search for an early click', () => {
  const entry = readFileSync(path.join(root, 'index.tsx'), 'utf8');
  const capture = entry.indexOf('captureEarlySearchClicks(document)');
  assert.ok(capture >= 0, 'index.tsx installs the early Search capture');
  assert.ok(capture < entry.indexOf('async function mount'), 'the capture is installed before mount awaits route data');
  const app = readFileSync(path.join(root, 'App.tsx'), 'utf8');
  assert.match(app, /if \(takeEarlySearchClick\(document\)\) setIsSearchOpen\(true\)/, 'App opens search for a click it missed');
});
