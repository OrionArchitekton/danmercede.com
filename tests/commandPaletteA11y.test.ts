import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// PA Phase 0C (F2 follow-up): the search dialog must keep focus inside while
// open, close on Escape from anywhere, and hand focus back to the Search
// button on close. The shell shows at once while the palette chunk loads.
const dom = new JSDOM('<!doctype html><html><body><button type="button" data-search-trigger>Search</button><a id="bg" href="mailto:x@example.com">mail</a><div id="root"></div></body></html>', {
  url: 'https://www.danmercede.com/connect',
});
const globals = globalThis as Record<string, unknown>;
globals.window = dom.window;
globals.document = dom.window.document;
for (const name of ['HTMLElement', 'HTMLInputElement', 'Element', 'Node', 'KeyboardEvent', 'MouseEvent']) {
  globals[name] = (dom.window as unknown as Record<string, unknown>)[name];
}
globals.IS_REACT_ACT_ENVIRONMENT = true;
if (!('navigator' in globalThis)) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true });
}
dom.window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof dom.window.matchMedia;

const React = await import('react');
const { act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { MemoryRouter } = await import('react-router-dom');
const { CommandPalette } = await import('../components/CommandPalette');
const { SearchPalette, createPaletteLoader } = await import('../components/SearchPalette');

const doc = dom.window.document;
const key = (target: EventTarget, k: string, shiftKey = false) =>
  target.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true }));
const tick = (ms = 30) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });

async function openPalette(onClose: () => void) {
  const root = createRoot(doc.getElementById('root')!);
  const view = (isOpen: boolean) => React.createElement(MemoryRouter, null, React.createElement(CommandPalette, { isOpen, onClose }));
  await act(async () => { root.render(view(true)); });
  await tick();
  return { root, rerender: (isOpen: boolean) => act(async () => { root.render(view(isOpen)); }) };
}

const focusables = () => {
  const dialog = doc.querySelector('[role="dialog"]')!;
  return [...dialog.querySelectorAll<HTMLElement>('input, button, a[href], [tabindex]:not([tabindex="-1"])')];
};

test('Tab and Shift+Tab wrap inside the open search dialog', async () => {
  const { root } = await openPalette(() => {});
  try {
    const items = focusables();
    assert.ok(items.length >= 3, 'the dialog has an input, a close button and results');
    const first = items[0];
    const last = items[items.length - 1];
    last.focus();
    key(last, 'Tab');
    assert.equal(doc.activeElement, first, 'Tab on the last element wraps to the first');
    key(first, 'Tab', true);
    assert.equal(doc.activeElement, last, 'Shift+Tab on the first element wraps to the last');
    (doc.getElementById('bg') as HTMLElement).focus();
    key(doc.getElementById('bg')!, 'Tab');
    assert.ok(doc.querySelector('[role="dialog"]')!.contains(doc.activeElement), 'Tab from outside pulls focus back in');
  } finally {
    await act(async () => root.unmount());
  }
});

test('Escape closes the dialog from a result item and from outside it', async () => {
  let closed = 0;
  const { root } = await openPalette(() => { closed += 1; });
  try {
    const result = focusables().at(-1)!;
    result.focus();
    key(result, 'Escape');
    assert.equal(closed, 1, 'Escape on a result item closes');
    (doc.getElementById('bg') as HTMLElement).focus();
    key(doc.getElementById('bg')!, 'Escape');
    assert.equal(closed, 2, 'Escape with focus outside the dialog still closes');
  } finally {
    await act(async () => root.unmount());
  }
});

test('closing the dialog returns focus to the Search button', async () => {
  const trigger = doc.querySelector<HTMLElement>('[data-search-trigger]')!;
  trigger.focus();
  const { root, rerender } = await openPalette(() => {});
  try {
    assert.notEqual(doc.activeElement, trigger, 'focus moves into the dialog');
    await rerender(false);
    await tick();
    assert.equal(doc.activeElement, trigger);
  } finally {
    await act(async () => root.unmount());
  }
});

test('the search shell shows at once while the palette chunk is still loading', async () => {
  const root = createRoot(doc.getElementById('root')!);
  const never = () => new Promise<never>(() => {});
  try {
    await act(async () => {
      root.render(React.createElement(SearchPalette, { isOpen: true, onClose: () => {}, load: never }));
    });
    const shell = doc.querySelector('[role="dialog"][aria-modal="true"]');
    assert.ok(shell, 'a modal shell renders before the chunk resolves');
    assert.equal(shell!.getAttribute('aria-busy'), 'true');
  } finally {
    await act(async () => root.unmount());
  }
});

test('preloading the palette loads the chunk once and a failure allows a retry', async () => {
  let calls = 0;
  let fail = true;
  const loader = createPaletteLoader(() => {
    calls += 1;
    return fail ? Promise.reject(new Error('chunk')) : Promise.resolve({ default: () => null });
  });
  loader.preload();
  await assert.rejects(loader.load());
  assert.equal(calls, 1, 'preload and the first load share one import');
  fail = false;
  await loader.load();
  await loader.load();
  loader.preload();
  assert.equal(calls, 2, 'a failed import is retried once, then cached');
});

