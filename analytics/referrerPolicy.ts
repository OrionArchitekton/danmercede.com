// One referrer policy for every analytics payload: GA's page context (gaConfig),
// cta_click (ctaClick) and the Cloudflare beacon (cfBeacon). Issue 322: a browser that
// sends an origin-only referrer still sends the hostname, so a phone number or an
// address in a subdomain has to be caught in the hostname itself.

import { normalizeForDetection, textCarriesPersonalData } from './personalData';
import { hostnameAsUnicode } from './punycode';

// Sent in place of a referrer that carries personal data or cannot be read. Never
// "no referrer": GA fills a missing page_referrer from the raw document.referrer.
export const REDACTED_REFERRER = '(redacted)';

// A hostname cannot hold an at sign, so an address in one is spelled out:
// name-at-example-com, name.at.example.com. "at" has to stand alone between other
// words with at least two words after it, so at.linkedin.com, orf.at and
// data-platform.example.com are not addresses. It errs toward redacting: a site
// named meet-at-the-park.com loses its referrer, nothing more.
const SPELLED_ADDRESS = /[\p{L}\p{N}][-_.]+at(?:[-_.]+[\p{L}\p{N}]+){2,}/iu;

// The host as the checks read it (issue 300): the URL parser writes a hostname with
// non-ASCII characters as Punycode (xn--...), which would hide digits written in
// another script, so every xn-- label is decoded first. Null when a label does not
// decode: the caller refuses the URL (fail closed). The port is kept.
export function hostAsChecked(url: URL): string | null {
  const hostname = hostnameAsUnicode(url.hostname);
  if (hostname === null) return null;
  return url.port ? `${hostname}:${url.port}` : hostname;
}

// The host judged both as sent (Punycode, escapes) and decoded, with the detector the
// path checks use, plus the spelled-out address. A host that does not decode is refused.
export function hostCarriesPersonalData(url: URL): boolean {
  const decoded = hostAsChecked(url);
  if (decoded === null) return true;
  return [url.host, decoded].some((host) => textCarriesPersonalData(host) || SPELLED_ADDRESS.test(normalizeForDetection(host)));
}

export type ReadReferrer =
  | { kind: 'none' }
  | { kind: 'redacted' }
  // A page on the web: each payload decides how much of its path it keeps.
  | { kind: 'web'; url: URL }
  // Anything else with a host, such as an app: only its scheme and host are sent.
  | { kind: 'app'; origin: string };

export function readReferrer(referrer: string | null | undefined): ReadReferrer {
  const raw = (referrer ?? '').trim();
  if (!raw) return { kind: 'none' };
  let url: URL;
  try { url = new URL(raw); } catch { return { kind: 'redacted' }; }
  if (!url.host || hostCarriesPersonalData(url)) return { kind: 'redacted' };
  if (url.protocol === 'https:' || url.protocol === 'http:') return { kind: 'web', url };
  return { kind: 'app', origin: `${url.protocol}//${url.host}/` };
}
