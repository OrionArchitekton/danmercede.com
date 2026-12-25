import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveGaConfig, createGtag, trackEvent } from '../analytics/gaConfig';
import { ROUTE_META, workshopMeta } from '../seoMeta';
import { workShowcaseMeta } from '../worksShowcaseIndex';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

// ---------------------------------------------------------------------------
// GA4 gating: the single decision point for whether analytics runs.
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
// AEO: llms.txt (the personal sites currently serve none; business sites do).
// ---------------------------------------------------------------------------

test('public/llms.txt exists, identifies Dan, and points at the canonical origin + surfaces', () => {
  const txt = read('public/llms.txt');
  assert.match(txt, /^# Dan Mercede/, 'must begin with the H1 site name');
  assert.match(txt, /https:\/\/www\.danmercede\.com/, 'must advertise the canonical origin');
  for (const surface of ['/thoughts', '/guides', '/works']) {
    assert.ok(txt.includes(surface), `must point at the ${surface} surface`);
  }
});

// The lines for single pages repeat the title and the description the page itself
// ships, so this file cannot say something about a page that the page does not say.
test('public/llms.txt names the speaking page, the workshop page and Night Chopper in their own words', () => {
  const txt = read('public/llms.txt');
  const pages: Array<[string, { title: string; description?: string }]> = [
    ['/speaking', ROUTE_META['/speaking']],
    ['/workshops/opsworld-2027', workshopMeta('opsworld-2027')],
    ['/works/night-chopper/', workShowcaseMeta('night-chopper')],
  ];
  for (const [path, meta] of pages) {
    const line = `- [${meta.title.split(' | ')[0]}](https://www.danmercede.com${path}): ${meta.description}`;
    assert.ok(txt.split('\n').includes(line), `llms.txt must carry the line: ${line}`);
  }
});

test('public/llms.txt describes Orion Intelligence Agency with the sentence on /ecosystem', () => {
  const sentence = read('App.tsx').match(/Orion Intelligence Agency offers [^<]*?\.(?=\s*<)/)?.[0];
  assert.ok(sentence, '/ecosystem must say what Orion Intelligence Agency offers');
  const line = `- [Orion Intelligence Agency](https://www.orionintelligenceagency.com/): ${sentence}`;
  assert.ok(read('public/llms.txt').split('\n').includes(line), `llms.txt must carry the line: ${line}`);
});

// ---------------------------------------------------------------------------
// gtag stub: gtag.js processes ONLY `arguments` objects pushed to dataLayer.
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
// trackEvent: the single event seam behind the /connect conversion links.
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
  // Issue 322: sent as a fixed value, because GA fills a missing one from the raw document.referrer.
  assert.deepEqual(analyticsPageContext(win('https://www.danmercede.com/', 'not a url')),
    { page_location: 'https://www.danmercede.com/', page_referrer: '(redacted)' });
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

// ---------------------------------------------------------------------------
// Cloudflare Web Analytics beacon: OFF unless VITE_CF_BEACON_TOKEN is a 32-hex
// token, then loaded once, on danmercede.com hosts only, never for debug traffic.
// ---------------------------------------------------------------------------

// A synthetic token built at runtime (32 hex chars); not a real beacon token.
const SYNTHETIC_BEACON_ID = '0123456789abcdef'.repeat(2);

function fakeBeaconWindow(
  hostname: string,
  opts: { webdriver?: boolean; search?: string; referrer?: string; pathname?: string; hash?: string; href?: string } = {},
) {
  const appended: { defer: boolean; src: string; attrs: Record<string, string> }[] = [];
  const document = {
    referrer: opts.referrer ?? '',
    head: { appendChild: (node: unknown) => { appended.push(node as (typeof appended)[number]); return node; } },
    createElement: (_tag: 'script') => {
      const el = { defer: false, src: '', attrs: {} as Record<string, string>, setAttribute(n: string, v: string) { el.attrs[n] = v; } };
      return el;
    },
    querySelector: (sel: string) => appended.find((el) => sel === `script[src="${el.src}"]`) ?? null,
  };
  const pathname = opts.pathname ?? '/';
  const search = opts.search ?? '';
  const hash = opts.hash ?? '';
  const q = search && !search.startsWith('?') ? `?${search}` : search;
  const href = opts.href ?? `https://${hostname}${pathname}${q}${hash}`;
  const location = { hostname, search, pathname, hash, href };
  return { appended, win: { document, location, navigator: { webdriver: opts.webdriver ?? false } } };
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
  // GA4 and cta_click keep their own gate, and the visitor's privacy signal.
  assert.match(src, /const gaConfig = resolveGaConfig\(import\.meta\.env\.VITE_GA_MEASUREMENT_ID\)/);
  assert.match(src, /if \(!gaConfig \|\| visitorOptedOut\(window\)\) return;\s*return installCtaClickTracking\(window\);/);
});

