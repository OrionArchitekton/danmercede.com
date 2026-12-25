// Single decision point for whether Google Analytics 4 runs, and with what
// consent posture. The <Analytics> component and tests both consume this, so the
// enable/no-op rule and the privacy posture cannot drift from what is asserted.
//
// Fail-safe by construction: only a well-formed GA4 measurement id (`G-` + base36
// stream id) enables analytics. Anything else — unset env, blank, a stale UA-…
// id, a GTM id, a typo — resolves to null and the component is a no-op. So dev,
// preview, and any deploy where VITE_GA_MEASUREMENT_ID is not set emit nothing.

import { DIAGRAMS_META, NOTES_SEO, THOUGHTS_META } from '../constants.meta.generated';
import { carriesPersonalData, emittedForCheck, looksLikePhone, MAX_CHECKED_LENGTH, normalizeForDetection, textCarriesPersonalData } from './personalData';
import { visitorOptedOut } from './privacySignals';
import { hostAsChecked, readReferrer, REDACTED_REFERRER } from './referrerPolicy';

export interface GaConsentDefaults {
  ad_storage: 'denied';
  ad_user_data: 'denied';
  ad_personalization: 'denied';
  analytics_storage: 'granted';
}

export interface GaConfigParams {
  // GA4 anonymizes IPs by default; the flag is set explicitly for auditability.
  anonymize_ip: true;
  // SPA: suppress the automatic load-time page_view; route changes fire it
  // manually off useLocation so navigations are not double-counted.
  send_page_view: false;
  // Marks non-production / preview / headless-browser sessions as debug traffic
  // so GA4 filters automated checks out of production conversion metrics.
  debug_mode?: true;
}

export interface GaDebugTarget {
  location?: { hostname?: string | null; search?: string | null } | null;
  navigator?: { webdriver?: boolean | null } | null;
}

export interface GaRuntimeConfig {
  measurementId: string;
  consentDefaults: GaConsentDefaults;
  configParams: GaConfigParams;
}

// GA4 measurement ids are `G-` followed by an uppercase-alphanumeric stream id.
const GA4_ID = /^G-[A-Z0-9]+$/;
const DEBUG_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);
const PRODUCTION_HOSTS = new Set([
  'www.danmercede.com',
  'danmercede.com',
  'www.danmercede.online',
  'danmercede.online',
  'danmercede-com.vercel.app',
]);
const DEBUG_QUERY_KEYS = ['ga_debug', 'debug_mode', 'test_traffic'] as const;

function isPreviewVercelHost(host: string): boolean {
  return (
    host.endsWith('.vercel.app') &&
    !PRODUCTION_HOSTS.has(host) &&
    (host.includes('-git-') || host.includes('-dan-mercedes-projects.vercel.app') || host.includes('preview'))
  );
}

function isProductionHost(host: string): boolean {
  if (!host) return false;
  if (PRODUCTION_HOSTS.has(host)) return true;
  if (host.endsWith('.danmercede.com') || host.endsWith('.danmercede.online')) return true;
  if (host.endsWith('.vercel.app') && !isPreviewVercelHost(host)) return true;
  return false;
}

