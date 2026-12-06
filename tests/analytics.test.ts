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

// PR 286 cycle 2 (HIGH): Unicode dashes and non-ASCII digits are normalized before
// the phone and email checks.
test('carriesPersonalData normalizes Unicode dashes and digits before detecting', async () => {
  const { carriesPersonalData } = await import('../analytics/personalData');
  for (const v of ['415\u2011555\u20110132', '415\u2212555\u22120132', '415\u2010555\u20100132', '415\uFE63555\uFE630132',
    '+\u0661 \u0664\u0661\u0665 \u0665\u0665\u0665 \u0660\u0661\u0663\u0662', '\u096A\u0967\u096B\u096B\u096B\u0966\u0967\u0969\u0968',
    '\uFF14\uFF11\uFF15\uFF15\uFF15\uFF10\uFF11', 'alex\uFE6Bexample.com']) {
    assert.equal(carriesPersonalData(v), true, JSON.stringify(v));
    assert.equal(carriesPersonalData(encodeURIComponent(v)), true, `encoded ${JSON.stringify(v)}`);
  }
});

// PR 286 cycle 2 exempted ISO date shapes from the phone rule. Master n1499 removed
// the exemption: a date in a campaign value is a run of 8 digits like a phone number.
test('carriesPersonalData treats an ISO date shape like any other digit run (n1499)', async () => {
  const { carriesPersonalData } = await import('../analytics/personalData');
  for (const v of ['weekly-2026-12-05', '2026-12-05', 'launch_20261205', 'weekly-20261205-promo', 'ed-2026\u201112\u201105',
    '5550-1234', '55501234', '555 01234', 'weekly-5550-1234', '2026-13-05', 'call-20261205-5550100']) {
    assert.equal(carriesPersonalData(v), true, v);
  }
  for (const v of ['2026-12', 'q4-2026', 'ed11']) assert.equal(carriesPersonalData(v), false, v);
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  assert.equal(redactUrlForAnalytics('/?utm_campaign=weekly-2026-12-05'), '/');
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_content=5550-1234'), '/?utm_source=li');
});

// PR 286 cycle 2: a value that is clean once fully decoded is kept; one still
// changing at the decode limit is not.
test('carriesPersonalData keeps a value that is clean once fully decoded', async () => {
  const { carriesPersonalData } = await import('../analytics/personalData');
  const encode = (v: string, n: number) => { let out = v; for (let i = 0; i < n; i += 1) out = encodeURIComponent(out); return out; };
  // Master n1499 (cycle 3): every decode step is checked and escape hex digits count,
  // so a clean value stays clean up to three encodings; deeper, the %25 chains show
  // a run of seven or more digits and the value is dropped (fail closed).
  assert.equal(carriesPersonalData(encode('spring sale', 3)), false);
  assert.equal(carriesPersonalData(encode('spring sale', 6)), true);
  assert.equal(carriesPersonalData(encode('spring sale', 7)), true);
  assert.equal(carriesPersonalData(encode('alex@example.com', 6)), true);
});

// PR 286 cycle 2: URLSearchParams decodes bad escapes leniently, so a campaign value
// with badly encoded bytes is treated as personal and dropped.
test('redactUrlForAnalytics drops a campaign value with badly encoded bytes', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_content=%E0%A4%A'), '/?utm_source=li');
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_content=caf%C3'), '/?utm_source=li');
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_term=caf%C3%A9+cr%C3%A8me'), '/?utm_source=li&utm_term=caf%C3%A9+cr%C3%A8me');
});

// PR 286 cycle 2 (HIGH): a path segment the shared detector flags is replaced with
// a fixed placeholder in page_location, page_path and page_referrer. Clean segments,
// the query rules and the trailing slash stay as they were.
test('redactUrlForAnalytics replaces a path segment that carries personal data', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  assert.equal(redactUrlForAnalytics('https://www.danmercede.com/works/proctor/415-555-0132'), 'https://www.danmercede.com/works/proctor/_redacted');
  assert.equal(redactUrlForAnalytics('https://www.danmercede.com/alex%40example.com'), 'https://www.danmercede.com/_redacted');
  assert.equal(redactUrlForAnalytics('/alex%2540example.com/x/?utm_source=li&utm_content=5550100'), '/_redacted/x/?utm_source=li');
  assert.equal(redactUrlForAnalytics('/works/proctor/415\u2011555\u20110132/'), '/works/proctor/_redacted/');
  // Master n1499: only a published dated slug is a declared date-only field.
  assert.equal(redactUrlForAnalytics('/notes/2026-12-05-field-note'), '/notes/_redacted');
  assert.equal(redactUrlForAnalytics('/notes/2026-12-04-write-down-the-no'), '/notes/2026-12-04-write-down-the-no');
});

