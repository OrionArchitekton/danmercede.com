import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveGaConfig, createGtag, trackEvent } from '../analytics/gaConfig';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

// ---------------------------------------------------------------------------
// GA4 gating — the single decision point for whether analytics runs.
// Fail-safe by construction: anything that is not a well-formed GA4 id must
// produce a no-op (null), so dev/preview/unconfigured deploys emit nothing.
// ---------------------------------------------------------------------------

test('resolveGaConfig returns null for absent / empty / whitespace / malformed ids', () => {
  for (const bad of [undefined, null, '', '   ', 'UA-12345-1', 'G-', 'gtm-abc', 'G_ABC', 'random']) {
    assert.equal(resolveGaConfig(bad as string | undefined | null), null, `must no-op for: ${String(bad)}`);
  }
});

test('resolveGaConfig accepts a well-formed GA4 id and trims it', () => {
  const cfg = resolveGaConfig('  G-ABC1234XYZ  ');
  assert.ok(cfg, 'valid id must produce a config');
  assert.equal(cfg!.measurementId, 'G-ABC1234XYZ', 'id is trimmed');
});

test('GA runs in privacy-leaning Consent Mode v2: analytics granted, all ad signals denied', () => {
  const cfg = resolveGaConfig('G-TEST123')!;
  assert.equal(cfg.consentDefaults.analytics_storage, 'granted');
  assert.equal(cfg.consentDefaults.ad_storage, 'denied');
  assert.equal(cfg.consentDefaults.ad_user_data, 'denied');
  assert.equal(cfg.consentDefaults.ad_personalization, 'denied');
});

test('GA config anonymizes IP and disables auto page_view (SPA fires manually)', () => {
  const cfg = resolveGaConfig('G-TEST123')!;
  assert.equal(cfg.configParams.anonymize_ip, true);
  assert.equal(cfg.configParams.send_page_view, false);
});

// ---------------------------------------------------------------------------
// AEO — llms.txt (the personal sites currently serve none; business sites do).
// ---------------------------------------------------------------------------