// Every page CSP must allow the beacon script and its reporting endpoint, and
// nothing else from Cloudflare: script from static.cloudflareinsights.com,
// beacons to cloudflareinsights.com (the /cdn-cgi/rum endpoint).
test('page CSPs allow exactly the Cloudflare beacon script host and report host', () => {
  const cfg = JSON.parse(read('vercel.json')) as { headers?: { source: string; headers: { key: string; value: string }[] }[] };
  const pageCspSources: string[] = [];
  for (const rule of cfg.headers ?? []) {
    for (const h of rule.headers) {
      if (h.key.toLowerCase() !== 'content-security-policy') continue;
      if (/\bsandbox\b/.test(h.value)) {
        // Sandboxed asset responses (SVGs) are not pages; they must stay closed.
        assert.doesNotMatch(h.value, /cloudflareinsights/, `${rule.source}: sandboxed asset CSP must not change`);
        continue;
      }
      pageCspSources.push(rule.source);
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
  // Positive control: every page CSP rule was checked, by name, so a new page
  // rule (for example the /proof/cases pages) cannot ship without the beacon hosts.
  assert.deepEqual(
    [...pageCspSources].sort(),
    [
      '/',
      '/(about|ecosystem|proof|works|thoughts|guides|diagrams|notes|speaking|connect|roles|legal|privacy|imprint)',
      '/(about|ecosystem|proof|works|thoughts|guides|diagrams|notes|speaking|connect|roles|legal|privacy|imprint)/',
      '/(case-studies|thoughts|guides|diagrams|notes)/([^/]+)',
      '/(case-studies|thoughts|guides|diagrams|notes)/([^/]+)/',
      '/proof/cases/([^/]+)',
      '/proof/cases/([^/]+)/',
      '/works/([^/]+)',
      '/works/([^/]+)/',
      '/workshops/([^/]+)',
      '/workshops/([^/]+)/',
    ].sort(),
    'expected the eleven page CSP rules (positive control)',
  );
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

// Same-site referrer: a visitor who lands on /?email=... (beacon skipped) and then
// follows a native link gets a clean page whose document.referrer still carries the
// query (strict-origin-when-cross-origin keeps it same-origin). Cloudflare collects
// referrers, so the beacon must stay off on that page too.
test('ensureCfBeacon: a same-site referrer with disallowed query values loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const referrer of [
    'https://www.danmercede.com/?email=someone%40example.com',
    'https://danmercede.com/?token=abc',
    'https://www.danmercede.com/works/?q=term',
    'https://www.danmercede.com/?utm_source=5550100199',
    'not a url',
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { search: '', referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(appended.length, 0);
  }
  for (const referrer of [
    '',
    'https://www.danmercede.com/works/',
    'https://www.danmercede.com/?utm_source=newsletter',
    'https://www.danmercede.com/proof?scenario=proctor-drift',
    'https://www.google.com/', // cross-site: the browser already strips it to the origin
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { search: '', referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads with referrer "${referrer}"`);
    assert.equal(appended.length, 1);
  }
});

// The site's own gate-simulator link (/proof?scenario=<scenario>-<mode>, advertised in
// llms.txt) is allowed in exactly the form GateSimulator accepts, and nothing looser.
test('ensureCfBeacon: allows exactly the gate simulator ?scenario= form', async () => {
  const { ensureCfBeacon, isCfBeaconSafeSearch } = await import('../analytics/cfBeacon');
  const { simulatorSelection } = await import('../components/GateSimulator');
  for (const scenario of ['failclosed', 'proctor', 'sandbox']) {
    for (const mode of ['clean', 'drift']) {
      const value = `${scenario}-${mode}`;
      assert.deepEqual(simulatorSelection(`?scenario=${value}`), { scenarioId: scenario, mode }, 'simulator accepts it');
      assert.equal(isCfBeaconSafeSearch(`?scenario=${value}`), true, `beacon allows ${value}`);
    }
  }
  const { appended, win } = fakeBeaconWindow('www.danmercede.com', { search: '?scenario=proctor-drift&utm_source=llms' });
  assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true);
  assert.equal(appended.length, 1);
  for (const value of ['proctor', 'Proctor-drift', 'proctor-drift-x', 'someone%40example.com', '5550100199', 'proctor-drift%0A']) {
    assert.equal(isCfBeaconSafeSearch(`?scenario=${value}`), false, `beacon rejects scenario=${value}`);
  }
});

// The shared detector (analytics/personalData.ts): email or phone at every decode
// step, fullwidth look-alikes folded, malformed escapes fail closed.
test('ensureCfBeacon: campaign values carrying a phone or email in any encoded form load nothing', async () => {
  const { isCfBeaconSafeSearch } = await import('../analytics/cfBeacon');
  for (const value of [
    'a%40b.com', 'a%2540b.com', 'a%252540b.com', 'a\uff20b.com', '5550100199', '555-010-0199',
    '(555)%20010-0199', '%2B1%20555.010.0199', '\uff15\uff15\uff15\uff10\uff11\uff10\uff10', 'bad%25E0%25A4%25A', '%25'.repeat(7) + '40',
  ]) {
    assert.equal(isCfBeaconSafeSearch(`?utm_source=${value}`), false, `must reject utm_source=${value}`);
  }
  for (const value of ['newsletter', 'news-2026', 'spring%20launch', '100%25', 'q4-launch']) {
    assert.equal(isCfBeaconSafeSearch(`?utm_campaign=${value}`), true, `allows utm_campaign=${value}`);
  }
});

// Master n1441: the beacon reports the page URL as written (path, query and hash) and
// document.referrer, and has no URL filter of its own. So it must not load when any
// of them carries an email address or a phone number, judged by the one detector
// in analytics/personalData.ts (the same rule GA's redaction applies).
test('n1441: a page path carrying an email or phone loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const pathname of [
    '/user@example.com',
    '/connect/user%40example.com',
    '/connect/user%2540example.com',
    '/call/555-010-0199',
    '/call/5550100199/',
    '/555/010/0199', // a number split across segments (whole-path check)
    '/x/555%550%0100', // an escape swallowing the separators, read as sent
    '/５５５０１００１９９',
    '/bad%E0%A4%A',
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { pathname });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load on path "${pathname}"`);
    assert.equal(appended.length, 0);
  }
  const { THOUGHTS_META } = await import('../constants.meta.generated');
  const dated = THOUGHTS_META.map((t: { slug: string }) => t.slug).find((slug: string) => /^\d{4}-\d{2}-\d{2}-/.test(slug));
  assert.ok(dated, 'positive control: a published dated thoughts slug exists');
  for (const pathname of ['/', '/works/', '/works/orion-pm', '/proof/cases/nodes', `/thoughts/${dated}`, '/notes/q4-2026']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { pathname });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads on path "${pathname}"`);
    assert.equal(appended.length, 1);
  }
});

test('n1441: a hash carrying an email or phone loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const hash of ['#user@example.com', '#user%40example.com', '#call-555-010-0199', '#5550100199']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { hash });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with hash "${hash}"`);
    assert.equal(appended.length, 0);
  }
  for (const hash of ['', '#gate-simulator', '#section-2']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { hash });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads with hash "${hash}"`);
    assert.equal(appended.length, 1);
  }
});

// Every referrer is checked, not only a same-site one: another site can send its full
// URL (Referrer-Policy unsafe-url or no-referrer-when-downgrade), and Cloudflare
// collects document.referrer as it arrives.
test('n1441: any referrer whose path or query carries an email or phone loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const referrer of [
    'https://www.example.com/?email=user%40example.com',
    'https://www.example.com/inbox/user@example.com',
    'https://www.example.com/call/555-010-0199',
    'https://www.example.com/?utm_source=5550100199',
    'https://www.example.com/?utm_source=555%550%0100',
    'https://www.danmercede.com/connect/user%40example.com',
    'https://www.danmercede.com/555/010/0199',
    'android-app://com.example.app/user@example.com',
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(appended.length, 0);
  }
  for (const referrer of [
    'https://www.google.com/',
    'https://www.example.com/some/article',
    'https://www.example.com/?utm_source=newsletter',
    'android-app://com.example.app/',
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads with referrer "${referrer}"`);
    assert.equal(appended.length, 1);
  }
});

