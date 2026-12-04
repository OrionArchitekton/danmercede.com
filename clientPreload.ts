import type { CorpusState } from './corpusContext';
import { preloadCorpusForPath } from './corpusContext';
import { normalizePath, shouldHydrate } from './hydration';
import type { WorkShowcase } from './types';
import { WORK_SHOWCASE_LOADERS, normalizeWorkSlug } from './worksShowcaseIndex';

export function matchWorkShowcaseSlug(pathname: string): string | null {
  const trimmed = pathname.replace(/\/+$/, '');
  if (!trimmed.startsWith('/works/')) return null;
  const rest = trimmed.slice('/works/'.length);
  if (!rest || rest.includes('/')) return null;
  const slug = normalizeWorkSlug(rest);
  return Object.prototype.hasOwnProperty.call(WORK_SHOWCASE_LOADERS, slug) ? slug : null;
}

export async function preloadWorkShowcase(pathname: string): Promise<WorkShowcase | null> {
  const slug = matchWorkShowcaseSlug(pathname);
  if (!slug) return null;
  const mod = await WORK_SHOWCASE_LOADERS[slug]();
  return mod.default;
}

export interface InitialRouteLoaders {
  loadCorpus?: (pathname: string) => Promise<Partial<CorpusState>>;
  loadShowcase?: (pathname: string) => Promise<WorkShowcase | null>;
  onError?: (kind: 'corpus' | 'showcase', err: unknown) => void;
}

export interface InitialRouteData {
  initialCorpus?: Partial<CorpusState>;
  initialShowcase: WorkShowcase | null;
  // True when any preload threw: the data above is a fallback, not the route's data.
  failed: boolean;
}

export async function loadInitialRouteData(
  pathname: string,
  loaders: InitialRouteLoaders = {},
): Promise<InitialRouteData> {
  const loadCorpus = loaders.loadCorpus ?? preloadCorpusForPath;
  const loadShowcase = loaders.loadShowcase ?? preloadWorkShowcase;
  const onError =
    loaders.onError ??
    ((kind, err) => {
      console.error(`Initial ${kind} preload failed; continuing mount`, err);
    });

  let failed = false;
  const [initialCorpus, initialShowcase] = await Promise.all([
    loadCorpus(pathname).catch((err) => {
      failed = true;
      onError('corpus', err);
      return undefined;
    }),
    loadShowcase(pathname).catch((err) => {
      failed = true;
      onError('showcase', err);
      return null;
    }),
  ]);

  return { initialCorpus, initialShowcase, failed };
}

export type MountPlan =
  | { mode: 'hydrate' | 'render'; initialCorpus?: Partial<CorpusState>; initialShowcase: WorkShowcase | null }
  | { mode: 'static' };

// Decide how the client takes over #root. A rendered route already shows its full
// page; hydrating it with fallback data (a failed chunk) would make React replace
// that markup with a metadata-only render, such as a guide shrinking to its teaser.
// So a failed preload on a rendered route is retried once, and if it still fails the
// static markup is kept as is (readable, plain links still work) instead of hydrated.
// Unrendered routes have nothing to keep and render fresh as before.
export async function planMount(
  pathname: string,
  renderedPath: string | undefined,
  loaders: InitialRouteLoaders = {},
): Promise<MountPlan> {
  let data = await loadInitialRouteData(pathname, loaders);
  if (!shouldHydrate(renderedPath, pathname)) {
    return { mode: 'render', initialCorpus: data.initialCorpus, initialShowcase: data.initialShowcase };
  }
  if (data.failed) {
    data = await loadInitialRouteData(pathname, loaders);
    if (data.failed) return { mode: 'static' };
  }
  return { mode: 'hydrate', initialCorpus: data.initialCorpus, initialShowcase: data.initialShowcase };
}

const PRELOAD_RELOAD_KEY = 'dm:preload-reload';

// A failed dynamic import can stay cached for this document, so the in-page retry in
// planMount may fail again without fetching. One full reload is the real retry. Allow
// it once per path per session: a second failure keeps the static page, so a broken
// chunk can never loop reloads. No usable session storage means no reload.
export function claimPreloadReload(getStorage: () => Storage, pathname: string): boolean {
  try {
    const storage = getStorage();
    const path = normalizePath(pathname);
    const claimed: string[] = JSON.parse(storage.getItem(PRELOAD_RELOAD_KEY) ?? '[]');
    if (!Array.isArray(claimed) || claimed.includes(path)) return false;
    storage.setItem(PRELOAD_RELOAD_KEY, JSON.stringify([...claimed, path].slice(-20)));
    return true;
  } catch {
    return false;
  }
}