test('the Search buttons preload the palette on hover and focus', async () => {
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const triggers = [...app.matchAll(/<button[^>]*data-search-trigger[^>]*>/g)].map((m) => m[0]);
  assert.ok(triggers.length >= 1, 'the Search buttons carry data-search-trigger');
  for (const t of triggers) {
    assert.match(t, /onPointerEnter=\{preloadSearchPalette\}/);
    assert.match(t, /onFocus=\{preloadSearchPalette\}/);
  }
});

test('the loading shell takes focus, keeps Tab inside, and hands focus back when dismissed', async () => {
  const trigger = doc.querySelector<HTMLElement>('[data-search-trigger]')!;
  trigger.focus();
  const root = createRoot(doc.getElementById('root')!);
  let closed = 0;
  const never = () => new Promise<never>(() => {});
  const view = (isOpen: boolean) => React.createElement(SearchPalette, { isOpen, onClose: () => { closed += 1; }, load: never });
  try {
    await act(async () => { root.render(view(true)); });
    await tick();
    const shell = doc.querySelector('[role="dialog"][aria-busy="true"]')!;
    const close = shell.querySelector<HTMLElement>('button');
    assert.ok(close, 'the shell has a close button');
    assert.equal(doc.activeElement, close, 'focus moves into the shell');
    key(close!, 'Tab');
    assert.ok(shell.contains(doc.activeElement), 'Tab stays inside the shell');
    (doc.getElementById('bg') as HTMLElement).focus();
    key(doc.getElementById('bg')!, 'Tab');
    assert.ok(shell.contains(doc.activeElement), 'Tab from the page is pulled back into the shell');
    key(doc.activeElement!, 'Escape');
    assert.equal(closed, 1, 'Escape closes the shell');
    await act(async () => { root.render(view(false)); });
    await tick();
    assert.equal(doc.activeElement, trigger, 'focus returns to the Search button');
  } finally {
    await act(async () => root.unmount());
  }
});

// Choosing Contact in the search is not a link click, so the privacy page names it on its
// own. Typed search text never reaches the event.
test('choosing Contact in the site search is the one search choice that is measured, and the privacy page names it', async () => {
  const { PRIVACY_SECTIONS, WORKS } = await import('../constants');
  const { DIAGRAMS_META, GUIDES_META, THOUGHTS_META } = await import('../constants.meta.generated');
  const { ctaClickParams } = await import('../analytics/ctaClick');
  const calls: unknown[][] = [];
  const target = dom.window as unknown as { gtag?: (...args: unknown[]) => void };
  target.gtag = (...args: unknown[]) => { calls.push(args); };
  const typed = 'contact';
  const choose = async (title: string, how: 'click' | 'enter') => {
    const { root } = await openPalette(() => {});
    try {
      const input = doc.querySelector('[role="dialog"] input') as HTMLInputElement;
      await act(async () => {
        Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value')!.set!.call(input, title.toLowerCase());
        input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      });
      if (how === 'enter') await act(async () => { key(input, 'Enter'); });
      else {
        const item = [...doc.querySelectorAll<HTMLElement>('[role="dialog"] button')].find((b) => (b.textContent ?? '').includes(`${title}`) && (b.textContent ?? '').includes('Page'));
        assert.ok(item, `the search lists ${title}`);
        await act(async () => { item!.click(); });
      }
    } finally {
      await act(async () => root.unmount());
    }
  };
  try {
    await choose('Contact', 'click');
    await choose('Contact', 'enter');
    assert.equal(calls.length, 2, 'a click and the Enter key each send one event');
    for (const [kind, name, params] of calls as [string, string, Record<string, unknown>][]) {
      assert.deepEqual([kind, name], ['event', 'cta_click']);
      assert.equal(params.cta_location, 'command_palette');
      assert.equal(params.cta_label, 'Contact', 'the label of the item, not the typed text');
      assert.equal(Object.values(params).includes(typed), false);
    }
    await choose('About', 'click');
    assert.equal(calls.length, 2, 'another page sends nothing');
  } finally {
    delete target.gtag;
  }

  // Every item the search can list, through the helper that decides.
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../components/CommandPalette.tsx', import.meta.url), 'utf8');
  const pages = [...source.matchAll(/id: 'page-[^']+'.*?href: '([^']+)'/g)].map((m) => m[1]);
  assert.ok(pages.length >= 9, 'the fixed pages were found');
  const hrefs = [
    ...pages, ...WORKS.map((w) => w.link || w.repo), ...GUIDES_META.map((g) => `/guides/${g.slug}`),
    ...THOUGHTS_META.map((t) => `/thoughts/${t.slug}`), ...DIAGRAMS_META.map((d) => `/diagrams/${d.slug}`),
  ];
  const measured = hrefs.filter((href) => ctaClickParams({ href, label: 'x', location: 'command_palette', pageHref: 'https://www.danmercede.com/' }));
  assert.deepEqual(measured, ['/connect']);

  const analytics = PRIVACY_SECTIONS.find((s) => /Analytics and Cookies/.test(s.heading))!.body;
  assert.ok(analytics.includes(', choosing Contact in the site search,'), 'the list of interactions names it');
});
