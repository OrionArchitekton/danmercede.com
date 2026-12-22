import { SITE_ORIGIN } from '../siteOrigin';
import { analyticsReferrer, redactReferrerForAnalytics, trackEvent, type GaDebugTarget } from './gaConfig';
import { carriesPersonalData, emittedForCheck, looksLikePhone } from './personalData';
import { readReferrer, REDACTED_REFERRER } from './referrerPolicy';
import { CASE_STUDIES } from '../constants';
import { DIAGRAMS_META, GUIDES_META, NOTES_SEO, THOUGHTS_META } from '../constants.meta.generated';
import { findWorkShowcaseSummary } from '../worksShowcaseIndex';
import { WORKSHOP_PAGES } from '../workshopData';

// cta_click: one GA4 event per click on a link that leads to an inquiry path, so the
// site can see which page and which button send visitors to /connect, /speaking,
// Orion Intelligence Agency, or email. These are click intents, not sent emails or
// booked work. Measurement only: the event carries the destination kind, the
// destination path (no query, no fragment; email is just "mailto"), the page region,
// the site's own link label, the source page as a known route (no query string;
// an unknown path is bucketed; the trailing slash matches page_view), and a cleaned referrer (a known route for this site,
// the origin only for any other site, a fixed value when the hostname matches a
// recognized pattern of personal data or cannot be read, none when there is no
// referrer). An email address the shared detector recognizes is not sent.

export type CtaKind = 'connect' | 'speaking' | 'oia' | 'oia_reference' | 'email' | 'newsletter';
export interface CtaDestination { kind: CtaKind; destination: string }

const SITE_HOST = new URL(SITE_ORIGIN).hostname.replace(/^www\./, '');
const OIA_HOST = 'orionintelligenceagency.com';
// OIA pages that are inquiry paths. Any other OIA link (the venture home link), and
// any OIA link marked data-cta-kind="reference" (evidence and source links on /proof,
// one of which cites the OIA contact page), is kind oia_reference, so a funnel can
// separate them.
const OIA_CONVERSION_PATHS = new Set(['/readiness-scan', '/ai-reliability', '/contact', '/partners']);
const OIA_REFERENCE: CtaDestination = { kind: 'oia_reference', destination: `${OIA_HOST}/other` };
// The email signup form's action (Buttondown's hosted embed-subscribe endpoint). Its
// submit is a newsletter intent; the list name is never echoed.
const BUTTONDOWN_HOST = 'buttondown.com';
const BUTTONDOWN_SUBSCRIBE: CtaDestination = { kind: 'newsletter', destination: `${BUTTONDOWN_HOST}/embed-subscribe` };
const INTERNAL_CTA_PATHS: Record<string, CtaKind> = { '/connect': 'connect', '/speaking': 'speaking' };
const MAX_LABEL = 80;
const LOCATION_RE = /^[a-z0-9_]{1,40}$/;

const hostIs = (host: string, base: string) => host === base || host.endsWith(`.${base}`);