// The query is judged both decoded and as sent (an escape can swallow the separators
// between digit groups), and a share link's utm_content equal to a published dated
// slug is the declared date-only field GA keeps, so the beacon allows it too.
test('n1441: the query is judged as sent, with GA\'s declared date-only campaign field', async () => {
  const { isCfBeaconSafeSearch } = await import('../analytics/cfBeacon');
  for (const search of ['?utm_source=555%550%0100', '?utm_term=555+010+0199', '?utm_content=2026-12-05-not-published']) {
    assert.equal(isCfBeaconSafeSearch(search), false, `must reject "${search}"`);
  }
  const { THOUGHTS_META } = await import('../constants.meta.generated');
  const dated = THOUGHTS_META.map((t: { slug: string }) => t.slug).find((slug: string) => /^\d{4}-\d{2}-\d{2}-/.test(slug));
  assert.equal(isCfBeaconSafeSearch(`?utm_source=share&utm_content=${dated}`), true, 'a published dated share tag is kept');
});

// One detector (master n1441): the beacon imports analytics/personalData.ts and keeps
// no private copy of the email or phone rule.
test('n1441: cfBeacon uses the shared personal-data detector, not a copy', () => {
  const src = read('analytics/cfBeacon.ts');
  assert.match(src, /from '\.\/personalData'/, 'imports the shared detector');
  for (const local of [/function carriesPersonalData/, /function looksPersonal/, /PHONE_DIGITS/, /DECODE_LIMIT/, /decodeURIComponent/]) {
    assert.doesNotMatch(src, local, `no local detector code: ${local}`);
  }
});