test('public/llms.txt exists, identifies Dan, and points at the canonical origin + surfaces', () => {
  const txt = read('public/llms.txt');
  assert.match(txt, /^# Dan Mercede/, 'must begin with the H1 site name');
  assert.match(txt, /https:\/\/www\.danmercede\.com/, 'must advertise the canonical origin');
  for (const surface of ['/thoughts', '/guides', '/works']) {
    assert.ok(txt.includes(surface), `must point at the ${surface} surface`);
  }
});

// ---------------------------------------------------------------------------
// gtag stub — gtag.js processes ONLY `arguments` objects pushed to dataLayer.
// The array-form stub shipped first and silently sent ZERO hits (verified live:
// no /g/collect beacon, consent stuck at implicit). This locks the regression.
// ---------------------------------------------------------------------------

test('createGtag pushes arguments objects (NOT arrays) so gtag.js applies commands', () => {
  const w: { dataLayer?: unknown[] } = {};
  const gtag = createGtag(w);
  gtag('consent', 'default', { analytics_storage: 'granted' });
  gtag('config', 'G-TEST123', { send_page_view: false });

  assert.equal(w.dataLayer!.length, 2, 'each call pushes one dataLayer entry');
  const first = w.dataLayer![0] as IArguments;
  // The bug: an Array here means gtag.js ignores the command and sends no hits.
  assert.equal(Array.isArray(first), false, 'must NOT be a plain array (gtag.js ignores arrays)');
  assert.equal((first as unknown as { length: number }).length, 3, 'arguments preserves all args');
  assert.equal((first as unknown as Record<number, unknown>)[0], 'consent');
  assert.equal(
    (first as unknown as Record<number, { analytics_storage: string }>)[2].analytics_storage,
    'granted',
  );
});

test('createGtag initializes window.dataLayer and reuses an existing one', () => {
  const existing = [{ existing: true }] as unknown[];
  const pre = { dataLayer: existing };
  const gtag = createGtag(pre);
  gtag('js', 'x');
  assert.equal(pre.dataLayer, existing, 'must preserve the existing dataLayer instance');
  assert.equal(pre.dataLayer.length, 2, 'preserves a pre-existing dataLayer');
});

// ---------------------------------------------------------------------------
// trackEvent — the single event seam behind the /connect conversion links.
// Must forward to gtag as an 'event' command and be a NO-OP without gtag, so it
// is safe to wire unconditionally (dev/preview/unconfigured emit nothing).
// ---------------------------------------------------------------------------

test('trackEvent forwards to gtag as an event command with params', () => {
  const calls: unknown[][] = [];
  const target = { gtag: (...args: unknown[]) => { calls.push(args); } };
  trackEvent(target, 'generate_lead', { method: 'email' });
  assert.deepEqual(calls, [['event', 'generate_lead', { method: 'email' }]]);
});

test('trackEvent defaults params to an empty object', () => {
  const calls: unknown[][] = [];
  trackEvent({ gtag: (...a: unknown[]) => { calls.push(a); } }, 'connect_click');
  assert.deepEqual(calls, [['event', 'connect_click', {}]]);
});

test('trackEvent is a no-op when gtag is absent or the target is null/undefined', () => {
  assert.doesNotThrow(() => trackEvent({}, 'generate_lead', { method: 'email' }));
  assert.doesNotThrow(() => trackEvent(null, 'generate_lead', { method: 'email' }));
  assert.doesNotThrow(() => trackEvent(undefined, 'connect_click'));
});

test('the /connect page wires the lead conversion events (regression guard)', () => {
  const app = read('App.tsx');
  // Tolerant of quote style + spacing so a Prettier/ESLint reformat cannot false-fail.
  assert.match(app, /trackEvent\(\s*window\s*,\s*['"]generate_lead['"]/, 'email link must fire generate_lead');
  assert.match(app, /trackEvent\(\s*window\s*,\s*['"]connect_click['"]/, 'linkedin link must fire connect_click');
});

// 2026-09-29 review: page_view carried the full URL, so an email address or token in
// a link's query string would reach Google Analytics. Only campaign tags survive.
test('redactUrlForAnalytics keeps campaign tags and drops every other query value and the fragment', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  assert.equal(
    redactUrlForAnalytics('https://www.danmercede.com/about?email=a%40b.com&utm_source=li&token=xyz&utm_campaign=ed11#top'),
    'https://www.danmercede.com/about?utm_source=li&utm_campaign=ed11',
  );
  assert.equal(redactUrlForAnalytics('https://www.danmercede.com/works?q=secret'), 'https://www.danmercede.com/works');
  assert.equal(redactUrlForAnalytics('/thoughts?utm_medium=email&ref=x'), '/thoughts?utm_medium=email');
  assert.equal(redactUrlForAnalytics('/'), '/');
});

// 2026-09-29 final review: campaign tags are free text, so a crafted link could put an
// email address in utm_content and it would reach Google Analytics as a "campaign tag".
test('redactUrlForAnalytics drops a campaign value that carries an email address', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  assert.equal(
    redactUrlForAnalytics('https://www.danmercede.com/about?utm_source=li&utm_content=alice%40example.com'),
    'https://www.danmercede.com/about?utm_source=li',
  );
  assert.equal(redactUrlForAnalytics('/?utm_term=a@b.co'), '/');
});

// Issue 283 (owner decision 2026-12-05, closing 282): utm values stay in page_view and
// GA's automatic events, but a value that looks like a phone number or an email
// address, in any percent-encoded or repeatedly encoded form, is dropped first.
test('redactUrlForAnalytics drops a utm value that looks like a phone number', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  for (const phone of ['555-0100', '5550100', '(555)%20010-0199', '%2B1%20555.010.0199', '555%252D0100', '555%25252D0100']) {
    assert.equal(redactUrlForAnalytics(`https://www.danmercede.com/about?utm_source=li&utm_content=${phone}`),
      'https://www.danmercede.com/about?utm_source=li', phone);
  }
  assert.equal(redactUrlForAnalytics('/?utm_term=call+555+0100'), '/');
});

test('redactUrlForAnalytics drops a utm value that carries an email address in any encoded form', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  for (const email of ['alex%40example.com', 'alex%2540example.com', 'alex%252540example.com', 'alex%EF%BC%A0example.com']) {
    assert.equal(redactUrlForAnalytics(`/guides?utm_medium=email&utm_source=${email}`), '/guides?utm_medium=email', email);
  }
});

test('redactUrlForAnalytics fails closed when a utm value is still changing at the decode limit', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  // Nine decode steps to plain text: still changing after the limit, so dropped.
  let deep = 'spring%20sale';
  for (let i = 0; i < 8; i += 1) deep = encodeURIComponent(deep);
  assert.equal(redactUrlForAnalytics(`/?utm_source=li&utm_content=${deep}`), '/?utm_source=li');
  // A value that cannot be decoded is dropped too.
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_content=%25E0%25A4%25A'), '/?utm_source=li');
  // A stray % that is not an escape is ordinary text.
  assert.equal(redactUrlForAnalytics('/?utm_content=100%25'), '/?utm_content=100%25');
});

test('redactUrlForAnalytics passes every clean utm value through unchanged', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  const clean = { utm_source: 'linkedin', utm_medium: 'social', utm_campaign: 'ed11-launch_2026', utm_content: 'hero cta v2', utm_term: 'ai governance 100%' };
  const out = new URL(redactUrlForAnalytics(`https://www.danmercede.com/works/?${new URLSearchParams(clean)}&ref=x`));
  assert.equal(out.pathname, '/works/');
  assert.deepEqual(Object.fromEntries(out.searchParams), clean);
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_campaign=ed11'), '/?utm_source=li&utm_campaign=ed11');
});

test('one personal-data detector is shared by redactUrlForAnalytics and the cta_click cleaner', async () => {
  const { carriesPersonalData } = await import('../analytics/personalData');
  for (const v of ['alex@example.com', 'alex%2540example.com', '555-0100', '(555) 010-0199']) assert.equal(carriesPersonalData(v), true, v);
  for (const v of ['linkedin', 'ed11', 'q4-2026', 'Contact Dan', '100%']) assert.equal(carriesPersonalData(v), false, v);
  for (const rel of ['analytics/gaConfig.ts', 'analytics/ctaClick.ts']) {
    assert.match(read(rel), /import \{[^}]*\bcarriesPersonalData\b[^}]*\} from '\.\/personalData'/, rel);
  }
  assert.doesNotMatch(read('analytics/ctaClick.ts'), /function carriesEmail/);
  const { ctaClickParams } = await import('../analytics/ctaClick');
  const label = (l: string) => ctaClickParams({ href: '/connect', label: l, location: 'nav', pageHref: 'https://www.danmercede.com/' })!.cta_label;
  assert.equal(label('Call 555-0100'), 'connect');
  assert.equal(label('alex%2540example.com'), 'connect');
});

