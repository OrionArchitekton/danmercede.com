import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { normalizePath, shouldHydrate } from '../hydration';
import { claimPreloadReload, loadInitialRouteData, planMount } from '../clientPreload';
import { preloadCorpusForPath } from '../corpusContext';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

/**
 * Visible initial HTML spec, slice S1. Some routes now ship their page render
 * inside #root. The client may hydrate that markup only when it was rendered
 * for the route being visited; Vercel serves /about and /about/ from the same
 * file, so a trailing slash is the same route. Anything else renders fresh.
 */

test('normalizePath treats a trailing slash as the same route', () => {
  assert.equal(normalizePath('/about/'), '/about');
  assert.equal(normalizePath('/about'), '/about');
  assert.equal(normalizePath('/thoughts/some-essay//'), '/thoughts/some-essay');
  assert.equal(normalizePath('/'), '/');
  assert.equal(normalizePath(''), '/');
});

test('the client hydrates only markup rendered for this route', () => {
  assert.equal(shouldHydrate('/about', '/about'), true);
  assert.equal(shouldHydrate('/about', '/about/'), true);
  assert.equal(shouldHydrate(undefined, '/about'), false, 'no rendered markup: render fresh');
  assert.equal(shouldHydrate('', '/'), false, 'an empty stamp is not a rendered route');
  assert.equal(shouldHydrate('/about', '/proof'), false, 'markup for another route: render fresh');
});