// Master n1530 (final cycle), item 1: the beacon reports the URL as one string, so a
// number split between parts (path and hash, query and hash, path and query) is
// judged on the joined URL as well as on each part.
test('n1530: a phone split across path, query and hash loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const parts of [
    { pathname: '/555-01', hash: '#00-199' }, // path + hash
    { pathname: '/call-555-01/', hash: '#-0199' }, // path + hash
    { search: '?utm_content=555-01', hash: '#00-199' }, // query + hash
    { search: '?utm_source=x555-01', hash: '#-0199' }, // query + hash
    { pathname: '/555-01', search: '?%75tm_source=newsletter' }, // path + query (raw key as sent)
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', parts);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load for ${JSON.stringify(parts)}`);
    assert.equal(appended.length, 0);
  }
  for (const referrer of ['https://www.example.com/555-01#00-199', 'https://www.example.com:5550/100199', 'https://www.example.com/x?utm_term=555-01#00-199']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(appended.length, 0);
  }
  const { THOUGHTS_META } = await import('../constants.meta.generated');
  const dated = THOUGHTS_META.map((t: { slug: string }) => t.slug).find((slug: string) => /^\d{4}-\d{2}-\d{2}-/.test(slug));
  for (const parts of [
    { pathname: `/thoughts/${dated}`, hash: '#section-2' },
    { pathname: `/thoughts/${dated}`, search: `?utm_source=share&utm_content=${dated}`, hash: '#top' },
    { pathname: '/works/orion-pm', search: '?utm_source=newsletter', hash: '#top' },
    { pathname: '/proof', search: '?scenario=proctor-drift', hash: '#gate-simulator' },
    { pathname: '/notes/q4-2026', hash: '#part-2' },
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', parts);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads for ${JSON.stringify(parts)}`);
    assert.equal(appended.length, 1);
  }
});