// Issue 283: GA fills dl and dr on page_view and on its automatic click and scroll
// events from the page context, so the cleaned location and referrer are set
// globally (gtag set) before config and again on every in-app navigation.
test('analyticsPageContext cleans the page location and referrer, keeping clean utm values', async () => {
  const { analyticsPageContext, setAnalyticsPageContext } = await import('../analytics/gaConfig');
  const win = (href: string, referrer: string) => ({ location: { href }, document: { referrer } });
  assert.deepEqual(
    analyticsPageContext(win('https://www.danmercede.com/works/?utm_source=li&utm_content=555-0100#x',
      'https://news.example/item?id=7&utm_campaign=ed11&utm_term=alex%2540example.com')),
    { page_location: 'https://www.danmercede.com/works/?utm_source=li', page_referrer: 'https://news.example/item?utm_campaign=ed11' },
  );
  assert.deepEqual(analyticsPageContext(win('https://www.danmercede.com/', '')), { page_location: 'https://www.danmercede.com/' });
  assert.deepEqual(analyticsPageContext(win('https://www.danmercede.com/', 'not a url')), { page_location: 'https://www.danmercede.com/' });
  assert.deepEqual(analyticsPageContext(win('https://www.danmercede.com/', 'android-app://com.example.app/path?phone=5550100')),
    { page_location: 'https://www.danmercede.com/', page_referrer: 'android-app://com.example.app/' });
  const calls: unknown[][] = [];
  setAnalyticsPageContext({ ...win('https://www.danmercede.com/?utm_term=5550100', ''), gtag: (...a: unknown[]) => { calls.push(a); } });
  assert.deepEqual(calls, [['set', { page_location: 'https://www.danmercede.com/' }]]);
  assert.doesNotThrow(() => setAnalyticsPageContext({ ...win('https://www.danmercede.com/', '') }));
});

