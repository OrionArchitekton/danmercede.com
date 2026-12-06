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
  campaignValueCarriesPersonalData, emittedForCheck, pathCarriesPersonalData, resolveGaDebugMode, strictQueryPairs,
  type GaDebugTarget,
} from './gaConfig';
import { carriesPersonalData, looksLikePhone, MAX_CHECKED_LENGTH } from './personalData';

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
  for (const [key, value, sent] of strictQueryPairs(raw)) {
    if (value === null) return false;
    if (key === 'scenario' && sent === value && SIMULATOR_SCENARIO.test(value)) continue;
    if (!CF_BEACON_CAMPAIGN_PARAMS.has(key)) return false;
    if (campaignValueCarriesPersonalData(key, value, sent)) return false;
  }
  return true;
}

// The parts of a URL the beacon reports, all checked: path, query and hash.
function isCfBeaconSafeUrlParts(pathname: unknown, search: unknown, hash: unknown): boolean {
  if (typeof pathname !== 'string' || pathCarriesPersonalData(pathname)) return false;
  if (!isCfBeaconSafeSearch(typeof search === 'string' ? search : '')) return false;
  const fragment = typeof hash === 'string' ? hash.replace(/^#/, '') : '';
  return !textCarriesPersonalData(fragment);
}

// Cloudflare collects document.referrer. Every referrer is checked, whatever its
// host: a same-site referrer keeps its path and query under
// strict-origin-when-cross-origin, and another site can send its full URL
// (Referrer-Policy unsafe-url). An unparsable referrer, or one with user info, fails
// closed.
export function isCfBeaconSafeReferrer(referrer: string | null | undefined): boolean {
  const raw = (referrer ?? '').trim();
  if (!raw) return true;
  if (raw.length > MAX_CHECKED_LENGTH) return false;
  let url: URL;
  try { url = new URL(raw); } catch { return false; }
  if (url.username || url.password) return false;
  return isCfBeaconSafeUrlParts(url.pathname, url.search, url.hash);
}

export function shouldLoadCfBeacon(token: string | null, target?: CfBeaconTarget | null): boolean {
  if (!token || !target) return false;
  // Only an exact, already-normalized token: a caller passing a raw value directly
  // gets the same no-op as an unset env var.
  if (!CF_BEACON_TOKEN.test(token)) return false;
  if (!isCfBeaconHost(target.location?.hostname)) return false;
  const loc = target.location;
  if (!isCfBeaconSafeUrlParts(loc?.pathname, loc?.search, loc?.hash)) return false;
  if (!isCfBeaconSafeReferrer(target.document?.referrer)) return false;
  return !resolveGaDebugMode(target);
}

export interface CfBeaconDocument {
  referrer?: string;
  head: { appendChild(node: unknown): unknown };
  createElement(tag: 'script'): {
    defer: boolean;
    src: string;
    setAttribute(name: string, value: string): void;
  };
  querySelector(selector: string): unknown;
}

export interface CfBeaconTarget extends GaDebugTarget {
  location?: { hostname?: string | null; search?: string | null; pathname?: string | null; hash?: string | null } | null;
  document?: CfBeaconDocument | null;
}

// Injects the beacon <script> at most once per document. Returns true only when
// this call added it. The existing-script check also covers a page that already
// carries the tag (for example a second mount of the component).
export function ensureCfBeacon(target: CfBeaconTarget | null | undefined, token: string | null): boolean {
  if (!target?.document || !shouldLoadCfBeacon(token, target)) return false;
  const doc = target.document;
  if (doc.querySelector(`script[src="${CF_BEACON_SRC}"]`)) return false;
  const script = doc.createElement('script');
  script.defer = true;
  script.src = CF_BEACON_SRC;
  script.setAttribute('data-cf-beacon', JSON.stringify({ token, spa: true }));
  doc.head.appendChild(script);
  return true;
}
