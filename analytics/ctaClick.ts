import { SITE_ORIGIN } from '../siteOrigin';
import { redactUrlForAnalytics, trackEvent, type GaDebugTarget } from './gaConfig';

// cta_click: one GA4 event per click on a link that leads to an inquiry path, so the
// site can see which page and which button send visitors to /connect, /speaking,
// Orion Intelligence Agency, email, or a booking page. These are click intents, not
// sent emails or booked work. Measurement only: the event carries the destination
// kind, the destination path (no query, no fragment; email is just "mailto"), the
// page region, the site's own link label, and the redacted page address. It never
// carries an email address.

export type CtaKind = 'connect' | 'speaking' | 'oia' | 'oia_reference' | 'email' | 'booking';
export interface CtaDestination { kind: CtaKind; destination: string }

const SITE_HOST = new URL(SITE_ORIGIN).hostname.replace(/^www\./, '');
const OIA_HOST = 'orionintelligenceagency.com';
// OIA pages that are inquiry paths. Any other OIA link (evidence and source links on
// /proof, the venture home link) is kind oia_reference, so a funnel can separate them.
const OIA_CONVERSION_PATHS = new Set(['/readiness-scan', '/ai-reliability', '/contact', '/partners']);
const BOOKING_HOSTS = ['calendly.com', 'cal.com', 'tidycal.com', 'savvycal.com'];
const INTERNAL_CTA_PATHS: Record<string, CtaKind> = { '/connect': 'connect', '/speaking': 'speaking' };
const MAX_LABEL = 80;
const LOCATION_RE = /^[a-z0-9_]{1,40}$/;

const hostIs = (host: string, base: string) => host === base || host.endsWith(`.${base}`);

export function classifyCtaHref(href: string): CtaDestination | null {
  const raw = (href ?? '').trim();
  if (!raw || raw.startsWith('#')) return null;
  if (/^mailto:/i.test(raw)) return { kind: 'email', destination: 'mailto' };
  let url: URL;
  try { url = new URL(raw, SITE_ORIGIN); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (hostIs(host, SITE_HOST)) {
    const kind = INTERNAL_CTA_PATHS[path];
    return kind ? { kind, destination: path } : null;
  }
  if (hostIs(host, OIA_HOST)) {
    if (OIA_CONVERSION_PATHS.has(path)) return { kind: 'oia', destination: `${OIA_HOST}${path}` };
    // Reference paths are bucketed, never echoed, so no free-form path segment is sent.
    return { kind: 'oia_reference', destination: `${OIA_HOST}${path === '/' ? '/' : '/other'}` };
  }
  const booking = BOOKING_HOSTS.find((b) => hostIs(host, b));
  return booking ? { kind: 'booking', destination: booking } : null;
}

function cleanLabel(raw: string | null | undefined, kind: CtaKind): string {
  const text = (raw ?? '').replace(/\s+/g, ' ').trim();
  // A label that is an email address (the /connect direct email link) is never sent.
  if (text.includes('@')) return kind === 'email' ? 'email address' : kind;
  return text ? text.slice(0, MAX_LABEL) : kind;
}

// Fully decode a value (catches double-encoded %2540) and test for an address.
function carriesEmail(value: string): boolean {
  let v = value;
  for (let i = 0; i < 3; i += 1) {
    if (v.includes('@')) return true;
    try { const next = decodeURIComponent(v); if (next === v) break; v = next; } catch { return true; }
  }
  return v.includes('@');
}

// The page address the event carries: the existing page_view redaction, plus no
// path or campaign value that decodes to an email address (the 404 shell renders
// any path, and campaign tags are visitor-controlled).
function safePageLocation(pageHref: string): string {
  const url = new URL(redactUrlForAnalytics(pageHref), SITE_ORIGIN);
  if (carriesEmail(url.pathname)) url.pathname = '/';
  const kept = new URLSearchParams();
  url.searchParams.forEach((value, key) => { if (!carriesEmail(value)) kept.append(key, value); });
  const query = kept.toString();
  return `${url.origin}${url.pathname}${query ? `?${query}` : ''}`;
}

export function ctaClickParams(input: { href: string; label?: string | null; location?: string | null; pageHref: string }) {
  const dest = classifyCtaHref(input.href);
  if (!dest) return null;
  const location = (input.location ?? '').trim();
  return {
    cta_kind: dest.kind,
    cta_destination: dest.destination,
    cta_location: LOCATION_RE.test(location) ? location : 'content',
    cta_label: cleanLabel(input.label, dest.kind),
    page_location: safePageLocation(input.pageHref),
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

export function ctaClickFromAnchor(anchor: Element, pageHref: string) {
  return ctaClickParams({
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
    const params = ctaClickFromAnchor(anchor, win.location.href);
    if (params) trackEvent(win, 'cta_click', params);
  };
  win.document.addEventListener('click', onClick, true);
  win.document.addEventListener('auxclick', onClick, true);
  return () => {
    win.document.removeEventListener('click', onClick, true);
    win.document.removeEventListener('auxclick', onClick, true);
  };
}
