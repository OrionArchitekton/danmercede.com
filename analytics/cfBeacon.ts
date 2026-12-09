// Single decision point for whether the Cloudflare Web Analytics beacon loads.
//
// Fail-safe by construction, like gaConfig: only a well-formed beacon token
// (32 hex characters, from Cloudflare dashboard > Web Analytics > site > JS
// snippet) enables it. Unset, blank, or malformed => null => no-op. Even with a
// valid token the beacon loads only on danmercede.com or one of its subdomains
// and never for debug traffic (GA's resolveGaDebugMode: localhost, .local, Vercel
// previews, WebDriver). Cloudflare accepts a site token only from hostnames that
// share the registered apex (postfix match), so the .vercel.app alias and
// danmercede.online would be rejected; they load nothing rather than send hits
// Cloudflare drops.
//
// The beacon is cookieless. `spa: true` makes it follow History API navigations
// itself, so it is injected once per page load and never per route change.

import {
  campaignValueAsChecked, campaignValueCarriesPersonalData, emittedForCheck, pathAsChecked,
  pathCarriesPersonalData, resolveGaDebugMode, strictQueryPairs, type GaDebugTarget,
} from './gaConfig';
import { carriesPersonalData, looksLikePhone, MAX_CHECKED_LENGTH } from './personalData';
import { hostnameAsUnicode } from './punycode';

// The apex the Cloudflare Web Analytics site (and so the token) is registered for.
export const CF_BEACON_APEX = 'danmercede.com';

export function isCfBeaconHost(hostname: string | null | undefined): boolean {
  const host = (hostname ?? '').trim().toLowerCase().replace(/\.$/, '');
  return host === CF_BEACON_APEX || host.endsWith(`.${CF_BEACON_APEX}`);
}

export const CF_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

const CF_BEACON_TOKEN = /^[0-9a-f]{32}$/;

export function resolveCfBeaconToken(raw: string | undefined | null): string | null {
  const token = (raw ?? '').trim().toLowerCase();
  return CF_BEACON_TOKEN.test(token) ? token : null;
}

// The campaign tags GA's redactUrlForAnalytics keeps (a test pins the two lists
// together, so neither can drift).
export const CF_BEACON_CAMPAIGN_PARAMS: ReadonlySet<string> = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
]);

// The site's own gate-simulator link, in exactly the form components/GateSimulator
// accepts (/proof?scenario=<scenario>-<mode>).
const SIMULATOR_SCENARIO = /^(failclosed|proctor|sandbox)-(clean|drift)$/;

// The beacon has no URL filter: it reports the page URL as written (path, query and
// hash) and document.referrer. So it starts only when none of them carries an email
// address or a phone number, judged by the one detector in analytics/personalData.ts
// through the same rules GA's redaction applies (gaConfig: path segments and the
// whole path, decoded and as sent; campaign values decoded and as sent, with the
// declared date-only fields). Master n1441.

// Text such as a hash, judged decoded at every step and as sent (% and + read as
// separators, so an escape cannot swallow the gap between digit groups).
function textCarriesPersonalData(value: string): boolean {
  return carriesPersonalData(value) || looksLikePhone(emittedForCheck(value));
}

// Allowed: campaign tags whose values carry no email or phone number, and the
// simulator's own scenario value. Nothing else. Keys must be written plainly and every
// value must decode strictly; anything else fails closed.
export function isCfBeaconSafeSearch(search: string | null | undefined): boolean {
  const raw = (search ?? '').trim();
  if (raw.length > MAX_CHECKED_LENGTH) return false;
  for (const [key, value, sent, rawKey] of strictQueryPairs(raw)) {
    if (value === null) return false;
    // A key must be written plainly (master n1585): a percent escape or a + in a key
    // (%75tm_source, utm_conten%74) means no beacon.
    if (rawKey !== key) return false;
    if (key === 'scenario' && sent === value && SIMULATOR_SCENARIO.test(value)) continue;
    if (!CF_BEACON_CAMPAIGN_PARAMS.has(key)) return false;
    if (campaignValueCarriesPersonalData(key, value, sent)) return false;
  }
  return true;
}

// The host as the checks read it (issue 300): the URL parser writes a hostname with
// non-ASCII characters as Punycode (xn--...), which would hide digits written in
// another script, so every xn-- label is decoded first. Null when a label does not
// decode: the caller refuses the URL (fail closed). The port is kept.
function hostAsChecked(url: URL): string | null {
  const hostname = hostnameAsUnicode(url.hostname);
  if (hostname === null) return null;
  return url.port ? `${hostname}:${url.port}` : hostname;
}

