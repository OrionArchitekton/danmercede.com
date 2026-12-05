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

// ---------------------------------------------------------------------------
// Cloudflare Web Analytics beacon: OFF unless VITE_CF_BEACON_TOKEN is a 32-hex
// token, then loaded once, on danmercede.com hosts only, never for debug traffic.
// ---------------------------------------------------------------------------

// A synthetic token built at runtime (32 hex chars); not a real beacon token.
const SYNTHETIC_BEACON_ID = '0123456789abcdef'.repeat(2);

function fakeBeaconWindow(hostname: string, opts: { webdriver?: boolean; search?: string } = {}) {
  const appended: { defer: boolean; src: string; attrs: Record<string, string> }[] = [];
  const document = {
    head: { appendChild: (node: unknown) => { appended.push(node as (typeof appended)[number]); return node; } },
    createElement: (_tag: 'script') => {
      const el = { defer: false, src: '', attrs: {} as Record<string, string>, setAttribute(n: string, v: string) { el.attrs[n] = v; } };
      return el;
    },
    querySelector: (sel: string) => appended.find((el) => sel === `script[src="${el.src}"]`) ?? null,
  };
  return { appended, win: { document, location: { hostname, search: opts.search ?? '' }, navigator: { webdriver: opts.webdriver ?? false } } };
}

test('resolveCfBeaconToken: unset, blank and malformed tokens resolve to null (no-op)', async () => {
  const { resolveCfBeaconToken } = await import('../analytics/cfBeacon');
  for (const bad of [
    undefined, null, '', '   ', 'abc', 'G-ABC1234XYZ',
    'a'.repeat(31), // too short
    `${SYNTHETIC_BEACON_ID}0`, // 33 chars
    `${SYNTHETIC_BEACON_ID.slice(0, 31)}g`, // non-hex
    JSON.stringify({ token: SYNTHETIC_BEACON_ID }),
  ]) {
    assert.equal(resolveCfBeaconToken(bad as string | undefined | null), null, `must no-op for: ${String(bad)}`);
  }
  assert.equal(resolveCfBeaconToken(`  ${SYNTHETIC_BEACON_ID.toUpperCase()}  `), SYNTHETIC_BEACON_ID, 'valid token is trimmed and lowercased');
});

test('ensureCfBeacon: with the flag unset or malformed, no beacon script tag is added, even on production', async () => {
  const { ensureCfBeacon, resolveCfBeaconToken } = await import('../analytics/cfBeacon');
  for (const raw of [undefined, '', 'not-a-token']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com');
    assert.equal(ensureCfBeacon(win, resolveCfBeaconToken(raw)), false);
    assert.equal(appended.length, 0);
  }
});

test('ensureCfBeacon: with the flag set, one beacon script tag carries the token (spa:true) on production hosts', async () => {
  const { ensureCfBeacon, CF_BEACON_SRC } = await import('../analytics/cfBeacon');
  assert.equal(CF_BEACON_SRC, 'https://static.cloudflareinsights.com/beacon.min.js');
  for (const host of ['www.danmercede.com', 'danmercede.com', 'WWW.DANMERCEDE.COM.']) {
    const { appended, win } = fakeBeaconWindow(host);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads on ${host}`);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, 'a second call does not inject again');
    assert.equal(appended.length, 1, `exactly one beacon script on ${host}`);
    assert.equal(appended[0].src, CF_BEACON_SRC);
    assert.equal(appended[0].defer, true);
    assert.deepEqual(JSON.parse(appended[0].attrs['data-cf-beacon']), { token: SYNTHETIC_BEACON_ID, spa: true });
  }
});

test('ensureCfBeacon: preview, localhost, other hosts and WebDriver load nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const host of [
    'localhost', '127.0.0.1', '[::1]', 'dev.local',
    'danmercede-com-git-feat-dan-mercedes-projects.vercel.app',
    'danmercede-preview.vercel.app',
    'someone-fork.vercel.app', // unlisted .vercel.app: GA treats it as prod, the beacon must not
    // Production hosts outside the token's registered apex: Cloudflare would reject
    // their hits (hostname postfix match), so the beacon stays off there.
    'danmercede-com.vercel.app', 'www.danmercede.online', 'danmercede.online',
    'notdanmercede.com', 'danmercede.com.evil.test',
    'staging.example.test', '',
  ]) {
    const { appended, win } = fakeBeaconWindow(host);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load on "${host}"`);
    assert.equal(appended.length, 0);
  }
  const { appended, win } = fakeBeaconWindow('www.danmercede.com', { webdriver: true });
  assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, 'WebDriver sessions on production load nothing');
  assert.equal(appended.length, 0);
  assert.equal(ensureCfBeacon(null, SYNTHETIC_BEACON_ID), false, 'no window (build-time render) is a no-op');
});