// Item 2: user info in the page URL, and the referrer's host (an origin-only
// cross-site referrer is exactly its host), are checked too.
test('n1530: page URL user info and a referrer host carrying a phone load nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const href of ['https://user%40example.com@www.danmercede.com/', 'https://5550100199:x@www.danmercede.com/', 'https://u@www.danmercede.com/']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { href });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load at "${href}"`);
    assert.equal(appended.length, 0);
  }
  for (const referrer of ['https://555-010-0199.example.org/', 'https://user-5550100199.example.com/', 'android-app://5550100199/']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(appended.length, 0);
  }
  for (const referrer of ['https://www.google.com/', 'https://news.example.com/', 'android-app://com.example.app/']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads with referrer "${referrer}"`);
    assert.equal(appended.length, 1);
  }
});

// Item 3: a speculation-rules prerender must not start the beacon. On activation
// (prerenderingchange) it starts only if every check passes on the URL and referrer
// as they are then.
test('n1530: no beacon while prerendering; on activation every check runs again', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  function prerendered(href: string) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com');
    const listeners: { type: string; fn: () => void }[] = [];
    const doc = Object.assign(win.document, {
      prerendering: true,
      addEventListener: (type: string, fn: () => void) => { listeners.push({ type, fn }); },
    });
    win.location.href = href;
    const fire = () => { doc.prerendering = false; for (const l of listeners.splice(0)) if (l.type === 'prerenderingchange') l.fn(); };
    return { appended, win, listeners, fire };
  }
  const clean = prerendered('https://www.danmercede.com/works/');
  assert.equal(ensureCfBeacon(clean.win, SYNTHETIC_BEACON_ID), false, 'nothing during a prerender');
  assert.equal(ensureCfBeacon(clean.win, SYNTHETIC_BEACON_ID), false, 'a second mount during the prerender adds nothing');
  assert.equal(clean.appended.length, 0);
  assert.equal(clean.listeners.filter((l) => l.type === 'prerenderingchange').length, 1, 'one activation listener');
  clean.fire();
  assert.equal(clean.appended.length, 1, 'activation on a clean URL starts the beacon once');

  const dirty = prerendered('https://www.danmercede.com/works/');
  assert.equal(ensureCfBeacon(dirty.win, SYNTHETIC_BEACON_ID), false);
  dirty.win.location.href = 'https://www.danmercede.com/works/#user@example.com';
  dirty.fire();
  assert.equal(dirty.appended.length, 0, 'activation re-checks the then-current URL');

  const badRef = prerendered('https://www.danmercede.com/works/');
  assert.equal(ensureCfBeacon(badRef.win, SYNTHETIC_BEACON_ID), false);
  badRef.win.document.referrer = 'https://www.example.com/?email=user%40example.com';
  badRef.fire();
  assert.equal(badRef.appended.length, 0, 'activation re-checks the then-current referrer');

  const { appended, win } = fakeBeaconWindow('www.danmercede.com');
  Object.assign(win.document, { prerendering: true });
  assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, 'prerendering with no event support: nothing, ever');
  assert.equal(appended.length, 0);
});

// Item 4: fail closed. A URL that does not parse, a missing URL, or any throw inside
// the checks means no beacon, never an exception into the React tree.
test('n1530: a throw or an unparsable URL anywhere in the checks loads nothing', async () => {
  const { ensureCfBeacon, shouldLoadCfBeacon } = await import('../analytics/cfBeacon');
  const cases: Array<[string, (w: ReturnType<typeof fakeBeaconWindow>['win']) => void]> = [
    ['unparsable page URL', (w) => { w.location.href = 'not a url'; }],
    ['missing page URL', (w) => { (w.location as { href?: string }).href = undefined; }],
    ['href getter throws', (w) => { Object.defineProperty(w.location, 'href', { get() { throw new Error('boom'); } }); }],
    ['referrer getter throws', (w) => { Object.defineProperty(w.document, 'referrer', { get() { throw new Error('boom'); } }); }],
    ['referrer not a string', (w) => { (w.document as { referrer: unknown }).referrer = 5550100199; }],
    ['unparsable referrer', (w) => { w.document.referrer = 'http://[::1'; }],
  ];
  for (const [label, mutate] of cases) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com');
    mutate(win);
    assert.doesNotThrow(() => shouldLoadCfBeacon(SYNTHETIC_BEACON_ID, win), label);
    assert.equal(shouldLoadCfBeacon(SYNTHETIC_BEACON_ID, win), false, `shouldLoad: ${label}`);
    assert.doesNotThrow(() => ensureCfBeacon(win, SYNTHETIC_BEACON_ID), label);
    assert.equal(appended.length, 0, `ensure: ${label}`);
  }
});

// Issue 300, warning 1: a utm_content equal to a published dated slug keeps the slug
// in the joined URL text, with only its leading date taken out. A slug ending in a
// digit, followed by digits in the hash, must not form a hidden 7-digit run.
test('issue 300: a published dated slug ending in a digit, joined with hash digits, loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  const { DIAGRAMS_META, NOTES_SEO, THOUGHTS_META } = await import('../constants.meta.generated');
  const slugs = [...THOUGHTS_META, ...NOTES_SEO, ...DIAGRAMS_META].map((m: { slug: string }) => m.slug);
  const slug = slugs.find((s: string) => /^\d{4}-\d{2}-\d{2}-.*\d$/.test(s));
  assert.ok(slug, 'the published lists hold a dated slug ending in a digit');
  // Six fake digits in the hash (555-012, from 555-0123): one more from the slug's end
  // makes seven.
  for (const parts of [
    { pathname: '/works/', search: `?utm_content=${slug}`, hash: '#555-012' },
    { pathname: '/works/', search: `?utm_source=share&utm_content=${slug}`, hash: '#555012' },
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', parts);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load for ${JSON.stringify(parts)}`);
    assert.equal(appended.length, 0);
  }
  const referrer = `https://www.example.com/x?utm_content=${slug}#555-012`;
  const refused = fakeBeaconWindow('www.danmercede.com', { referrer });
  assert.equal(ensureCfBeacon(refused.win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
  assert.equal(refused.appended.length, 0);
  // The same share tag with an ordinary hash still loads: only the date is a declared
  // date-only field, the rest of the slug is ordinary text.
  const clean = fakeBeaconWindow('www.danmercede.com', { pathname: '/works/', search: `?utm_content=${slug}`, hash: '#top' });
  assert.equal(ensureCfBeacon(clean.win, SYNTHETIC_BEACON_ID), true, 'a published dated share tag still loads');
  assert.equal(clean.appended.length, 1);
});