// A relative href resolves against the page it sits on (pageHref), the way the
// browser navigates; a same-page fragment is never a CTA.
export function classifyCtaHref(href: string, pageHref: string = SITE_ORIGIN): CtaDestination | null {
  const raw = (href ?? '').trim();
  if (!raw || raw.startsWith('#')) return null;
  if (/^mailto:/i.test(raw)) return { kind: 'email', destination: 'mailto' };
  let url: URL;
  let page: URL;
  try { page = new URL(pageHref, SITE_ORIGIN); url = new URL(raw, page); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (hostIs(host, SITE_HOST) || url.host === page.host) {
    const kind = INTERNAL_CTA_PATHS[path];
    return kind ? { kind, destination: path } : null;
  }
  if (host === BUTTONDOWN_HOST && /^\/api\/emails\/embed-subscribe\/[^/]+$/.test(path)) return BUTTONDOWN_SUBSCRIBE;
  if (hostIs(host, OIA_HOST)) {
    if (OIA_CONVERSION_PATHS.has(path)) return { kind: 'oia', destination: `${OIA_HOST}${path}` };
    // Reference paths are bucketed, never echoed, so no free-form path segment is sent.
    return path === '/' ? { kind: 'oia_reference', destination: `${OIA_HOST}/` } : OIA_REFERENCE;
  }
  return null;
}

function cleanLabel(raw: string | null | undefined, kind: CtaKind): string {
  const text = (raw ?? '').replace(/\s+/g, ' ').trim();
  // A label that is (or decodes to) an email address, such as the /connect direct
  // email link, or a phone number is not sent when the shared detector recognizes it.
  // The label as sent is checked too, like a URL path: an escape can swallow the separator
  // between digit groups (415%555%0132 decodes to 415U5\x0132, but is sent as written).
  const sent = text.slice(0, MAX_LABEL);
  if (carriesPersonalData(text) || looksLikePhone(emittedForCheck(sent))) return kind === 'email' ? 'email address' : kind;
  return sent || kind;
}

// The source page the event carries: a known route, or a published slug under a
// known section, never a visitor-typed value. The 404 shell renders any path and
// campaign tags are visitor-controlled, so no query string is sent and an unknown
// path becomes /other (or /<section>/other).
const STATIC_ROUTES = new Set(['/', '/about', '/ecosystem', '/proof', '/thoughts', '/works', '/guides', '/diagrams',
  '/notes', '/speaking', '/connect', '/roles', '/legal', '/privacy', '/imprint']);
// A Map, not an object: a visitor-typed segment such as "constructor" must never
// resolve to an inherited property.
let sectionSlugs: Map<string, Set<string>> | null = null;
function slugsFor(section: string): Set<string> | undefined {
  sectionSlugs ??= new Map([
    ['thoughts', new Set(THOUGHTS_META.map((t) => t.slug))],
    ['guides', new Set(GUIDES_META.map((g) => g.slug))],
    ['diagrams', new Set(DIAGRAMS_META.map((d) => d.slug))],
    ['notes', new Set(NOTES_SEO.map((n) => n.slug))],
    ['case-studies', new Set(CASE_STUDIES.map((c) => c.slug))],
    ['workshops', new Set(WORKSHOP_PAGES.map((w) => w.slug))],
  ]);
  return sectionSlugs.get(section);
}

export function routeForAnalytics(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (STATIC_ROUTES.has(path)) return path;
  const [, section = '', slug = '', ...rest] = path.split('/');
  // A works slug counts only when it has a published page: the router's own lookup
  // (WorkDetailPage), which normalizes case. A slug listed in WORKS with no page is
  // the 404 shell. Only /works/:slug/* renders the published page for a deeper
  // path (its sub-path is not sent).
  if (section === 'works') {
    const work = findWorkShowcaseSummary(slug);
    return work ? `/works/${work.slug}` : '/works/other';
  }
  const slugs = slugsFor(section);
  if (!slugs) return '/other';
  // Anywhere else an extra segment is the 404 shell.
  if (rest.length > 0) return `/${section}/other`;
  return slugs.has(slug) ? `/${section}/${slug}` : `/${section}/other`;
}

// page_view sends the browser pathname as it is, so the cleaned route keeps the
// page's own trailing slashes (/works/proctor/ stays /works/proctor/) and both
// events name a page the same way. Only slashes are kept, never a typed segment.
// The slashes are kept only when the cleaned route is the page's own path: a bucket
// (/other, /<section>/other), a work whose sub-path was dropped, or a case-folded
// slug never equals a page_view path, so each stays one value.
function safePageLocation(pageHref: string): string {
  let pathname = '/';
  try { pathname = new URL(pageHref, SITE_ORIGIN).pathname; } catch { return `${SITE_ORIGIN}/other`; }
  const route = routeForAnalytics(pathname);
  const ownPath = (pathname.replace(/\/+$/, '') || '/') === route;
  if (!ownPath || route === '/other' || route.endsWith('/other')) return `${SITE_ORIGIN}${route}`;
  const trailing = /\/+$/.exec(pathname)?.[0] ?? '';
  return `${SITE_ORIGIN}${`${route === '/' ? '' : route}${trailing}` || '/'}`;
}

// GA4 fills page_referrer from document.referrer, which can hold a same-site URL
// with a visitor-typed path or query. This site becomes a known route; any other
// site becomes its origin only. The whole referrer is judged before it is cut down, by
// the same function as the page context, so both events redact the same referrers.
function safeReferrer(referrer: string | null | undefined): string | undefined {
  const cleaned = redactReferrerForAnalytics(referrer ?? '');
  if (cleaned === undefined || cleaned === REDACTED_REFERRER) return cleaned;
  const read = readReferrer(referrer);
  if (read.kind !== 'web') return cleaned;
  const { url } = read;
  if (hostIs(url.hostname.toLowerCase(), SITE_HOST)) return `${SITE_ORIGIN}${routeForAnalytics(url.pathname)}`;
  return `${url.origin}/`;
}

export function ctaClickParams(input: { href: string; label?: string | null; location?: string | null; pageHref: string; reference?: boolean; referrer?: string | null }) {
  let dest = classifyCtaHref(input.href, input.pageHref);
  if (!dest) return null;
  if (input.reference && dest.kind === 'oia') dest = OIA_REFERENCE;
  const referrer = safeReferrer(input.referrer);
  const location = (input.location ?? '').trim();
  return {
    cta_kind: dest.kind,
    cta_destination: dest.destination,
    cta_location: LOCATION_RE.test(location) ? location : 'content',
    cta_label: cleanLabel(input.label, dest.kind),
    page_location: safePageLocation(input.pageHref),
    ...(referrer ? { page_referrer: referrer } : {}),
  };
}

// Region: the nearest data-cta-location wins, else the page landmark.
function ctaLocation(anchor: Element): string {
  const tagged = anchor.closest('[data-cta-location]')?.getAttribute('data-cta-location');
  if (tagged) return tagged;
  if (anchor.closest('footer')) return 'footer';
  if (anchor.closest('header, nav')) return 'nav';
  return 'content';
}

export function ctaClickFromAnchor(anchor: Element, pageHref: string, referrer?: string | null) {
  return ctaClickParams({
    referrer,
    reference: anchor.closest('[data-cta-kind="reference"]') !== null,
    href: anchor.getAttribute('href') ?? '',
    label: anchor.getAttribute('data-cta-label') ?? anchor.getAttribute('aria-label') ?? anchor.textContent,
    location: ctaLocation(anchor),
    pageHref,
  });
}

type CtaWindow = Pick<Window, 'document' | 'location'> & { gtag?: (...args: unknown[]) => void } & GaDebugTarget;

// One delegated listener for the whole site. Capture phase, so it runs before a
// client-side Link consumes the click; keyboard activation also dispatches click.
// Sends nothing without gtag (dev, preview, unconfigured). Returns the remover.
export function installCtaClickTracking(win: CtaWindow): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented) return;
    // Primary click (also keyboard activation) or a middle-click that opens a new tab.
    if (event.type === 'click' ? event.button !== 0 : event.button !== 1) return;
    const target = event.target as { closest?: (s: string) => Element | null } | null;
    const anchor = typeof target?.closest === 'function' ? target.closest('a[href]') : null;
    if (!anchor) return;
    // The in-app referrer the page context set (the previous in-app page after a
    // client-side navigation), else document.referrer.
    const params = ctaClickFromAnchor(anchor, win.location.href, analyticsReferrer(win));
    if (params) trackEvent(win, 'cta_click', params);
  };
  win.document.addEventListener('click', onClick, true);
  win.document.addEventListener('auxclick', onClick, true);
  return () => {
    win.document.removeEventListener('click', onClick, true);
    win.document.removeEventListener('auxclick', onClick, true);
  };
}