test('Analytics.tsx gates the beacon on VITE_CF_BEACON_TOKEN and loads it from an effect, not during render', () => {
  const src = read('components/Analytics.tsx');
  assert.match(src, /resolveCfBeaconToken\(import\.meta\.env\.VITE_CF_BEACON_TOKEN\)/);
  assert.match(src, /useEffect\(\(\) => \{\s*ensureCfBeacon\(window, cfBeaconToken\);\s*\}, \[\]\)/);
  assert.match(src, /cfBeaconToken \? <CloudflareWebAnalytics \/> : null/);
  assert.doesNotMatch(src, /cloudflareinsights/, 'the beacon URL lives only in analytics/cfBeacon.ts');
  // GA4 and cta_click keep their own gate, unchanged.
  assert.match(src, /const gaConfig = resolveGaConfig\(import\.meta\.env\.VITE_GA_MEASUREMENT_ID\)/);
  assert.match(src, /if \(!gaConfig\) return;\s*return installCtaClickTracking\(window\);/);
});

// Every page CSP must allow the beacon script and its reporting endpoint, and
// nothing else from Cloudflare: script from static.cloudflareinsights.com,
// beacons to cloudflareinsights.com (the /cdn-cgi/rum endpoint).
test('page CSPs allow exactly the Cloudflare beacon script host and report host', () => {
  const cfg = JSON.parse(read('vercel.json')) as { headers?: { source: string; headers: { key: string; value: string }[] }[] };
  let pageCsps = 0;
  for (const rule of cfg.headers ?? []) {
    for (const h of rule.headers) {
      if (h.key.toLowerCase() !== 'content-security-policy') continue;
      if (/\bsandbox\b/.test(h.value)) {
        // Sandboxed asset responses (SVGs) are not pages; they must stay closed.
        assert.doesNotMatch(h.value, /cloudflareinsights/, `${rule.source}: sandboxed asset CSP must not change`);
        continue;
      }
      pageCsps += 1;
      const parsed = h.value.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
        const [name, ...sources] = d.split(/\s+/);
        return [name.toLowerCase(), sources] as const;
      });
      // Browsers honor only the first occurrence of a directive, so a duplicate
      // could hide a restrictive script-src or connect-src behind a later one.
      const names = parsed.map(([name]) => name);
      assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], `${rule.source}: duplicate CSP directives`);
      const directives = new Map(parsed);
      const cfSources = (name: string) => (directives.get(name) ?? []).filter((s) => /cloudflareinsights/.test(s));
      assert.deepEqual(cfSources('script-src'), ['https://static.cloudflareinsights.com'], `${rule.source}: script-src`);
      assert.deepEqual(cfSources('connect-src'), ['https://cloudflareinsights.com'], `${rule.source}: connect-src`);
      for (const [name] of directives) {
        if (name === 'script-src' || name === 'connect-src') continue;
        assert.deepEqual(cfSources(name), [], `${rule.source}: ${name} must not name Cloudflare`);
      }
      // GA4 hosts stay exactly as they were.
      assert.ok((directives.get('script-src') ?? []).includes('https://www.googletagmanager.com'), `${rule.source}: GA script`);
      for (const ga of ['https://www.google-analytics.com', 'https://analytics.google.com', 'https://region1.google-analytics.com']) {
        assert.ok((directives.get('connect-src') ?? []).includes(ga), `${rule.source}: GA connect ${ga}`);
      }
    }
  }
  assert.equal(pageCsps, 7, 'expected the seven page CSP rules (positive control)');
});

test('ensureCfBeacon: a malformed token passed directly never loads the beacon', async () => {
  const { ensureCfBeacon, shouldLoadCfBeacon } = await import('../analytics/cfBeacon');
  for (const bad of ['not-a-token', 'a'.repeat(31), `${SYNTHETIC_BEACON_ID}0`, ` ${SYNTHETIC_BEACON_ID} `]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com');
    assert.equal(shouldLoadCfBeacon(bad, win), false, `shouldLoad must reject "${bad}"`);
    assert.equal(ensureCfBeacon(win, bad), false, `ensure must reject "${bad}"`);
    assert.equal(appended.length, 0);
  }
});

// The hosted beacon has no URL filter, so it must not start on a landing URL
// whose query carries anything GA's redactUrlForAnalytics would drop (an email
// address, a token, a search term). Campaign tags without an @ are fine.
test('ensureCfBeacon: a landing URL with non-campaign query values loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const search of [
    '?email=someone%40example.com', '?token=abc', '?q=term', '?utm_source=a%40b.com',
    '?utm_source=news&ref=x', 'email=x',
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { search });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with search "${search}"`);
    assert.equal(appended.length, 0);
  }
  for (const search of ['', '?', '?utm_source=newsletter&utm_medium=email&utm_campaign=dec']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { search });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads with search "${search}"`);
    assert.equal(appended.length, 1);
  }
});
