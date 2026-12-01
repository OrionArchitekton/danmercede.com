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
