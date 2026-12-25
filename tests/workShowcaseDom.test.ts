import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// The works pages mounted in a DOM (jsdom). It shows what the build-time render
// cannot: the Copy button exists only once the browser reports a clipboard.

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.danmercede.com/works/' });
const g = globalThis as Record<string, unknown>;
g.window = dom.window;
g.document = dom.window.document;
// Node 21+ has a global navigator; Node 20 (CI) does not, and React DOM reads navigator.userAgent at import.
if (!('navigator' in globalThis)) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true });
}
Object.defineProperty(globalThis.navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true });
g.IS_REACT_ACT_ENVIRONMENT = true;

// React DOM decides at import time whether a DOM exists, so it loads after the globals.
const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { MemoryRouter, Route, Routes } = await import('react-router-dom');
const { WorkShowcasePage } = await import('../components/WorkShowcasePage');
const { WorkShowcaseProvider } = await import('../components/WorkShowcaseContext');
const { WORKS_SHOWCASE_BY_SLUG } = await import('../worksShowcaseSsr');
const { act } = React;

// Assertions compare booleans and strings, never DOM nodes: on failure node:assert would
// try to print a jsdom element, whose object graph is large enough to hang the run.
async function mount(slug: string) {
  const container = dom.window.document.createElement('div');
  dom.window.document.body.appendChild(container);
  const root = createRoot(container);
  const page = React.createElement(
    WorkShowcaseProvider,
    { initialShowcase: Object.hasOwn(WORKS_SHOWCASE_BY_SLUG, slug) ? WORKS_SHOWCASE_BY_SLUG[slug] : null },
    React.createElement(
      MemoryRouter,
      { initialEntries: [`/works/${slug}/`] },
      React.createElement('nav', null, 'site navigation'),
      React.createElement(
        Routes,
        null,
        React.createElement(Route, { path: '/works/:slug/*', element: React.createElement(WorkShowcasePage) }),
      ),
    ),
  );
  await act(async () => root.render(page));
  return { container, unmount: () => act(async () => root.unmount()) };
}

const classes = (el: Element) => (el.getAttribute('class') ?? '').split(/\s+/);

test('the Copy button never lies over the command text', async () => {
  let buttons = 0;
  for (const slug of Object.keys(WORKS_SHOWCASE_BY_SLUG)) {
    const p = await mount(slug);
    for (const button of p.container.querySelectorAll('button[aria-label^="Copy command"]')) {
      buttons += 1;
      const label = `${slug}: ${button.getAttribute('aria-label')}`;
      const card = button.closest('.meridian-plate');
      const command = card?.querySelector('pre');
      assert.ok(card && command, `${label}: the button stands in the card of its command`);
      for (let el: Element | null = button; el && el !== card; el = el.parentElement) {
        assert.equal(classes(el).some((c) => /(^|:)(absolute|fixed)$/.test(c)), false, `${label}: must take its own room, not float over the command`);
      }
      assert.ok(button.compareDocumentPosition(command) & 4, `${label}: comes before its command`);
      assert.ok(classes(button).includes('min-h-[44px]'), `${label}: is at least 44 px high`);
    }
    await p.unmount();
  }
  assert.ok(buttons > 50, `the check must see the command boxes, saw ${buttons}`);
});

test('"Read transcript" is at least 44 px high on every page with a clip', async () => {
  let transcripts = 0;
  for (const slug of Object.keys(WORKS_SHOWCASE_BY_SLUG)) {
    const p = await mount(slug);
    for (const summary of p.container.querySelectorAll('#recorded-demo summary')) {
      transcripts += 1;
      assert.ok(classes(summary).includes('min-h-[44px]'), `${slug}: "${summary.textContent}"`);
    }
    await p.unmount();
  }
  assert.ok(transcripts > 10, `the check must see the transcripts, saw ${transcripts}`);
});

test('a made-up address named like a built-in object property shows the 404 page and keeps the navigation', async () => {
  for (const slug of ['constructor', '__proto__', 'no-such-work']) {
    const p = await mount(slug);
    const text = p.container.textContent ?? '';
    assert.ok(text.includes('Work Showcase Not Found'), `/works/${slug}: shows the 404 page, got "${text.slice(0, 80)}"`);
    assert.ok(text.includes('site navigation'), `/works/${slug}: the rest of the page is still there`);
    assert.equal(p.container.querySelector('a')?.getAttribute('href'), '/works', `/works/${slug}: links back to Works`);
    await p.unmount();
  }
});
