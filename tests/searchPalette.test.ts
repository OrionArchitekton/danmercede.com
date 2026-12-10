import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Review finding on #290: the lazy command palette had no error boundary, so a
// failed chunk load during Search unmounted the whole React root. The palette
// now loads inside SearchPalette, which contains the failure.
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'https://www.danmercede.com/connect',
});
const globals = globalThis as Record<string, unknown>;
globals.window = dom.window;
globals.document = dom.window.document;
globals.HTMLElement = dom.window.HTMLElement;
globals.IS_REACT_ACT_ENVIRONMENT = true;
if (!('navigator' in globalThis)) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true });
}

const React = await import('react');
const { act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { SearchPalette } = await import('../components/SearchPalette');

test('a palette chunk that fails to load leaves the page and nav standing, with a dismissible notice', async () => {
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let closed = 0;
  let loads = 0;
  const failingLoad = () => {
    loads += 1;
    return Promise.reject(new Error('Failed to fetch dynamically imported module'));
  };
  const origError = console.error;
  console.error = () => {};
  try {
    await act(async () => {
      root.render(
        React.createElement(React.Fragment, null,
          React.createElement('nav', { 'aria-label': 'Primary' }, React.createElement('a', { href: '/' }, 'Home')),
          React.createElement(SearchPalette, { isOpen: true, onClose: () => { closed += 1; }, load: failingLoad }),
          React.createElement('main', { id: 'main-content' }, 'Page body')),
      );
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    const doc = dom.window.document;
    assert.ok(doc.querySelector('nav[aria-label="Primary"] a'), 'the nav survives the failed load');
    assert.equal(doc.getElementById('main-content')?.textContent, 'Page body', 'the page survives the failed load');
    assert.match(container.textContent ?? '', /Search is unavailable, try again/);
    const close = [...doc.querySelectorAll('button')].find((b) => /close/i.test(b.textContent ?? '') || /close/i.test(b.getAttribute('aria-label') ?? ''));
    assert.ok(close, 'the notice has a close button');
    await act(async () => { close!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); });
    assert.equal(closed, 1, 'closing the notice closes search');
    assert.ok(loads >= 1);
  } finally {
    console.error = origError;
    await act(async () => root.unmount());
  }
});

test('after a failed load, opening search again retries the import', async () => {
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let attempt = 0;
  const flakyLoad = () => {
    attempt += 1;
    if (attempt === 1) return Promise.reject(new Error('chunk'));
    return Promise.resolve({ default: () => React.createElement('div', { role: 'dialog' }, 'palette ready') });
  };
  const origError = console.error;
  console.error = () => {};
  try {
    const view = (isOpen: boolean) => React.createElement(SearchPalette, { isOpen, onClose: () => {}, load: flakyLoad });
    await act(async () => { root.render(view(true)); });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    assert.match(container.textContent ?? '', /Search is unavailable/);
    const close = [...dom.window.document.querySelectorAll('button')].find((b) => /close/i.test((b.textContent ?? '') + (b.getAttribute('aria-label') ?? '')));
    await act(async () => { close!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); });
    await act(async () => { root.render(view(false)); });
    await act(async () => { root.render(view(true)); });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    assert.match(container.textContent ?? '', /palette ready/);
    assert.equal(attempt, 2);
  } finally {
    console.error = origError;
    await act(async () => root.unmount());
  }
});