// Issue 300, warning 2: the URL parser turns a hostname written with non-ASCII digits
// into Punycode, which hides the digits. Punycode labels are decoded before the host
// check; a label that does not decode fails closed.
test('issue 300: a referrer host whose Punycode carries a phone, or does not decode, loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const referrer of [
    'https://५५५०१९९.example.com/', // Devanagari 5550199
    'https://५५५-०१२३.example.com/', // Devanagari 555-0123
    'https://๕๕๕๐๑๐๐.example.com/', // Thai 5550100
    'https://www.५५५०१९९.example.com:8443/path',
  ]) {
    assert.match(new URL(referrer).host, /xn--/, `the parser writes "${referrer}" as Punycode`);
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(appended.length, 0);
  }
  // Some Node versions (20) reject a few of these hosts in new URL(), others accept
  // them; either way the beacon must stay off, so the referrer check does not depend on
  // the parser. The decoder itself is checked directly below.
  for (const referrer of ['https://xn--zz.example.com/', 'https://xn--.example.com/', 'https://xn--55501-.example.com/', 'https://www.xn--a-.example.com/']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `malformed Punycode must not load: "${referrer}"`);
    assert.equal(appended.length, 0);
  }
  for (const referrer of ['https://www.example.com/', 'https://bücher.example.com/', 'https://www.google.com/']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads with referrer "${referrer}"`);
    assert.equal(appended.length, 1);
  }
});

// Push 3 (master n1585), item 1: the decoder and host guard are checked directly, so
// the fail-closed result never depends on what a given Node's URL parser accepts.
test('pr301: malformed Punycode labels decode to null, whatever the URL parser accepts', async () => {
  const { decodePunycode, hostnameAsUnicode } = await import('../analytics/punycode');
  for (const host of ['xn--zz.example.com', 'xn--.example.com', 'xn--55501-.example.com', 'www.xn--a-.example.com', 'XN--ZZ.example.com', `xn--${'a'.repeat(80)}.example.com`]) {
    assert.equal(hostnameAsUnicode(host), null, `must not decode "${host}"`);
  }
  for (const label of ['', 'zz', '-', '99999999999', 'a'.repeat(64)]) {
    assert.equal(decodePunycode(label), null, `must not decode "${label}"`);
  }
  assert.equal(hostnameAsUnicode('xn--bcher-kva.example.com'), 'b\u00fccher.example.com');
  assert.equal(hostnameAsUnicode('www.example.com'), 'www.example.com');
  const { domainToUnicode } = await import('node:url');
  for (const host of ['xn--bcher-kva.example.com', 'xn--d4bckaa0aa.example.com', 'xn--55501-23a.example.com']) {
    assert.equal(hostnameAsUnicode(host), domainToUnicode(host), `matches Node for "${host}"`);
  }
});

// PR 301 push 2 (master n1532), item 1: the raw host as sent (Punycode text) and the
// decoded host are both judged, alone and joined with the rest of the URL, so the
// ASCII digits of an xn-- label still count.
test('pr301: a host whose raw xn-- text or decoded form carries a phone loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  // Fake 555-0123 and 555-0101 written in the ASCII part of a valid Punycode label.
  for (const referrer of ['https://xn--55501-23a.example.com/', 'https://xn--5550101-6za.example.com/', 'https://www.xn--55501-23a.example.com:8443/x']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(appended.length, 0);
  }
  const host = 'xn--55501-23a.danmercede.com';
  const { appended, win } = fakeBeaconWindow(host, { pathname: '/works/' });
  assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load on page host "${host}"`);
  assert.equal(appended.length, 0);
});

