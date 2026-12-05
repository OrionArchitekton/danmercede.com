import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// Adversarial review 2026-12-05 (MEDIUM), reproduced live: on a client-side
// visit, a guide or essay page loads its full body through a dynamic import.
// With that chunk aborted, the page kept only the lead (190 of 1529 words on a
// guide), threw an uncaught "Failed to fetch dynamically imported module", and
// gave no sign that anything was missing. The page must stay rendered, say
// the full text did not load, and offer a reload.
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'https://www.danmercede.com/guides/x' });
const globals = globalThis as Record<string, unknown>;
globals.window = dom.window;
globals.document = dom.window.document;
globals.HTMLElement = dom.window.HTMLElement;
globals.IS_REACT_ACT_ENVIRONMENT = true;
// Node 20 (CI) has no navigator global; react-dom/client reads it on import.
if (!('navigator' in globalThis)) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true });
}

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { CorpusProvider, useCorpus } = await import('../corpusContext');
const { useCorpusBody, BodyLoadNotice } = await import('../components/CorpusBodyStatus');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function GuideHarness({ onReload }: { onReload: () => void }) {
  const { guides, ensureGuides } = useCorpus();
  const failed = useCorpusBody(!guides, ensureGuides);
  return React.createElement('article', null,
    React.createElement('h1', null, 'Guide title'),
    React.createElement('p', null, 'Lead'),
    failed ? React.createElement(BodyLoadNotice, { kind: 'guide', onReload }) : null,
    guides ? React.createElement('p', null, 'Full body') : null);
}

test('a failed body chunk keeps the page, shows a notice and offers a reload', async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => { unhandled.push(reason); };
  process.on('unhandledRejection', onUnhandled);
  const container = dom.window.document.getElementById('root')!;
  const r = createRoot(container);
  let reloads = 0;
  try {
    const loaders = { guides: () => Promise.reject(new Error('Failed to fetch dynamically imported module')) };
    await React.act(async () => {
      r.render(React.createElement(CorpusProvider, { loaders, children: React.createElement(GuideHarness, { onReload: () => { reloads += 1; } }) }));
    });
    await React.act(async () => { await new Promise((res) => setTimeout(res, 30)); });
    assert.equal(container.querySelector('h1')?.textContent, 'Guide title', 'the page stays rendered');
    const notice = container.querySelector('[data-body-load-failed]');
    assert.ok(notice, 'a notice says the full text did not load');
    assert.match(notice!.textContent ?? '', /The full guide did not load/);
    const reload = [...notice!.querySelectorAll('button')].find((b) => /reload/i.test(b.textContent ?? ''));
    assert.ok(reload, 'the notice offers a reload');
    await React.act(async () => { reload!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); });
    assert.equal(reloads, 1, 'the button reloads the page');
    await new Promise((res) => setTimeout(res, 10));
    assert.deepEqual(unhandled, [], 'the failed import is handled');
  } finally {
    process.off('unhandledRejection', onUnhandled);
    await React.act(async () => r.unmount());
  }
});

test('a body chunk that loads shows the body and no notice', async () => {
  const container = dom.window.document.getElementById('root')!;
  const r = createRoot(container);
  try {
    const loaders = { guides: () => Promise.resolve([]) };
    await React.act(async () => {
      r.render(React.createElement(CorpusProvider, { loaders, children: React.createElement(GuideHarness, { onReload: () => {} }) }));
    });
    await React.act(async () => { await new Promise((res) => setTimeout(res, 30)); });
    assert.equal(container.querySelector('[data-body-load-failed]'), null);
    assert.match(container.textContent ?? '', /Full body/);
  } finally {
    await React.act(async () => r.unmount());
  }
});

test('guide and essay pages load their body through the handled hook and show the notice', () => {
  const app = readFileSync(path.join(root, 'App.tsx'), 'utf8');
  assert.doesNotMatch(app, /void ensure(Guides|Thoughts)\(\)/, 'no fire-and-forget body import is left');
  assert.match(app, /useCorpusBody\(!guide && !!guideMetaEntry, ensureGuides\)/);
  assert.match(app, /useCorpusBody\(!thought && !!thoughtMetaEntry, ensureThoughts\)/);
  assert.match(app, /<BodyLoadNotice kind="guide" \/>/);
  assert.match(app, /<BodyLoadNotice kind="essay" \/>/);
});

// Review cycle 1 on #295 (MEDIUM): a note detail page had the same unhandled
// body load as guides and essays.
test('note pages load their body through the handled hook and show the notice', () => {
  const notes = readFileSync(path.join(root, 'components', 'NotesViews.tsx'), 'utf8');
  assert.doesNotMatch(notes, /void ensureNotes\(\)/, 'no fire-and-forget note body import is left');
  assert.match(notes, /useCorpusBody\(!note && !!seoFallback, ensureNotes\)/);
  assert.match(notes, /<BodyLoadNotice kind="note" \/>/);
});
