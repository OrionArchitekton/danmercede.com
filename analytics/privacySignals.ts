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

// The same reading for both signals: browsers and extensions write "on" as true, 1, "1"
// or (older ones) "yes".
const isOn = (value: unknown): boolean => value === true || value === 1 || value === '1' || value === 'yes';

export function visitorOptedOut(target: object | null | undefined): boolean {
  if (!target) return true;
  try {
    const { navigator, doNotTrack } = target as PrivacySignalTarget;
    return isOn(navigator?.globalPrivacyControl) || isOn(navigator?.doNotTrack) || isOn(doNotTrack);
  } catch {
    return true;
  }
}
