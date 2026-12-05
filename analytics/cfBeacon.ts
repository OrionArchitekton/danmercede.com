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

import { resolveGaDebugMode, type GaDebugTarget } from './gaConfig';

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

// Personal-data detector with the same semantics as analytics/personalData.ts in
// PR 286 (email or phone, checked at every decode step, fullwidth look-alikes
// folded by NFKC, a malformed escape or a value still changing at the decode limit
// fails closed), kept local until that lands so the two can then be unified.
const DECODE_LIMIT = 6;
const PHONE_SEPARATORS = /[\s.\-()+]/g;
const PHONE_DIGITS = /\d{7,}/;

function looksPersonal(value: string): boolean {
  const v = value.normalize('NFKC');
  return v.includes('@') || PHONE_DIGITS.test(v.replace(PHONE_SEPARATORS, ''));
}

function carriesPersonalData(value: string): boolean {
  let v = value;
  for (let i = 0; i < DECODE_LIMIT; i += 1) {
    if (looksPersonal(v)) return true;
    if (!/%[0-9a-f]{2}/i.test(v)) return false;
    let next: string;
    try { next = decodeURIComponent(v); } catch { return true; }
    if (next === v) return false;
    v = next;
  }
  return true;
}

// The hosted beacon has no URL filter, so it must not start when a URL it reports
// carries anything GA's redaction would drop. Allowed: campaign tags without an
// email or phone number, and the simulator's own scenario value. Nothing else.
export function isCfBeaconSafeSearch(search: string | null | undefined): boolean {
  const raw = (search ?? '').trim();
  const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  for (const [key, value] of params) {
    if (key === 'scenario' && SIMULATOR_SCENARIO.test(value)) continue;
    if (!CF_BEACON_CAMPAIGN_PARAMS.has(key) || carriesPersonalData(value)) return false;
  }
  return true;
}

// Cloudflare collects document.referrer. A same-site referrer keeps its query under
// strict-origin-when-cross-origin, so a page reached from /?email=... would forward
// it. Cross-site referrers arrive as an origin only under the browser default. An
// unparsable referrer fails closed.
export function isCfBeaconSafeReferrer(referrer: string | null | undefined): boolean {
  const raw = (referrer ?? '').trim();
  if (!raw) return true;
  let url: URL;
  try { url = new URL(raw); } catch { return false; }
  if (!isCfBeaconHost(url.hostname)) return true;
  return isCfBeaconSafeSearch(url.search);
}

export function shouldLoadCfBeacon(token: string | null, target?: CfBeaconTarget | null): boolean {
  if (!token || !target) return false;
  // Only an exact, already-normalized token: a caller passing a raw value directly
  // gets the same no-op as an unset env var.
  if (!CF_BEACON_TOKEN.test(token)) return false;
  if (!isCfBeaconHost(target.location?.hostname)) return false;
  if (!isCfBeaconSafeSearch(target.location?.search)) return false;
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