test('Analytics.tsx sets the cleaned page context before config and before every page_view', () => {
  const src = read('components/Analytics.tsx');
  const set = src.indexOf('setAnalyticsPageContext(window)');
  assert.ok(set > 0 && set < src.indexOf("gtag('config'"), 'page context is set before the config call');
  const raf = src.slice(src.indexOf('requestAnimationFrame'));
  assert.ok(raf.indexOf('setAnalyticsPageContext(window)') >= 0
    && raf.indexOf('setAnalyticsPageContext(window)') < raf.indexOf("'page_view'"), 'page context is refreshed before each page_view');
});

// 2026-09-29 final review: the policy says every other query value is removed before
// it is sent, so the Vercel tools must send the same redacted URL that GA gets.
test('the Vercel tools send only redacted URLs', async () => {
  const { redactEventUrl } = await import('../analytics/gaConfig');
  assert.deepEqual(
    redactEventUrl({ type: 'pageview', url: 'https://www.danmercede.com/about?email=a%40b.com&utm_source=li' }),
    { type: 'pageview', url: 'https://www.danmercede.com/about?utm_source=li' },
  );
  const src = readFileSync(new URL('../components/Analytics.tsx', import.meta.url), 'utf8');
  assert.match(src, /<VercelAnalytics\s+beforeSend=\{redactEventUrl\}\s*\/>/);
  assert.match(src, /<SpeedInsights\s+beforeSend=\{redactEventUrl\}\s*\/>/);
});

test('the page_view hit sends only redacted URLs', () => {
  const src = readFileSync(new URL('../components/Analytics.tsx', import.meta.url), 'utf8');
  assert.match(src, /const analyticsPath = redactUrlForAnalytics\(`\$\{pathname\}\$\{search\}`\)/);
  assert.match(src, /page_path: analyticsPath/);
  assert.match(src, /page_location: redactUrlForAnalytics\(window\.location\.href\)/);
});

// DISTRIBUTION-001: test/preview/webdriver traffic must carry debug_mode: true so
// GA4 excludes automated checks and preview clicks from production conversion KPIs,
// while production hosts (including primary .vercel.app aliases and shared ?debug_mode links) stay clean.
test('resolveGaDebugMode detects test/preview/webdriver traffic and leaves prod clean', async () => {
  const { resolveGaDebugMode } = await import('../analytics/gaConfig');
  assert.equal(resolveGaDebugMode({ location: { hostname: 'www.danmercede.com', search: '' }, navigator: { webdriver: false } }), false);
  assert.equal(resolveGaDebugMode({ location: { hostname: 'danmercede-com.vercel.app', search: '' } }), false);
  assert.equal(resolveGaDebugMode({ location: { hostname: 'localhost', search: '' } }), true);
  assert.equal(resolveGaDebugMode({ location: { hostname: '127.0.0.1', search: '' } }), true);
  assert.equal(resolveGaDebugMode({ location: { hostname: 'danmercede-preview.vercel.app', search: '' } }), true);
  assert.equal(
    resolveGaDebugMode({ location: { hostname: 'danmercede-com-git-feat-dan-mercedes-projects.vercel.app', search: '' } }),
    true,
  );
  assert.equal(resolveGaDebugMode({ location: { hostname: 'www.danmercede.com', search: '?ga_debug=1' } }), false);
  assert.equal(resolveGaDebugMode({ location: { hostname: 'danmercede-com.vercel.app', search: '?debug_mode=1' } }), false);
  assert.equal(resolveGaDebugMode({ location: { hostname: 'staging.example.test', search: '?ga_debug=1' } }), true);
  assert.equal(resolveGaDebugMode({ location: { hostname: 'www.danmercede.com', search: '?debug_mode=1' }, navigator: { webdriver: true } }), true);

  const calls: unknown[][] = [];
  trackEvent(
    {
      gtag: (...args: unknown[]) => { calls.push(args); },
      location: { hostname: 'preview.vercel.app', search: '' },
      navigator: { webdriver: true },
    } as unknown as { gtag?: (...args: unknown[]) => void },
    'gate_simulator_run',
    { scenario: 'proctor', outcome_mode: 'clean' },
  );
  assert.deepEqual(calls, [['event', 'gate_simulator_run', { scenario: 'proctor', outcome_mode: 'clean', debug_mode: true }]]);
});
