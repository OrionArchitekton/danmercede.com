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
    assert.match(container.textContent ?? '', /Search did not load/);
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
    assert.match(container.textContent ?? '', /Search did not load/);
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

// Review cycle 3 on #290 (HIGH): the retry only happened through the notice's
// Close button. Closing search any other way (Ctrl+K toggles it shut) kept the
// rejected lazy import, so every later open showed the notice again.
test('after a failed load, closing search without the Close button still retries on the next open', async () => {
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
    assert.match(container.textContent ?? '', /Search did not load/);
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

// Review cycle 3 on #290 (MEDIUM): the error notice neither took focus nor
// closed on Escape, so a keyboard user was left on a detached element.
test('the error notice takes focus, closes on Escape and returns focus to Search', async () => {
  const doc = dom.window.document;
  const container = doc.getElementById('root')!;
  const trigger = doc.createElement('button');
  trigger.setAttribute('data-search-trigger', '');
  trigger.textContent = 'Search';
  doc.body.prepend(trigger);
  const root = createRoot(container);
  let closed = 0;
  const origError = console.error;
  console.error = () => {};
  try {
    trigger.focus();
    await act(async () => {
      root.render(React.createElement(SearchPalette, {
        isOpen: true,
        onClose: () => { closed += 1; },
        load: () => Promise.reject(new Error('chunk')),
      }));
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    assert.match(container.textContent ?? '', /Search did not load/);
    const active = doc.activeElement as HTMLElement | null;
    assert.ok(active && container.contains(active), 'focus moves into the notice');
    assert.match(active!.textContent ?? '', /close/i, 'the notice focuses its Close button');
    await act(async () => {
      dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    assert.equal(closed, 1, 'Escape closes the notice and search');
    assert.equal(doc.activeElement, trigger, 'focus returns to the Search button');
  } finally {
    console.error = origError;
    await act(async () => root.unmount());
    trigger.remove();
  }
});

// Live check on the preview build (Chromium 148): after a failed palette
// import the browser never fetches the same chunk again, so reopening search
// alone cannot recover. The notice therefore offers a page reload, which loads
// the current chunks (a stale chunk after a deploy is the usual cause).
test('the error notice offers a page reload and says so', async () => {
  const doc = dom.window.document;
  const container = doc.getElementById('root')!;
  const root = createRoot(container);
  let reloads = 0;
  const origError = console.error;
  console.error = () => {};
  try {
    await act(async () => {
      root.render(React.createElement(SearchPalette, {
        isOpen: true,
        onClose: () => {},
        load: () => Promise.reject(new Error('chunk')),
        reload: () => { reloads += 1; },
      }));
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    assert.match(container.textContent ?? '', /Search did not load\. Reload the page to try again\./);
    const reload = [...doc.querySelectorAll('button')].find((b) => /reload page/i.test(b.textContent ?? ''));
    assert.ok(reload, 'the notice has a Reload page button');
    await act(async () => { reload!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); });
    assert.equal(reloads, 1);
  } finally {
    console.error = origError;
    await act(async () => root.unmount());
  }
});

// Review cycle 1 on #295 (MEDIUM): if search was closed while the shell was
// loading and the import rejected afterward, the boundary had already gone,
// so the rejected lazy import survived and the next open showed the error
// without trying again.
test('closing the loading shell before the import fails still retries on the next open', async () => {
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  let attempt = 0;
  let rejectFirst!: (e: Error) => void;
  const load = () => {
    attempt += 1;
    if (attempt === 1) return new Promise<never>((_, reject) => { rejectFirst = reject; });
    return Promise.resolve({ default: () => React.createElement('div', { role: 'dialog' }, 'palette ready') });
  };
  const origError = console.error;
  console.error = () => {};
  try {
    const view = (isOpen: boolean) => React.createElement(SearchPalette, { isOpen, onClose: () => {}, load });
    await act(async () => { root.render(view(true)); });
    assert.match(container.textContent ?? '', /Loading search/);
    await act(async () => { root.render(view(false)); });
    await act(async () => { rejectFirst(new Error('chunk')); await new Promise((r) => setTimeout(r, 10)); });
    await act(async () => { root.render(view(true)); });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    assert.match(container.textContent ?? '', /palette ready/);
    assert.equal(attempt, 2);
  } finally {
    console.error = origError;
    await act(async () => root.unmount());
  }
});

// Review cycle 1 on #295 (MEDIUM): Tab left the failed-search notice and
// reached the page behind it while the notice stayed open.
test('Tab and Shift+Tab stay inside the failed-search notice', async () => {
  const doc = dom.window.document;
  const container = doc.getElementById('root')!;
  const root = createRoot(container);
  const origError = console.error;
  console.error = () => {};
  const tab = (shiftKey = false) => dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }));
  try {
    await act(async () => {
      root.render(React.createElement(SearchPalette, { isOpen: true, onClose: () => {}, load: () => Promise.reject(new Error('chunk')), reload: () => {} }));
    });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    const notice = container.querySelector('[role="alertdialog"]')!;
    assert.equal(notice.getAttribute('aria-modal'), 'true');
    const [reloadBtn, closeBtn] = [...notice.querySelectorAll('button')];
    assert.equal(doc.activeElement, closeBtn, 'Close has focus first');
    tab();
    assert.equal(doc.activeElement, reloadBtn, 'Tab from the last button wraps to the first');
    tab(true);
    assert.equal(doc.activeElement, closeBtn, 'Shift+Tab from the first button wraps to the last');
  } finally {
    console.error = origError;
    await act(async () => root.unmount());
  }
});

// Review cycle 2 on #295 (MEDIUM): Ctrl+K closes search from the app, which
// unmounted the focused notice (or loading shell) without returning focus,
// so focus fell to the document body.
for (const [label, load] of [
  ['failure notice', () => Promise.reject(new Error('chunk'))],
  ['loading shell', () => new Promise<never>(() => {})],
] as const) {
  test(`closing search from the app returns focus to Search from the ${label}`, async () => {
    const doc = dom.window.document;
    const container = doc.getElementById('root')!;
    const trigger = doc.createElement('button');
    trigger.setAttribute('data-search-trigger', '');
    doc.body.prepend(trigger);
    const root = createRoot(container);
    const origError = console.error;
    console.error = () => {};
    try {
      const view = (isOpen: boolean) => React.createElement(SearchPalette, { isOpen, onClose: () => {}, load, reload: () => {} });
      await act(async () => { root.render(view(true)); });
      await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
      assert.ok(container.contains(doc.activeElement), `focus is inside the ${label}`);
      await act(async () => { root.render(view(false)); });
      assert.equal(doc.activeElement, trigger, 'focus returns to the Search button');
    } finally {
      console.error = origError;
      await act(async () => root.unmount());
      trigger.remove();
    }
  });
}
