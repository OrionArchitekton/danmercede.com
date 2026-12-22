// One referrer policy for every analytics payload: GA's page context (gaConfig),
// cta_click (ctaClick) and the Cloudflare beacon (cfBeacon). Issue 322: a browser that
// sends an origin-only referrer still sends the hostname, so a phone number or an
// address in a subdomain has to be caught in the hostname itself. It catches recognized
// patterns: a number or an address in an unusual spelling still passes.

import { normalizeForDetection, textCarriesPersonalData } from './personalData';
import { hostnameAsUnicode } from './punycode';

// Sent in place of a referrer that matches a pattern or cannot be read. Not left out:
// GA fills a missing page_referrer from the raw document.referrer (checked with
// Google's real script on 2026-12-22, which keeps this text as it is).
export const REDACTED_REFERRER = '(redacted)';

// A hostname cannot hold an at sign, so an address in one is spelled out:
// name-at-example-com, name.at.example.com, name(at)example.com. Anything that is
// neither a letter nor a digit separates two words. "at" has to stand alone between
// other words with at least two words after it, so at.linkedin.com, orf.at and
// data-platform.example.com are not addresses. It errs toward redacting, and that has a
// cost: a visitor from a site like shop-at-home.example.com loses the referrer, and the
// Cloudflare beacon stays off, so that first page load is not counted there.
const SPELLED_ADDRESS = /[\p{L}\p{N}][^\p{L}\p{N}]+at(?:[^\p{L}\p{N}]+[\p{L}\p{N}]+){2,}/iu;

// The host as the checks read it (issue 300): the URL parser writes a hostname with
// non-ASCII characters as Punycode (xn--...), which would hide digits written in
// another script, so every xn-- label is decoded first. Null when a label does not
// decode: the caller refuses the URL (fail closed). The port is kept.
export function hostAsChecked(url: URL): string | null {
  const hostname = hostnameAsUnicode(url.hostname);
  if (hostname === null) return null;
  return url.port ? `${hostname}:${url.port}` : hostname;
}

// Read at every decode step, like the other checks: an app host keeps its escapes
// (alex%5Fat%5Fexample.com). Text that does not decode is refused.
function spellsAddress(host: string): boolean {
  for (let v = host; ;) {
    if (SPELLED_ADDRESS.test(normalizeForDetection(v))) return true;
    let next: string;
    try { next = decodeURIComponent(v); } catch { return true; }
    if (next === v) return false;
    v = next;
  }
}

// The host judged both as sent (Punycode, escapes) and decoded, with the detector the
// path checks use, plus the spelled-out address. A host that does not decode is refused.
export function hostCarriesPersonalData(url: URL): boolean {
  const decoded = hostAsChecked(url);
  if (decoded === null) return true;
  return [url.host, decoded].some((host) => textCarriesPersonalData(host) || spellsAddress(host));
}

export type ReadReferrer =
  | { kind: 'none' }
  | { kind: 'redacted' }
  // A page on the web: each payload decides how much of its path it keeps.
  | { kind: 'web'; url: URL }
  // An Android app: only its scheme and host are sent.
  | { kind: 'app'; origin: string };

export function readReferrer(referrer: string | null | undefined): ReadReferrer {
  const raw = (referrer ?? '').trim();
  if (!raw) return { kind: 'none' };
  let url: URL;
  try { url = new URL(raw); } catch { return { kind: 'redacted' }; }
  if (!url.host || hostCarriesPersonalData(url)) return { kind: 'redacted' };
  if (url.protocol === 'https:' || url.protocol === 'http:') return { kind: 'web', url };
  // Any other scheme has no form this policy knows how to read.
  if (url.protocol !== 'android-app:') return { kind: 'redacted' };
  return { kind: 'app', origin: `${url.protocol}//${url.host}/` };
}