// The URL the beacon reports, checked part by part and then whole (master n1530):
// Cloudflare sends it as one string, so a number split between the host, path, query
// and hash (/555-01#00-199) is caught on the joined text. The joined text keeps
// every part as written (query keys too) with only the declared date-only fields
// taken out: the leading date of a published dated slug, in the path or in a
// utm_content share tag. The rest of the slug stays (issue 300), so a slug ending in
// a digit cannot join unseen with digits in the hash.
// PR 301 (master n1532) only adds refusals on top: the host is judged both as sent
// (url.host, the Punycode text the browser reports) and decoded, alone and joined;
// and the joined text is judged a second time with the query keys taken out, since a
// key between two values (or between the path and a value) must not hide a number.
function isCfBeaconSafeUrl(url: URL): boolean {
  if (url.username || url.password) return false;
  const host = hostAsChecked(url);
  if (host === null) return false;
  if (textCarriesPersonalData(url.host) || textCarriesPersonalData(host)) return false;
  if (pathCarriesPersonalData(url.pathname)) return false;
  if (!isCfBeaconSafeSearch(url.search)) return false;
  const fragment = url.hash.replace(/^#/, '');
  if (textCarriesPersonalData(fragment)) return false;
  const pairs = strictQueryPairs(url.search);
  const values = pairs.map(([key, value, sent]) => (value === null ? sent : campaignValueAsChecked(key, value, sent)));
  const query = pairs.map(([, , , rawKey], i) => `${rawKey} ${values[i]}`);
  const path = pathAsChecked(url.pathname);
  if (textCarriesPersonalData([host, path, ...query, fragment].join(' '))) return false;
  if (textCarriesPersonalData([url.host, path, ...query, fragment].join(' '))) return false;
  for (const checkedHost of [url.host, host]) {
    if (textCarriesPersonalData([checkedHost, path, ...values, fragment].join(' '))) return false;
  }
  return true;
}

// A URL as text, parsed strictly: anything that is not a string, is too long, or does
// not parse is refused (fail closed).
function parseCheckedUrl(raw: unknown): URL | null {
  if (typeof raw !== 'string' || raw.length > MAX_CHECKED_LENGTH) return null;
  try { return new URL(raw); } catch { return null; }
}

// Cloudflare collects document.referrer. Every referrer is checked, whatever its
// host: a same-site referrer keeps its path and query under
// strict-origin-when-cross-origin, another site can send its full URL (Referrer-Policy
// unsafe-url), and an origin-only referrer is exactly its host, so the host is
// checked too, with its Punycode labels decoded. An unparsable referrer, one with
// user info, or one whose host does not decode fails closed.
export function isCfBeaconSafeReferrer(referrer: string | null | undefined): boolean {
  if (referrer === null || referrer === undefined) return true;
  if (typeof referrer !== 'string') return false;
  const raw = referrer.trim();
  if (!raw) return true;
  const url = parseCheckedUrl(raw);
  if (!url) return false;
  const host = hostAsChecked(url);
  if (host === null || textCarriesPersonalData(host)) return false;
  if (textCarriesPersonalData(url.host)) return false;
  return isCfBeaconSafeUrl(url);
}

function shouldLoadUnguarded(token: string | null, target?: CfBeaconTarget | null): boolean {
  if (!token || !target) return false;
  // Only an exact, already-normalized token: a caller passing a raw value directly
  // gets the same no-op as an unset env var.
  if (!CF_BEACON_TOKEN.test(token)) return false;
  if (!isCfBeaconHost(target.location?.hostname)) return false;
  // The page URL is read whole from location.href (user info included), never
  // rebuilt from its parts.
  const page = parseCheckedUrl(target.location?.href);
  if (!page || !isCfBeaconSafeUrl(page)) return false;
  if (!isCfBeaconSafeReferrer(target.document?.referrer)) return false;
  return !resolveGaDebugMode(target);
}

// Fail closed (master n1530): any throw inside the checks means no beacon.
export function shouldLoadCfBeacon(token: string | null, target?: CfBeaconTarget | null): boolean {
  try { return shouldLoadUnguarded(token, target); } catch { return false; }
}

export interface CfBeaconDocument {
  referrer?: string;
  // Speculation-rules prerendering (document.prerendering / prerenderingchange).
  prerendering?: boolean;
  addEventListener?(type: 'prerenderingchange', listener: () => void, options?: { once?: boolean }): void;
  head: { appendChild(node: unknown): unknown };
  createElement(tag: 'script'): {
    defer: boolean;
    src: string;
    setAttribute(name: string, value: string): void;
  };
  querySelector(selector: string): unknown;
}

export interface CfBeaconTarget extends GaDebugTarget {
  location?: { hostname?: string | null; search?: string | null; href?: string | null } | null;
  document?: CfBeaconDocument | null;
}

// Documents with an activation listener already waiting, so a second mount during
// the same prerender adds no second listener.
const awaitingActivation = new WeakSet<object>();

function injectOnce(target: CfBeaconTarget, doc: CfBeaconDocument, token: string): boolean {
  // A prerendered page (speculation rules, on hover) is never visited until it is
  // activated: nothing loads while it is hidden. On activation every check runs
  // again on the URL and referrer as they are then. No event support: nothing loads.
  if (doc.prerendering) {
    if (!awaitingActivation.has(doc) && typeof doc.addEventListener === 'function') {
      awaitingActivation.add(doc);
      doc.addEventListener('prerenderingchange', () => {
        awaitingActivation.delete(doc);
        ensureCfBeacon(target, token);
      }, { once: true });
    }
    return false;
  }
  if (!shouldLoadCfBeacon(token, target)) return false;
  if (doc.querySelector(`script[src="${CF_BEACON_SRC}"]`)) return false;
  const script = doc.createElement('script');
  script.defer = true;
  script.src = CF_BEACON_SRC;
  script.setAttribute('data-cf-beacon', JSON.stringify({ token, spa: true }));
  doc.head.appendChild(script);
  return true;
}

// Injects the beacon <script> at most once per document. Returns true only when
// this call added it. The existing-script check also covers a page that already
// carries the tag (for example a second mount of the component). Never throws.
export function ensureCfBeacon(target: CfBeaconTarget | null | undefined, token: string | null): boolean {
  try {
    if (!target?.document || !token || !CF_BEACON_TOKEN.test(token)) return false;
    return injectOnce(target, target.document, token);
  } catch {
    return false;
  }
}