test('the client entry hydrates through shouldHydrate and renders fresh otherwise', () => {
  const entry = read('index.tsx');
  assert.match(entry, /planMount\(\s*window\.location\.pathname\s*,\s*rootElement\.dataset\.renderedPath\s*\)/);
  assert.match(entry, /plan\.mode === 'hydrate'/);
  assert.match(entry, /hydrateRoot\(/);
  assert.match(entry, /createRoot\(/);
  assert.match(entry, /<BrowserRouter>/, 'the client wraps the app in BrowserRouter');
});

test('the app shell carries no router of its own, so the build can use StaticRouter', () => {
  const app = read('App.tsx');
  assert.doesNotMatch(app, /<Router>|<BrowserRouter|import[^;]*\bBrowserRouter\b/, 'App must not choose the router');
  assert.match(read('entry-server.tsx'), /<StaticRouter location=\{url\}>/);
});

test('ScrollToTop does not scroll on first mount', () => {
  // ScrollToTop moved to scrollOnNavigate.tsx (fragment-aware, #290); App renders it.
  assert.match(read('App.tsx'), /import \{ ScrollToTop \} from '\.\/scrollOnNavigate';/);
  const block = read('scrollOnNavigate.tsx');
  assert.match(block, /firstMount\.current/, 'a visitor who scrolled before hydration must not be sent back to the top');
});

// Visible initial HTML spec, slice S4 (headings), first part. The footer sits
// on every page, and its brand name was an <h4>: straight after a page's H1 or
// H2 that is a heading-level skip, which fails the extractability heading
// check on every page that renders at build time. It is a label, not a
// section heading, so it is a paragraph with the same classes (Tailwind's
// preflight resets both elements alike, so nothing moves visually).
test('the footer carries no heading element', () => {
  const app = read('App.tsx');
  const start = app.indexOf('const Footer');
  const footer = app.slice(start, app.indexOf('\nconst ', start + 1));
  assert.ok(footer.includes('Dan Mercede'), 'expected the footer component (positive control)');
  assert.doesNotMatch(footer, /<h[1-6]\b/, 'footer labels must not enter the page outline');
});

test('loadInitialRouteData recovers cleanly when corpus or showcase preloads fail so #root still mounts', async () => {
  const errors: Array<{ kind: string; err: unknown }> = [];
  const res = await loadInitialRouteData('/works/failclosed/', {
    loadCorpus: async () => {
      throw new Error('corpus chunk failed');
    },
    loadShowcase: async () => {
      throw new Error('showcase chunk failed');
    },
    onError: (kind, err) => errors.push({ kind, err }),
  });
  assert.equal(res.initialCorpus, undefined);
  assert.equal(res.initialShowcase, null);
  assert.equal(res.failed, true, 'a failed preload must be reported, not swallowed');
  assert.deepEqual(
    errors.map((e) => e.kind).sort(),
    ['corpus', 'showcase'],
  );
});

// A rendered route ships its full page (for a guide, the whole article) inside #root.
// If the data chunk that page needs fails to load, hydrating would compare that markup
// with a metadata-only client render and replace the article with a teaser. The plan
// must retry the preload and, if it still fails, leave the static markup in place.
const failingCorpus = async (): Promise<never> => {
  throw new Error('guides chunk failed');
};
const GUIDE = '/guides/some-guide';

test('planMount hydrates a rendered route when its preload succeeds', async () => {
  const plan = await planMount(GUIDE, GUIDE, {
    loadCorpus: async () => ({ guides: [] }),
    loadShowcase: async () => null,
    onError: () => {},
  });
  assert.equal(plan.mode, 'hydrate');
  assert.deepEqual(plan.mode === 'hydrate' && plan.initialCorpus, { guides: [] });
});

test('planMount retries a failed preload once and hydrates when the retry succeeds', async () => {
  let calls = 0;
  const plan = await planMount(GUIDE, GUIDE, {
    loadCorpus: async () => {
      calls += 1;
      if (calls === 1) throw new Error('transient chunk failure');
      return { guides: [] };
    },
    loadShowcase: async () => null,
    onError: () => {},
  });
  assert.equal(calls, 2, 'the preload must be retried once');
  assert.equal(plan.mode, 'hydrate');
  assert.deepEqual(plan.mode === 'hydrate' && plan.initialCorpus, { guides: [] });
});

test('planMount keeps the prerendered page when a required preload keeps failing', async () => {
  const errors: string[] = [];
  const plan = await planMount(GUIDE, `${GUIDE}/`, {
    loadCorpus: failingCorpus,
    loadShowcase: async () => null,
    onError: (kind) => errors.push(kind),
  });
  assert.equal(plan.mode, 'static', 'a persistent chunk failure must not hydrate over the full article');
  assert.deepEqual(errors, ['corpus', 'corpus']);
});

test('planMount still renders fresh on an unrendered route when its preload fails', async () => {
  const plan = await planMount('/guides', undefined, {
    loadCorpus: failingCorpus,
    loadShowcase: async () => null,
    onError: () => {},
  });
  assert.equal(plan.mode, 'render', 'no static markup to keep: render and let the page load lazily');
});

test('the client entry returns from the static plan before any #root write', () => {
  const entry = read('index.tsx');
  const m = entry.match(/\n  if \(plan\.mode === 'static'\) \{\n([\s\S]*?)\n  \}\n/);
  assert.ok(m, 'index.tsx must handle the static plan in its own block');
  const block = m[1];
  assert.match(block, /\n    return;$/, 'the static block must end by returning');
  assert.doesNotMatch(block, /hydrateRoot\(|createRoot\(|textContent\s*=/, 'the static block must not write #root');
  const blockEnd = (m.index ?? 0) + m[0].length;
  const firstRootWrite = Math.min(
    ...['hydrateRoot(', 'createRoot(', 'textContent ='].map((t) => entry.indexOf(t)).filter((i) => i >= 0),
  );
  assert.ok(blockEnd <= firstRootWrite, 'every #root write must come after the static block returns');
  assert.match(block, /claimPreloadReload\(/, 'the static plan must try one full reload before staying static');
});

// A failed dynamic import can stay cached for the document, so the in-page retry may
// fail again without fetching. One full reload per path per session is the real retry;
// a second failure keeps the static page, so a broken chunk can never loop reloads.
function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => (m.has(k) ? (m.get(k) as string) : null),
    key: (i) => Array.from(m.keys())[i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

test('claimPreloadReload allows one reload per path per session, then keeps the page static', () => {
  const store = memoryStorage();
  assert.equal(claimPreloadReload(() => store, '/guides/a'), true, 'first failure: reload once');
  assert.equal(claimPreloadReload(() => store, '/guides/a/'), false, 'same route again: stay static, no loop');
  assert.equal(claimPreloadReload(() => store, '/guides/b'), true, 'another route gets its own reload');
});

test('claimPreloadReload never reloads when session storage is unavailable', () => {
  assert.equal(
    claimPreloadReload(() => {
      throw new Error('SecurityError');
    }, '/guides/a'),
    false,
  );
});

test('a note detail route preloads only the note bodies it renders, not the archive index', async () => {
  const out = await preloadCorpusForPath('/notes/2026-11-21-the-default-picked-the-gpu');
  assert.ok(Array.isArray(out.notes) && out.notes.length > 0, 'detail route must preload note bodies');
  assert.equal(out.notesMeta, null, 'an index chunk failure must not block hydrating a note detail page');
  const archive = await preloadCorpusForPath('/notes');
  assert.ok(Array.isArray(archive.notesMeta) && archive.notesMeta.length > 0);
});