// Item 2: query keys sit between campaign values in the sent URL, so the values are
// also judged joined with the keys taken out (and with the path, host and hash).
test('pr301: a phone split across campaign values, or path and value, loads nothing', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  for (const parts of [
    { pathname: '/proof', search: '?utm_source=555-01&utm_content=00-199' },
    { pathname: '/works/', search: '?utm_source=555&utm_campaign=0123' },
    { pathname: '/555-01', search: '?utm_content=00-199' },
  ]) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', parts);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load for ${JSON.stringify(parts)}`);
    assert.equal(appended.length, 0);
  }
  const referrer = 'https://www.example.com/x?utm_source=555-01&utm_content=00-199';
  const r = fakeBeaconWindow('www.danmercede.com', { referrer });
  assert.equal(ensureCfBeacon(r.win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
  assert.equal(r.appended.length, 0);
});

// Item 4: nothing that 0223f4dc refused, and nothing that was RED at 0223f4dc and
// refused since bec9bb15, loads now. Fake data only.
test('pr301: every case refused at 0223f4dc or bec9bb15 is still refused', async () => {
  const { ensureCfBeacon } = await import('../analytics/cfBeacon');
  const { DIAGRAMS_META, NOTES_SEO, THOUGHTS_META } = await import('../constants.meta.generated');
  const slug = [...THOUGHTS_META, ...NOTES_SEO, ...DIAGRAMS_META].map((m: { slug: string }) => m.slug)
    .find((s: string) => /^\d{4}-\d{2}-\d{2}-.*\d$/.test(s));
  assert.ok(slug);
  const pages: Array<{ host?: string; pathname?: string; search?: string; hash?: string; href?: string }> = [
    // Refused at 0223f4dc.
    { pathname: '/555-01', hash: '#00-199' },
    { pathname: '/call-555-01/', hash: '#-0199' },
    { search: '?utm_content=555-01', hash: '#00-199' },
    { search: '?utm_source=x555-01', hash: '#-0199' },
    { pathname: '/555-01', search: '?%75tm_source=newsletter' },
    { href: 'https://user%40example.com@www.danmercede.com/' },
    { href: 'https://5550100199:x@www.danmercede.com/' },
    { search: '?utm_source=555%550%0100' },
    { search: '?utm_term=555+010+0199' },
    { search: '?utm_content=2026-12-05-not-published' },
    { hash: '#user@example.com' },
    { host: 'xn--55501-23a.danmercede.com' },
    { host: 'danmercede.com', search: '?utm_conten%74=2026-11-09-what-does-your-ai-mean-by-ready', hash: '#55501' },
    // Refused since 94cf2745.
    { pathname: '/proof', search: '?utm_source=555-01&utm_content=00-199' },
    { pathname: '/555-01', search: '?utm_content=00-199' },
    // RED at 0223f4dc, refused since bec9bb15.
    { pathname: '/works/', search: `?utm_content=${slug}`, hash: '#555-012' },
    { pathname: '/works/', search: `?utm_source=share&utm_content=${slug}`, hash: '#555012' },
  ];
  for (const { host = 'www.danmercede.com', ...parts } of pages) {
    const { appended, win } = fakeBeaconWindow(host, parts);
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load for ${host} ${JSON.stringify(parts)}`);
    assert.equal(appended.length, 0);
  }
  const referrers = [
    // Refused at 0223f4dc.
    'https://www.example.com/555-01#00-199', 'https://www.example.com:5550/100199',
    'https://www.example.com/x?utm_term=555-01#00-199', 'https://555-010-0199.example.org/',
    'https://user-5550100199.example.com/', 'android-app://5550100199/', 'http://[::1',
    'https://www.example.com/?email=user%40example.com',
    'https://xn--55501-23a.example.com/', 'https://xn--5550101-6za.example.com/',
    // RED at 0223f4dc, refused since bec9bb15.
    `https://www.example.com/x?utm_content=${slug}#555-012`,
    'https://५५५०१९९.example.com/',
    'https://५५५-०१२३.example.com/',
    'https://๕๕๕๐๑๐๐.example.com/',
    'https://xn--zz.example.com/', 'https://xn--.example.com/', 'https://xn--55501-.example.com/', 'https://www.xn--a-.example.com/',
  ];
  for (const referrer of referrers) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(appended.length, 0);
  }
});

