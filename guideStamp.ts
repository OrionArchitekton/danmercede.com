// The review stamp a guide page shows beside its publish date.
//
// A human guide carries `reviewed: YYYY-MM-DD` (the day of the last full reread).
// A guide from the automated guides pipeline carries `automated: true` instead,
// because no human rereads it; it shows an honest label with no date claim.
// tests/guidesPrecision.test.ts requires exactly one of the two on every guide.
import type { Guide } from './types';

export const AUTOMATED_GUIDE_LABEL = 'Written and checked by my software factory';

export function guideReviewStamp(guide: Pick<Guide, 'reviewed' | 'automated'>): string | null {
  if (guide.automated === true) return AUTOMATED_GUIDE_LABEL;
  if (guide.reviewed) return `Reviewed ${guide.reviewed}`;
  return null;
}
