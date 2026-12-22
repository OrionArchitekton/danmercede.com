// The visitor's choice, as the browser reports it: Global Privacy Control or Do Not
// Track. With either one, no analytics load and none are sent (Google Analytics and the
// Cloudflare beacon, page views and clicks). The site works the same without them.
//
// Fail closed: a signal that throws when it is read counts as an opt-out.

export interface PrivacySignalTarget {
  navigator?: { globalPrivacyControl?: unknown; doNotTrack?: unknown } | null;
  // Older Safari versions set Do Not Track on the window.
  doNotTrack?: unknown;
}

const asksNotToBeTracked = (value: unknown): boolean => value === '1' || value === 'yes';

export function visitorOptedOut(target: object | null | undefined): boolean {
  if (!target) return true;
  try {
    const { navigator, doNotTrack } = target as PrivacySignalTarget;
    return navigator?.globalPrivacyControl === true
      || asksNotToBeTracked(navigator?.doNotTrack)
      || asksNotToBeTracked(doNotTrack);
  } catch {
    return true;
  }
}