test('redactUrlForAnalytics leaves every published route unchanged', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  const { DIAGRAMS_META, GUIDES_META, NOTES_SEO, THOUGHTS_META } = await import('../constants.meta.generated');
  const { CASE_STUDIES } = await import('../constants');
  const { WORKS_SHOWCASE_SUMMARIES } = await import('../worksShowcaseIndex');
  const paths = [
    ...THOUGHTS_META.map((t) => `/thoughts/${t.slug}`), ...GUIDES_META.map((g) => `/guides/${g.slug}`),
    ...DIAGRAMS_META.map((d) => `/diagrams/${d.slug}`), ...NOTES_SEO.map((n) => `/notes/${n.slug}`),
    ...CASE_STUDIES.map((c) => `/case-studies/${c.slug}`), ...WORKS_SHOWCASE_SUMMARIES.map((w) => w.routePath),
  ];
  assert.ok(paths.length > 200);
  for (const p of paths) assert.equal(redactUrlForAnalytics(`https://www.danmercede.com${p}`), `https://www.danmercede.com${p}`, p);
});

// PR 286 cycle 2: the page context is refreshed on every route change before the
// hit, and an in-app navigation reports the previous in-app page (cleaned) as the
// referrer, for page_view, GA's automatic events and cta_click alike.
test('the page context reports the previous in-app page as the referrer', async () => {
  const { analyticsPageContext, setAnalyticsPageContext, analyticsReferrer } = await import('../analytics/gaConfig');
  const win = { location: { href: 'https://www.danmercede.com/connect' }, document: { referrer: 'https://news.example/item' } };
  assert.deepEqual(analyticsPageContext(win, 'https://www.danmercede.com/works/proctor/5550100?utm_source=li&q=x#top'),
    { page_location: 'https://www.danmercede.com/connect', page_referrer: 'https://www.danmercede.com/works/proctor/_redacted?utm_source=li' });
  assert.deepEqual(analyticsPageContext(win, null), { page_location: 'https://www.danmercede.com/connect', page_referrer: 'https://news.example/item' });
  assert.deepEqual(analyticsPageContext({ ...win, document: { referrer: 'https://news.example/u/alex%40example.com' } }),
    { page_location: 'https://www.danmercede.com/connect', page_referrer: 'https://news.example/u/_redacted' });
  const calls: unknown[][] = [];
  const live = { ...win, gtag: (...a: unknown[]) => { calls.push(a); } };
  assert.equal(analyticsReferrer(live), 'https://news.example/item');
  setAnalyticsPageContext(live, 'https://www.danmercede.com/speaking');
  assert.deepEqual(calls, [['set', { page_location: 'https://www.danmercede.com/connect', page_referrer: 'https://www.danmercede.com/speaking' }]]);
  assert.equal(analyticsReferrer(live), 'https://www.danmercede.com/speaking');
  setAnalyticsPageContext(live);
  assert.equal(analyticsReferrer(live), 'https://news.example/item');
});

test('cta_click reads the in-app referrer that the page context set', async () => {
  const { JSDOM } = await import('jsdom');
  const { setAnalyticsPageContext } = await import('../analytics/gaConfig');
  const { installCtaClickTracking } = await import('../analytics/ctaClick');
  const dom = new JSDOM('<!doctype html><html><body><a id="c" href="/connect">Contact</a></body></html>',
    { url: 'https://www.danmercede.com/works', referrer: 'https://www.linkedin.com/feed/' });
  const win = dom.window as unknown as Window & { gtag?: (...a: unknown[]) => void };
  const calls: unknown[][] = [];
  win.gtag = (...a: unknown[]) => { calls.push(a); };
  win.document.addEventListener('click', (e) => e.preventDefault());
  setAnalyticsPageContext(win, 'https://www.danmercede.com/speaking');
  const uninstall = installCtaClickTracking(win);
  win.document.getElementById('c')!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  uninstall();
  const hit = calls.find((c) => c[1] === 'cta_click')!;
  assert.equal((hit[2] as Record<string, unknown>).page_referrer, 'https://www.danmercede.com/speaking');
  assert.match(read('components/CommandPalette.tsx'), /referrer: analyticsReferrer\(window\)/);
  assert.doesNotMatch(read('components/CommandPalette.tsx'), /referrer: document\.referrer/);
});

// PR 286 cycle 3 (HIGH): a phone number split across path segments
// (/works/proctor/415/555/0132) is caught by checking the path joined as well as
// each segment. Slash, dot, space and dash all separate phone digits.
test('redactUrlForAnalytics catches a phone number split across path segments', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  const { carriesPersonalData } = await import('../analytics/personalData');
  assert.equal(redactUrlForAnalytics('https://www.danmercede.com/works/proctor/415/555/0132'),
    'https://www.danmercede.com/works/proctor/_redacted/_redacted/_redacted');
  assert.equal(redactUrlForAnalytics('/works/proctor/415.555/0132/'), '/works/proctor/_redacted/_redacted/');
  assert.equal(redactUrlForAnalytics('/x/415%20555/01-32?utm_source=li'), '/x/_redacted/_redacted?utm_source=li');
  assert.equal(redactUrlForAnalytics('/guides/2026/a-guide/12'), '/guides/2026/a-guide/12');
  for (const v of ['555/010/0199', '415 555.0132', '415-555/0132']) assert.equal(carriesPersonalData(v), true, v);
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_content=555%2F010%2F0199'), '/?utm_source=li');
});