export function resolveGaDebugMode(target?: GaDebugTarget | null): boolean {
  if (!target) return false;
  if (target.navigator?.webdriver === true) return true;
  const host = (target.location?.hostname ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');
  if (
    host &&
    (DEBUG_HOSTS.has(host) || host.endsWith('.local') || isPreviewVercelHost(host))
  ) {
    return true;
  }
  if (!host || isProductionHost(host)) {
    return false;
  }
  const rawSearch = (target.location?.search ?? '').trim();
  if (rawSearch) {
    const query = rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch;
    const params = new URLSearchParams(query);
    for (const key of DEBUG_QUERY_KEYS) {
      const val = (params.get(key) ?? '').trim().toLowerCase();
      if (val === '1' || val === 'true') return true;
    }
  }
  return false;
}

export function resolveGaConfig(
  measurementId: string | undefined | null,
  debugTarget?: GaDebugTarget | null,
): GaRuntimeConfig | null {
  const id = (measurementId ?? '').trim();
  if (!GA4_ID.test(id)) return null;
  const configParams: GaConfigParams = {
    anonymize_ip: true,
    send_page_view: false,
  };
  if (resolveGaDebugMode(debugTarget)) {
    configParams.debug_mode = true;
  }
  return {
    measurementId: id,
    consentDefaults: {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    },
    configParams,
  };
}

// Canonical gtag stub. gtag.js processes ONLY `arguments` objects pushed to
// window.dataLayer; an Array (the rest-params `(...args) => push(args)` form) is
// silently IGNORED, so no consent/config/event command is ever applied and ZERO
// hits are sent. This factory returns the exact stub Google ships and is unit-
// tested against the array-form regression. Pass the global (window) as target.
export function createGtag(target: { dataLayer?: unknown[] }): (...args: unknown[]) => void {
  target.dataLayer = target.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  const gtag = function gtag() {
    target.dataLayer!.push(arguments);
  } as (...args: unknown[]) => void;
  return gtag;
}

// Fire a GA4 event through the installed gtag. A NO-OP when gtag is absent (dev,
// preview, unconfigured, or a browser where analytics never initialized) and when the
// browser sends a privacy signal, so call sites can wire it unconditionally. Pass the global (window) as target so
// the call is unit-testable without a real browser.
export function trackEvent(
  target: ({ gtag?: (...args: unknown[]) => void } & GaDebugTarget) | null | undefined,
  event: string,
  params?: Record<string, unknown>,
): void {
  if (!target?.gtag || visitorOptedOut(target)) return;
  const payload = params ? { ...params } : {};
  if (resolveGaDebugMode(target) && payload.debug_mode === undefined) {
    payload.debug_mode = true;
  }
  target.gtag('event', event, payload);
}

// Page views carry only the path and campaign tags. Any other query value (an email
// address, a token, a search term) and the fragment are dropped before the hit
// leaves the browser, so a link that carries personal data cannot forward it to
// Google Analytics. Works for absolute URLs and for path+search strings.
// Campaign values pass through unchanged unless the shared detector finds an email
// address or a phone number in them, in any encoded form (owner decision 2026-12-05).
const CAMPAIGN_PARAMS = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']);

// A path segment the same detector flags (a phone number or an email address typed
// into a URL the 404 shell or the /works/:slug/* route renders) is replaced with this
// placeholder. Clean segments and the trailing slash are kept as they are.
export const REDACTED_SEGMENT = '_redacted';

// Query pairs as raw text, decoded strictly: URLSearchParams turns a bad escape into
// a replacement character, which would hide it from the detector, so a value that
// does not decode is null and is treated as personal. The third element is the value
// exactly as written (what a collector that reports the raw URL sends), the fourth
// the key as written.
export function strictQueryPairs(search: string): Array<[string, string | null, string, string]> {
  const decode = (raw: string): string | null => {
    try { return decodeURIComponent(raw.replace(/\+/g, ' ')); } catch { return null; }
  };
  return search.replace(/^\?/, '').split('&').filter(Boolean).map((part) => {
    const eq = part.indexOf('=');
    const rawKey = eq < 0 ? part : part.slice(0, eq);
    const rawValue = eq < 0 ? '' : part.slice(eq + 1);
    return [decode(rawKey) ?? '', eq < 0 ? '' : decode(rawValue), rawValue, rawKey];
  });
}

// A path segment decoded until it stops changing, within a bound. Null when it does
// not decode or is still escaped at the bound: that segment is redacted (refused).
const SEGMENT_DECODE_LIMIT = 6;
function decodeSegmentFully(seg: string): string | null {
  let v = seg;
  for (let step = 0; ; step += 1) {
    if (!/%[0-9a-f]{2}/i.test(v)) return v;
    if (step === SEGMENT_DECODE_LIMIT) return null;
    let next: string;
    try { next = decodeURIComponent(v); } catch { return null; }
    if (next === v) return null;
    v = next;
  }
}

// The declared date-only fields (master n1499), the only places a date is not read
// as a digit run: (1) the leading YYYY-MM-DD of a published /thoughts, /notes or
// /diagrams slug, the second segment of its page path; (2) a utm_content value equal
// to such a slug (share links tag the article, guideJourney.taggedShareUrl). Both are
// matched against the published list, so the date is the site's own text. A date
// anywhere else (another campaign value, a label, an unpublished slug, another
// segment) is a digit run like any other.
const DATE_ONLY_PREFIX = /^\d{4}-\d{2}-\d{2}(?=-|$)/;
const DATED_SECTIONS = ['thoughts', 'notes', 'diagrams'];
let datedSlugs: Set<string> | null = null;
function isPublishedDated(section: string, slug: string): boolean {
  datedSlugs ??= new Set([...THOUGHTS_META.map((t) => `thoughts/${t.slug}`), ...NOTES_SEO.map((n) => `notes/${n.slug}`),
    ...DIAGRAMS_META.map((d) => `diagrams/${d.slug}`)]);
  return datedSlugs.has(`${section}/${slug}`);
}
function withoutDeclaredDate(segs: string[], i: number): string {
  return i === 2 && isPublishedDated(segs[1], segs[2]) ? segs[2].replace(DATE_ONLY_PREFIX, '') : segs[i];
}

// The whole decoded path is also checked once, segments joined and empty segments
// skipped, so a number split across segments is caught whatever sits between the
// groups (/415//555//0132, /call-415-555/0132, /415/x/555/0132). If it carries a
// phone number, every segment with a digit in it is redacted.
function redactPath(pathname: string): string {
  if (pathname.length > MAX_CHECKED_LENGTH) return `/${REDACTED_SEGMENT}`;
  const segs = pathname.split('/');
  // Every check reads the segments with the declared date-only field taken out.
  const checked = segs.map((_, i) => withoutDeclaredDate(segs, i));
  const decoded = checked.map(decodeSegmentFully);
  const out = segs.map((seg, i) => (seg && (decoded[i] === null || carriesPersonalData(checked[i])) ? REDACTED_SEGMENT : seg));
  const whole = decoded.filter((d): d is string => Boolean(d)).join('/');
  if (looksLikePhone(whole)) {
    decoded.forEach((d, i) => {
      if (d !== null && /\d/.test(normalizeForDetection(d))) out[i] = REDACTED_SEGMENT;
    });
  }
  // The path as it will be sent is checked too, with % read as a separator: an escape
  // can swallow the separator between digit groups (/415%555%0132 decodes to
  // 415U5\x0132, but is sent as written).
  if (looksLikePhone(emittedForCheck(checked.filter((c, i) => c && out[i] !== REDACTED_SEGMENT).join('/')))) {
    out.forEach((seg, i) => {
      if (/\d/.test(checked[i]) && seg !== REDACTED_SEGMENT) out[i] = REDACTED_SEGMENT;
    });
  }
  return out.join('/');
}

// True when redactPath would change the path: some segment, or the whole path read
// decoded or as sent, carries an email address or a phone number (or fails to
// decode). The Cloudflare beacon (analytics/cfBeacon) uses it to stay off such pages.
export function pathCarriesPersonalData(pathname: string): boolean {
  return redactPath(pathname) !== pathname;
}

// The campaign value rule GA applies, shared with the Cloudflare beacon: a published
// dated slug in utm_content is kept; otherwise a value carrying personal data, judged
// decoded and as it will be sent (`sent`, the encoded value text), is dropped.
export function campaignValueCarriesPersonalData(key: string, value: string, sent: string): boolean {
  if (isDeclaredDateCampaignValue(key, value)) return false;
  return carriesPersonalData(value) || looksLikePhone(emittedForCheck(sent));
}

// The second declared date-only field: a utm_content equal to a published dated slug.
export function isDeclaredDateCampaignValue(key: string, value: string): boolean {
  return key === 'utm_content' && DATED_SECTIONS.some((section) => isPublishedDated(section, value));
}

// A campaign value as every joined check reads it (issue 300): the value as sent, with
// only the leading date of a declared date-only field taken out. The rest of the slug
// stays, so its trailing digits still join with whatever follows.
export function campaignValueAsChecked(key: string, value: string, sent: string): string {
  return isDeclaredDateCampaignValue(key, value) ? sent.replace(DATE_ONLY_PREFIX, '') : sent;
}

// The path as every check reads it: the declared date-only field (the leading date
// of a published dated slug) taken out, nothing else changed.
export function pathAsChecked(pathname: string): string {
  const segs = pathname.split('/');
  return segs.map((_, i) => withoutDeclaredDate(segs, i)).join('/');
}

interface CampaignTag { key: string; value: string; sent: string }

// The path and the campaign tags, each cleaned on its own.
function cleanUrlParts(url: URL): { path: string; tags: CampaignTag[] } {
  const tags: CampaignTag[] = [];
  for (const [key, value] of strictQueryPairs(url.search)) {
    // Campaign values are free text; one carrying personal data is dropped too, judged
    // both decoded and as it will be sent.
    if (!CAMPAIGN_PARAMS.has(key) || value === null) continue;
    const sent = new URLSearchParams([[key, value]]).toString().slice(key.length + 1);
    if (!campaignValueCarriesPersonalData(key, value, sent)) tags.push({ key, value, sent });
  }
  return { path: redactPath(url.pathname), tags };
}

// The cleaned parts are sent as one address, so they are read together too, as the
// beacon does: a number split between the path and the campaign tags is still a number.
function joinedParts(path: string, tags: CampaignTag[]): string {
  return [pathAsChecked(path), ...tags.map((t) => campaignValueAsChecked(t.key, t.value, t.sent))].join(' ');
}

const hasDigit = (tag: CampaignTag): boolean => /\d/.test(`${tag.sent} ${normalizeForDetection(tag.value)}`);

export function redactUrlForAnalytics(href: string): string {
  const absolute = /^[a-z][a-z0-9+.-]*:/i.test(href);
  let url: URL;
  // An address the URL parser rejects is sent as a placeholder, never as written, and
  // never throws into the Analytics subtree.
  try { url = new URL(href, 'https://www.danmercede.com'); } catch { return `/${REDACTED_SEGMENT}`; }
  const { path, tags } = cleanUrlParts(url);
  // A number split over the parts: every tag with a digit goes. The path is clean on its
  // own and stays, so the page view still names its page.
  const kept = textCarriesPersonalData(joinedParts(path, tags)) ? tags.filter((t) => !hasDigit(t)) : tags;
  const query = new URLSearchParams(kept.map((t) => [t.key, t.value])).toString();
  const rest = `${path}${query ? `?${query}` : ''}`;
  return absolute ? `${url.origin}${rest}` : rest;
}

// beforeSend hook for the Vercel Web Analytics and Speed Insights widgets, so they
// send the same redacted URL that the GA4 page_view carries.
export function redactEventUrl<T extends { url: string }>(event: T): T {
  return { ...event, url: redactUrlForAnalytics(event.url) };
}

// GA4 fills dl and dr on page_view and on its automatic events (outbound click,
// scroll) from the page context unless the hit sets them. The cleaned context is set
// globally with gtag('set') before config and again on every in-app route change,
// before that route's hit, so no hit falls back to the raw address bar or
// document.referrer. After an in-app navigation the referrer is the previous in-app
// page (document.referrer still names the entry page), and cta_click reads the same
// referrer through analyticsReferrer.
export interface AnalyticsPageContext { page_location: string; page_referrer?: string }
type PageContextSource = { location: { href: string }; document: { referrer: string } };

export function redactReferrerForAnalytics(referrer: string): string | undefined {
  const read = readReferrer(referrer);
  if (read.kind === 'none') return undefined;
  if (read.kind === 'redacted') return REDACTED_REFERRER;
  if (read.kind === 'app') return read.origin;
  // A number split between the port, the path and the campaign tags is still a number.
  // Judged before any tag is dropped: a referrer that holds one is replaced as a whole.
  const { path, tags } = cleanUrlParts(read.url);
  const joined = joinedParts(path, tags);
  return [read.url.host, hostAsChecked(read.url)].some((h) => textCarriesPersonalData([h, joined].join(' ')))
    ? REDACTED_REFERRER : redactUrlForAnalytics(read.url.href);
}

export function analyticsPageContext(win: PageContextSource, previousHref?: string | null): AnalyticsPageContext {
  const referrer = redactReferrerForAnalytics(previousHref ?? win.document.referrer ?? '');
  return { page_location: redactUrlForAnalytics(win.location.href), ...(referrer ? { page_referrer: referrer } : {}) };
}

// The raw referrer each window's current page was reached from (cleaned when sent).
const currentReferrer = new WeakMap<object, string>();

export function analyticsReferrer(win: PageContextSource): string {
  return currentReferrer.get(win) ?? win.document.referrer ?? '';
}

export function setAnalyticsPageContext(
  win: PageContextSource & { gtag?: (...args: unknown[]) => void },
  previousHref?: string | null,
): void {
  currentReferrer.set(win, previousHref ?? win.document.referrer ?? '');
  win.gtag?.('set', analyticsPageContext(win, previousHref));
}