// Push 3 (master n1585), item 2: a query key must be written plainly. A key with a
// percent escape (%75tm_source, utm_conten%74) means no beacon, on the page and in
// the referrer.
test('pr301: a percent-encoded query key loads nothing', async () => {
  const { ensureCfBeacon, isCfBeaconSafeSearch } = await import('../analytics/cfBeacon');
  const { THOUGHTS_META } = await import('../constants.meta.generated');
  const dated = THOUGHTS_META.map((t: { slug: string }) => t.slug).find((s: string) => /^\d{4}-\d{2}-\d{2}-/.test(s));
  const searches = ['?%75tm_source=newsletter', `?utm_conten%74=${dated}`, `?utm_source=share&utm_conten%74=${dated}`, '?%73cenario=proctor-drift', '?utm%5Fsource=x'];
  for (const search of searches) {
    assert.equal(isCfBeaconSafeSearch(search), false, `must reject "${search}"`);
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { pathname: '/works/', search, hash: '#top' });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), false, `must not load for "${search}"`);
    assert.equal(appended.length, 0);
    const referrer = `https://www.example.com/x${search}`;
    const r = fakeBeaconWindow('www.danmercede.com', { referrer });
    assert.equal(ensureCfBeacon(r.win, SYNTHETIC_BEACON_ID), false, `must not load with referrer "${referrer}"`);
    assert.equal(r.appended.length, 0);
  }
  // The same keys written plainly still load.
  for (const search of ['?utm_source=newsletter', `?utm_content=${dated}`, '?scenario=proctor-drift']) {
    const { appended, win } = fakeBeaconWindow('www.danmercede.com', { pathname: '/works/', search, hash: '#top' });
    assert.equal(ensureCfBeacon(win, SYNTHETIC_BEACON_ID), true, `loads for "${search}"`);
    assert.equal(appended.length, 1);
  }
});

test('the beacon campaign list matches the tags GA keeps', async () => {
  const { CF_BEACON_CAMPAIGN_PARAMS } = await import('../analytics/cfBeacon');
  const { redactUrlForAnalytics } = await import('../analytics/gaConfig');
  assert.deepEqual([...CF_BEACON_CAMPAIGN_PARAMS].sort(), ['utm_campaign', 'utm_content', 'utm_medium', 'utm_source', 'utm_term']);
  for (const key of CF_BEACON_CAMPAIGN_PARAMS) {
    assert.equal(redactUrlForAnalytics(`/?${key}=x`), `/?${key}=x`, `GA keeps ${key}`);
  }
  assert.equal(redactUrlForAnalytics('/?utm_id=x'), '/', 'GA drops a tag outside the list, and so does the beacon');
});
