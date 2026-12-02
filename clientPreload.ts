import type { CorpusState } from './corpusContext';
import { preloadCorpusForPath } from './corpusContext';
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

export async function loadInitialRouteData(
  pathname: string,
  loaders: InitialRouteLoaders = {},
): Promise<{ initialCorpus?: Partial<CorpusState>; initialShowcase: WorkShowcase | null }> {
  const loadCorpus = loaders.loadCorpus ?? preloadCorpusForPath;
  const loadShowcase = loaders.loadShowcase ?? preloadWorkShowcase;
  const onError =
    loaders.onError ??
    ((kind, err) => {
      console.error(`Initial ${kind} preload failed; continuing mount`, err);
    });

  const [initialCorpus, initialShowcase] = await Promise.all([
    loadCorpus(pathname).catch((err) => {
      onError('corpus', err);
      return undefined;
    }),
    loadShowcase(pathname).catch((err) => {
      onError('showcase', err);
      return null;
    }),
  ]);

  return { initialCorpus, initialShowcase };
}
