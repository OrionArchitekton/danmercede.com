import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  resolveGaConfig,
  resolveGaDebugMode,
  createGtag,
  redactUrlForAnalytics,
  redactEventUrl,
  trackEvent,
  setAnalyticsPageContext,
  type GaRuntimeConfig,
} from '../analytics/gaConfig';
import { guideNextStep } from '../analytics/guideJourney';
import { installCtaClickTracking } from '../analytics/ctaClick';

const VercelAnalytics = (_props: { beforeSend?: typeof redactEventUrl }) => null;
const SpeedInsights = (_props: { beforeSend?: typeof redactEventUrl }) => null;

// Resolved once from the build-time env. Null => GA is a no-op everywhere (dev,
// preview, or any deploy without VITE_GA_MEASUREMENT_ID). See analytics/gaConfig.
const gaConfig = resolveGaConfig(import.meta.env.VITE_GA_MEASUREMENT_ID);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let gtagLoaded = false;

// Idempotent: install the gtag stub + Consent Mode default + config and inject
// the loader <script> exactly once. The consent default is pushed BEFORE config
// so GA's very first hit already reflects the privacy posture (ad signals denied,
// analytics granted). anonymize_ip + send_page_view:false live in cfg.configParams.
function ensureGtagLoaded(cfg: GaRuntimeConfig): void {
  if (gtagLoaded || typeof window === 'undefined') return;
  gtagLoaded = true;

  // Canonical arguments-form stub: gtag.js ignores array-form dataLayer entries,
  // so commands must be pushed as `arguments` objects (see createGtag).
  const gtag = createGtag(window);
  window.gtag = gtag;

  const debugMode = resolveGaDebugMode(window);
  gtag('consent', 'default', cfg.consentDefaults);
  // Cleaned dl and dr for every hit, GA's automatic events included (issue 283).
  setAnalyticsPageContext(window);
  gtag('js', new Date());
  gtag('config', cfg.measurementId, debugMode ? { ...cfg.configParams, debug_mode: true } : cfg.configParams);

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.measurementId)}`;
  document.head.appendChild(script);
}

// Fires a GA4 page_view on initial mount and on every in-app navigation. Because
// the config sets send_page_view:false, this is the ONLY page_view source, so a
// react-router navigation is counted exactly once (no auto+manual double-count).
const GoogleAnalytics = () => {
  const { pathname, search } = useLocation();
  const analyticsPath = redactUrlForAnalytics(`${pathname}${search}`);
  // The page the visitor was on before this in-app route change (null on entry).
  const previousHref = useRef<string | null>(null);

  useEffect(() => {
    if (!gaConfig) return;
    ensureGtagLoaded(gaConfig);
    // Refresh the cleaned page context now, on the route change and before any hit
    // (automatic events included); the previous in-app page is the referrer.
    setAnalyticsPageContext(window, previousHref.current);
    previousHref.current = window.location.href;
    // Defer the send one frame: this <Analytics> effect runs BEFORE the routed
    // page's usePageMeta effect in the same commit (it is a sibling mounted
    // earlier in the tree), so document.title still holds the PREVIOUS route's
    // title here. requestAnimationFrame fires after the commit's effects flush,
    // once usePageMeta has set the new title — so page_path and page_title agree.
    const raf = requestAnimationFrame(() => {
      window.gtag?.('event', 'page_view', {
        page_path: analyticsPath,
        page_location: redactUrlForAnalytics(window.location.href),
        page_title: document.title,
        ...(resolveGaDebugMode(window) ? { debug_mode: true } : {}),
      });
    });
    return () => cancelAnimationFrame(raf);
    // Keyed on the raw path: two addresses that clean to the same value are still
    // two navigations, and each refreshes the referrer.
  }, [pathname, search]);

  useEffect(() => {
    if (!gaConfig || !pathname.startsWith('/guides/')) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[data-guide-next-step][href]') : null;
      if (!anchor) return;
      const step = guideNextStep(pathname, anchor.getAttribute('href') ?? '');
      if (step) trackEvent(window, 'guide_next_step', {
        ...step,
        page_location: redactUrlForAnalytics(window.location.href),
      });
    };
    // Capture before a client-side Link consumes the click. One listener per
    // current route, removed on navigation; native and keyboard clicks both work.
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [pathname]);

  // cta_click: one delegated listener for every link to /connect, /speaking, OIA,
  // email, or a booking page (analytics/ctaClick). Same gaConfig gate as page_view.
  useEffect(() => {
    if (!gaConfig) return;
    return installCtaClickTracking(window);
  }, []);

  return null;
};

// Single mount point for all site instrumentation. ALL of it — GA4 and the Vercel
// widgets — is gated on the production-only VITE_GA_MEASUREMENT_ID switch (via
// gaConfig), so dev and preview deploys mount nothing and emit nothing. The
// Vercel widgets are otherwise cookieless and per-environment.
const Analytics = () => {
  if (!gaConfig) return null;
  return (
    <>
      <GoogleAnalytics />
      <VercelAnalytics beforeSend={redactEventUrl} />
      <SpeedInsights beforeSend={redactEventUrl} />
    </>
  );
};

export default Analytics;