// PR 286 cycle 3 (HIGH): a + and a country code mark a phone number, so a date-shaped
// subscriber number after them is not exempt.
test('carriesPersonalData applies no date exemption after a + and country code', async () => {
  const { carriesPersonalData } = await import('../analytics/personalData');
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  for (const v of ['+45 20261205', '+45-2026-12-05', '+4520121105', '+1 (2026) 12-05']) assert.equal(carriesPersonalData(v), true, v);
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_content=%2B45+20261205'), '/?utm_source=li');
  // Master n1499: no date exemption remains, so a date without a prefix is caught too.
  assert.equal(carriesPersonalData('weekly-2026-12-05'), true);
});

// PR 286 cycle 3: the page-context effect re-runs on the raw path, so two URLs that
// clean to the same value still refresh the referrer.
test('Analytics.tsx refreshes the page context on the raw path', () => {
  const src = read('components/Analytics.tsx');
  const effect = src.slice(src.indexOf('ensureGtagLoaded(gaConfig);'));
  assert.match(effect.slice(0, effect.indexOf("useEffect(")), /\}, \[pathname, search\]\);/);
});

// PR 286 independent review (HIGH 1): each path segment is decoded fully, with a
// bound, before the all-digit test, so an encoded slash or a double-encoded space
// cannot hide a number split across segments. A segment still escaped at the bound
// is redacted.
test('redactUrlForAnalytics decodes each path segment fully before the all-digit test', async () => {
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  assert.equal(redactUrlForAnalytics('/works/proctor/415%2F555/0132'), '/works/proctor/_redacted/_redacted');
  assert.equal(redactUrlForAnalytics('/works/proctor/415%2520555/0132'), '/works/proctor/_redacted/_redacted');
  assert.equal(redactUrlForAnalytics('/works/proctor/415%252F555/0132/'), '/works/proctor/_redacted/_redacted/');
  let deep = 'demo';
  for (let i = 0; i < 9; i += 1) deep = encodeURIComponent(`%${deep}`.replace('%', '%25'));
  assert.equal(redactUrlForAnalytics(`/works/proctor/${deep}`), '/works/proctor/_redacted');
  assert.equal(redactUrlForAnalytics('/works/proctor/demo/12'), '/works/proctor/demo/12');
});

// PR 286 independent review (HIGH 2): a leading 00 or 011 international prefix marks
// a phone number the same as +, so the date exemption does not apply after it. A real
// date with no prefix keeps the exemption.
test('carriesPersonalData applies no date exemption after a 00 or 011 international prefix', async () => {
  const { carriesPersonalData } = await import('../analytics/personalData');
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  const { ctaClickParams } = await import('../analytics/ctaClick');
  const label = (l: string) => ctaClickParams({ href: '/connect', label: l, location: 'nav', pageHref: 'https://www.danmercede.com/' })!.cta_label;
  for (const v of ['0045 20261205', '011 45 20261205', '00452026-12-05', 'call 0045 20261205']) {
    assert.equal(carriesPersonalData(v), true, v);
    assert.equal(redactUrlForAnalytics(`/?utm_source=li&utm_content=${encodeURIComponent(v)}`), '/?utm_source=li', v);
    assert.equal(label(v), 'connect', v);
  }
  // Master n1499: these were exempt dates; neither a campaign value nor a label is a
  // date-only field, so they are dropped too.
  for (const v of ['weekly-2026-12-05', '2026-12-05', 'launch_20261205', 'Launch 2026-12-05']) {
    assert.equal(carriesPersonalData(v), true, v);
    assert.equal(redactUrlForAnalytics(`/?utm_campaign=${encodeURIComponent(v)}`), '/', v);
    assert.equal(label(v), 'connect', v);
  }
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

test('Analytics.tsx sets the cleaned page context before config and on every route change before the hit', () => {
  const src = read('components/Analytics.tsx');
  const first = src.indexOf('setAnalyticsPageContext(window)');
  assert.ok(first > 0 && first < src.indexOf("gtag('config'"), 'page context is set before the config call');
  const effect = src.slice(src.indexOf('ensureGtagLoaded(gaConfig);'));
  const refresh = effect.indexOf('setAnalyticsPageContext(window, previousHref.current)');
  assert.ok(refresh >= 0 && refresh < effect.indexOf('requestAnimationFrame'), 'refreshed synchronously on the route change, before the queued page_view');
  assert.ok(effect.indexOf('previousHref.current = window.location.href') > refresh, 'the current page becomes the next referrer');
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
