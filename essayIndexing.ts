import type { ThoughtMeta } from './types';

// One rule for which essays are thin. A thin essay renders noindex and stays out
// of the sitemap (seoMeta.ts), and /proof counts only the essays the sitemap
// lists (constants.ts). seoMeta.ts imports constants.ts, so the rule lives here
// where both can use it.
export const THIN_ESSAY_WORD_THRESHOLD = 250;

export const isThinEssay = (essay: Pick<ThoughtMeta, 'wordCount'>): boolean =>
  typeof essay.wordCount === 'number' && essay.wordCount < THIN_ESSAY_WORD_THRESHOLD;
