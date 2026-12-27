import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { classifyCtaHref, ctaClickParams, ctaClickFromAnchor, installCtaClickTracking, routeForAnalytics } from '../analytics/ctaClick';
import { GUIDES_META } from '../constants.meta.generated';
import { WORKS } from '../constants';
import { WORKS_SHOWCASE_SUMMARIES } from '../worksShowcaseIndex';
import { redactUrlForAnalytics } from '../analytics/gaConfig';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

// ---------------------------------------------------------------------------
// cta_click: one GA4 event per click on a link that leads to an inquiry path
// (/connect, /speaking, the OIA site, or email). Measurement only: it never
// carries an email address, a query string, or a fragment, and the source page
// is a known route (unknown paths are bucketed), never a visitor-typed value.
// ---------------------------------------------------------------------------

test('classifyCtaHref recognizes internal /connect and /speaking paths without query or fragment', () => {
  assert.deepEqual(classifyCtaHref('/connect'), { kind: 'connect', destination: '/connect' });
  assert.deepEqual(classifyCtaHref('/connect#speaking'), { kind: 'connect', destination: '/connect' });
  assert.deepEqual(classifyCtaHref('/connect?topic=implementation&work=proctor'), { kind: 'connect', destination: '/connect' });
  assert.deepEqual(classifyCtaHref('/connect/'), { kind: 'connect', destination: '/connect' });
  assert.deepEqual(classifyCtaHref('https://www.danmercede.com/speaking'), { kind: 'speaking', destination: '/speaking' });
  assert.deepEqual(classifyCtaHref('https://danmercede.com/speaking'), { kind: 'speaking', destination: '/speaking' });
});

test('classifyCtaHref ignores every other internal or third-party link', () => {
  for (const href of ['/', '/works', '/connected', '/speaking-notes', '/guides/connect', '#connect', 'https://github.com/OrionArchitekton',
    'https://www.linkedin.com/in/danmercede/', 'https://evil.example/connect', 'https://orionintelligenceagency.com.evil.example/', '', '   ',
    'javascript:alert(1)', 'tel:+15555550100']) {
    assert.equal(classifyCtaHref(href), null, `must not classify: ${href}`);
  }
});

test('classifyCtaHref maps OIA conversion links to host+path only, dropping UTM tags and fragments', () => {
  assert.deepEqual(
    classifyCtaHref('https://www.orionintelligenceagency.com/readiness-scan?utm_source=danmercede.com&utm_medium=hub_cta#x'),
    { kind: 'oia', destination: 'orionintelligenceagency.com/readiness-scan' },
  );
  assert.deepEqual(classifyCtaHref('https://www.orionintelligenceagency.com/ai-reliability'), { kind: 'oia', destination: 'orionintelligenceagency.com/ai-reliability' });
});

// Review 2026-12-04: evidence and source links to OIA pages (sitemap, insights,
// case studies on /proof) are not inquiries; they stay measurable but separable.
test('classifyCtaHref separates OIA reference links from OIA conversion links', () => {
  assert.deepEqual(classifyCtaHref('https://www.orionintelligenceagency.com/sitemap-0.xml'), { kind: 'oia_reference', destination: 'orionintelligenceagency.com/other' });
  assert.deepEqual(classifyCtaHref('https://www.orionintelligenceagency.com/case-studies'), { kind: 'oia_reference', destination: 'orionintelligenceagency.com/other' });
  assert.deepEqual(classifyCtaHref('https://www.orionintelligenceagency.com/?utm_source=danmercede.com'), { kind: 'oia_reference', destination: 'orionintelligenceagency.com/' });
  assert.deepEqual(classifyCtaHref('https://www.orionintelligenceagency.com/alex%40example.com'), { kind: 'oia_reference', destination: 'orionintelligenceagency.com/other' });
});

test('classifyCtaHref maps every mailto to a bare "mailto" destination (never the address or subject)', () => {
  assert.deepEqual(classifyCtaHref('mailto:contact@danmercede.com'), { kind: 'email', destination: 'mailto' });
  assert.deepEqual(classifyCtaHref('MAILTO:contact@danmercede.com?subject=Speaking%20inquiry'), { kind: 'email', destination: 'mailto' });
});

// Review 2026-12-05: the site has no booking links and the privacy text does not
// name them, so booking hosts are not a CTA kind.
test('classifyCtaHref does not classify booking hosts', () => {
  assert.equal(classifyCtaHref('https://calendly.com/someone/30min?email=a@b.co'), null);
  assert.equal(classifyCtaHref('https://cal.com/x'), null);
});

// Review 2026-12-05: a relative href resolves against the page it sits on, the
// way the browser navigates, not against the site root.
test('classifyCtaHref resolves relative hrefs against the given page URL', () => {
  const page = 'https://www.danmercede.com/guides/some-guide';
  assert.equal(classifyCtaHref('connect', page), null, 'navigates to /guides/connect, not /connect');
  assert.deepEqual(classifyCtaHref('../connect', page), { kind: 'connect', destination: '/connect' });
  assert.deepEqual(classifyCtaHref('/speaking', page), { kind: 'speaking', destination: '/speaking' });
  assert.equal(classifyCtaHref('#connect', 'https://www.danmercede.com/connect'), null, 'a same-page fragment is never a CTA');
});

test('ctaClickParams builds the event params and redacts the page address', () => {
  const params = ctaClickParams({
    href: '/connect?topic=implementation&work=proctor',
    label: '  Scope   reliability work ',
    location: 'works_fold',
    pageHref: 'https://www.danmercede.com/works/proctor?email=a%40b.co&utm_source=li#top',
  });
  assert.deepEqual(params, {
    cta_kind: 'connect',
    cta_destination: '/connect',
    cta_location: 'works_fold',
    cta_label: 'Scope reliability work',
    page_location: 'https://www.danmercede.com/works/proctor',
  });
  assert.equal(ctaClickParams({ href: '/works', label: 'Work', location: 'nav', pageHref: 'https://www.danmercede.com/' }), null);
});

test('ctaClickParams never forwards an email address, even from a link label or location', () => {
  const params = ctaClickParams({ href: 'mailto:contact@danmercede.com', label: 'contact@danmercede.com', location: 'x@y.z', pageHref: 'https://www.danmercede.com/connect' })!;
  assert.equal(params.cta_label, 'email address');
  assert.equal(params.cta_location, 'content');
  assert.doesNotMatch(JSON.stringify(params), /@/);
});

// Review 2026-12-04: a visitor-controlled source address (an address-bearing path
// on the 404 shell, or a double-encoded email in a campaign tag) must not ride along.
test('ctaClickParams drops an encoded email address from the page path or campaign tags', () => {
  const onPath = ctaClickParams({ href: '/connect', label: 'Contact', location: 'nav', pageHref: 'https://www.danmercede.com/alex%40example.com' })!;
  assert.equal(onPath.page_location, 'https://www.danmercede.com/other');
  const doubleEncoded = ctaClickParams({ href: '/connect', label: 'Contact', location: 'nav',
    pageHref: 'https://www.danmercede.com/guides/a?utm_source=li&utm_content=alex%2540example.com' })!;
  assert.equal(doubleEncoded.page_location, 'https://www.danmercede.com/guides/other');
});

// Review 2026-12-05 (HIGH): the source page is built from a known route or a
// published slug. Unknown paths are bucketed and no query value (campaign tags
// included) is sent, so a visitor-typed value such as a phone number cannot ride along.
test('ctaClickParams page_location is a known route with no query string', () => {
  const at = (pageHref: string) => ctaClickParams({ href: '/connect', label: 'Contact', location: 'nav', pageHref })!.page_location;
  const guide = GUIDES_META[0].slug;
  assert.equal(at('https://www.danmercede.com/'), 'https://www.danmercede.com/');
  assert.equal(at('https://www.danmercede.com/?utm_source=li&utm_content=555-0100'), 'https://www.danmercede.com/');
  assert.equal(at('https://www.danmercede.com/works/?utm_campaign=x'), 'https://www.danmercede.com/works/');
  assert.equal(at('https://www.danmercede.com/speaking#topics'), 'https://www.danmercede.com/speaking');
  assert.equal(at(`https://www.danmercede.com/guides/${guide}?utm_term=555-0100`), `https://www.danmercede.com/guides/${guide}`);
  assert.equal(at('https://www.danmercede.com/guides/555-0100'), 'https://www.danmercede.com/guides/other');
  assert.equal(at('https://www.danmercede.com/notes/555-0100'), 'https://www.danmercede.com/notes/other');
  assert.equal(at('https://www.danmercede.com/works/proctor/555-0100'), 'https://www.danmercede.com/works/proctor');
  assert.equal(at('https://www.danmercede.com/555-0100'), 'https://www.danmercede.com/other');
  assert.equal(at('https://www.danmercede.com/about/555-0100'), 'https://www.danmercede.com/other');
  for (const p of ['/?utm_content=555-0100', '/guides/555-0100', '/555-0100']) {
    assert.doesNotMatch(at(`https://www.danmercede.com${p}`), /555|\?/);
  }
});

// Review 2026-12-05 (round 3): a first segment that names a built-in object
// property is an unknown path, never a lookup that throws.
test('routeForAnalytics buckets paths that name built-in object properties without throwing', () => {
  for (const p of ['/constructor', '/__proto__', '/toString', '/hasOwnProperty/x', '/valueOf/constructor']) {
    assert.equal(routeForAnalytics(p), '/other', p);
  }
  assert.equal(routeForAnalytics('/guides/constructor'), '/guides/other');
  assert.equal(routeForAnalytics('/works/__proto__'), '/works/other');
  assert.doesNotThrow(() => ctaClickParams({ href: '/connect', label: 'Contact', location: 'command_palette', pageHref: 'https://www.danmercede.com/constructor' }));
});

// Review 2026-12-05 (round 3): only /works/:slug/* renders a page for a deeper
// path; anywhere else an extra segment is the 404 shell, not the published page.
test('routeForAnalytics accepts extra segments only under /works', () => {
  const guide = GUIDES_META[0].slug;
  assert.equal(routeForAnalytics(`/guides/${guide}`), `/guides/${guide}`);
  assert.equal(routeForAnalytics(`/guides/${guide}/`), `/guides/${guide}`);
  assert.equal(routeForAnalytics(`/guides/${guide}/missing`), '/guides/other');
  assert.equal(routeForAnalytics('/works/proctor/demo/step'), '/works/proctor');
  assert.equal(routeForAnalytics('/works/not-a-work/demo'), '/works/other');
});

// PR 280 follow-up (finding 2): a works slug counts as that work only when the
// router renders a published page for it (WORKS_SHOWCASE_SUMMARIES, the source
// WorkDetailPage reads). A slug listed in WORKS with no page is the 404 shell.
test('routeForAnalytics knows a works slug only when it has a published page', () => {
  const published = new Set(WORKS_SHOWCASE_SUMMARIES.map((w) => w.slug));
  for (const slug of published) assert.equal(routeForAnalytics(`/works/${slug}`), `/works/${slug}`, slug);
  const listedOnly = WORKS.map((w) => w.slug).filter((slug) => !published.has(slug));
  assert.ok(listedOnly.includes('orbit-impact-lens'), 'fixture: orbit-impact-lens is listed with no page');
  for (const slug of listedOnly) {
    assert.equal(routeForAnalytics(`/works/${slug}`), '/works/other', slug);
    assert.equal(routeForAnalytics(`/works/${slug}/demo`), '/works/other', slug);
  }
  // The router normalizes the slug's case, so the published page is the one counted.
  assert.equal(routeForAnalytics('/works/Proctor'), '/works/proctor');
});

// PR 280 follow-up (finding 3): page_view sends the browser pathname as is, so
// cta_click page_location keeps the same trailing-slash form on every route.
test('ctaClickParams page_location keeps the page_view trailing-slash form', () => {
  const guide = GUIDES_META[0].slug;
  const at = (pageHref: string) => ctaClickParams({ href: '/connect', label: 'Contact', location: 'nav', pageHref })!.page_location;
  const pageView = (pageHref: string) => redactUrlForAnalytics(pageHref);
  for (const p of ['/', '/about', '/about/', '/works', '/works/', '/works/proctor', '/works/proctor/',
    `/guides/${guide}`, `/guides/${guide}/`, '/speaking/', '/connect/', '/about//']) {
    const href = `https://www.danmercede.com${p}`;
    assert.equal(at(href), pageView(href), p);
  }
  assert.equal(at('https://www.danmercede.com/works/proctor/?utm_source=li'), 'https://www.danmercede.com/works/proctor/');
  // Review 2026-12-05 (PR 284 cycle 2): the slash form is kept only when the cleaned
  // route is the page's own path. A dropped work sub-path or a case-folded slug does
  // not split the work into two values.
  for (const p of ['/works/proctor/demo', '/works/proctor/demo/', '/works/proctor/demo//', '/works/Proctor/']) {
    assert.equal(at(`https://www.danmercede.com${p}`), 'https://www.danmercede.com/works/proctor', p);
  }
  // Review 2026-12-05 (PR 284): a bucket never equals a page_view path, so it stays
  // one value and is not split by the slash form of the unknown path.
  for (const p of ['/missing', '/missing/', '/missing///', '/555-0100/']) {
    assert.equal(at(`https://www.danmercede.com${p}`), 'https://www.danmercede.com/other', p);
  }
  assert.equal(at('https://www.danmercede.com/works/orbit-impact-lens/'), 'https://www.danmercede.com/works/other');
  assert.equal(at('https://www.danmercede.com/guides/555-0100/'), 'https://www.danmercede.com/guides/other');
  assert.equal(at('https://www.danmercede.com/guides/555-0100//'), 'https://www.danmercede.com/guides/other');
  assert.equal(at('https://www.danmercede.com/works/proctor/555-0100'), 'https://www.danmercede.com/works/proctor');
});

// Review 2026-12-05 (round 3): GA4 fills page_referrer from document.referrer,
// which can hold a same-site URL with a visitor-typed query. cta_click sends a
// cleaned page_referrer: a known route for this site, the origin only for any
// other site, a fixed value when it cannot be read (issue 322), and nothing when there
// is no referrer.
test('ctaClickParams sends a cleaned page_referrer', () => {
  const ref = (referrer: string | null | undefined) =>
    ctaClickParams({ href: '/connect', label: 'Contact', location: 'nav', pageHref: 'https://www.danmercede.com/connect', referrer });
  const guide = GUIDES_META[0].slug;
  assert.equal(ref('https://www.danmercede.com/?utm_content=555-0100')!.page_referrer, 'https://www.danmercede.com/');
  assert.equal(ref(`https://www.danmercede.com/guides/${guide}?q=alex%40example.com#x`)!.page_referrer, `https://www.danmercede.com/guides/${guide}`);
  assert.equal(ref('https://www.danmercede.com/555-0100')!.page_referrer, 'https://www.danmercede.com/other');
  assert.equal(ref('https://danmercede.com/speaking')!.page_referrer, 'https://www.danmercede.com/speaking');
  assert.equal(ref('https://www.linkedin.com/in/someone/?trk=555-0100')!.page_referrer, 'https://www.linkedin.com/');
  assert.equal(ref('http://news.example:8080/item?id=555-0100')!.page_referrer, 'http://news.example:8080/');
  // Issue 322: the same reading of a referrer as the page context.
  assert.equal(ref('not a url')!.page_referrer, '(redacted)');
  assert.equal(ref('android-app://com.example/')!.page_referrer, 'android-app://com.example/');
  for (const none of ['', null, undefined]) {
    assert.equal('page_referrer' in ref(none)!, false, `no page_referrer for ${String(none)}`);
  }
});

test('installCtaClickTracking sends the cleaned document referrer', () => {
  const dom = new JSDOM('<!doctype html><html><body><a id="c" href="/connect">Contact</a></body></html>',
    { url: 'https://www.danmercede.com/works', referrer: 'https://www.danmercede.com/?utm_content=555-0100' });
  const win = dom.window as unknown as Window & { gtag?: (...a: unknown[]) => void };
  const calls: unknown[][] = [];
  win.gtag = (...a: unknown[]) => { calls.push(a); };
  win.document.addEventListener('click', (e) => e.preventDefault());
  const uninstall = installCtaClickTracking(win);
  win.document.getElementById('c')!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  uninstall();
  assert.equal((calls[0][2] as Record<string, unknown>).page_referrer, 'https://www.danmercede.com/');
  assert.doesNotMatch(JSON.stringify(calls), /555/);
});

// Review 2026-12-05: a value that is still changing at the decode limit is
// treated as carrying an address (fail closed), and a label is checked decoded.
test('ctaClickParams drops an encoded or over-encoded email address from the label', () => {
  const label = (l: string) => ctaClickParams({ href: '/connect', label: l, location: 'nav', pageHref: 'https://www.danmercede.com/' })!.cta_label;
  assert.equal(label('alex%40example.com'), 'connect');
  assert.equal(label('alex%252540example.com'), 'connect');
  assert.equal(label(`alex%${'25'.repeat(12)}40example.com`), 'connect', 'still changing at the decode limit: rejected');
  assert.equal(label('Contact Dan'), 'Contact Dan');
  assert.equal(label('100% of the work'), '100% of the work', 'a stray percent sign is ordinary text');
});

// Review 2026-12-05 (PRRT_kwDOQ-1Kjc7AENJM): an escape can swallow the separator
// between digit groups (415%555%0132 decodes to 415U5\x0132), so the label is also
// checked as it is sent, the way the URL cleaner checks a path.
test('ctaClickParams drops a phone number whose separators are percent escapes from the label', () => {
  const label = (l: string) => ctaClickParams({ href: '/connect', label: l, location: 'nav', pageHref: 'https://www.danmercede.com/' })!.cta_label;
  for (const l of ['Call 415%555%0132', 'Call 415%5550132', '415%555%0132', 'Call 415%555%2D0132', 'Call 415%2E555%0132',
    'Call %28415%29%555%0132', 'Call 415%555%2E0132', 'Call %28415%29555%2D0132']) {
    assert.equal(label(l), 'connect', l);
  }
  assert.equal(label('Read the 2026 guide'), 'Read the 2026 guide');
  assert.equal(label('Contact Dan'), 'Contact Dan');
  assert.equal(label('Scope reliability work'), 'Scope reliability work');
  assert.equal(label('100% of the work'), '100% of the work');
});

// Review 2026-12-05: an OIA link that cites evidence (the /proof operating-entity
// source points at the OIA contact page) is a reference, not an inquiry.
test('a data-cta-kind="reference" marker classifies an OIA link as oia_reference', () => {
  const ref = ctaClickParams({ href: 'https://www.orionintelligenceagency.com/contact', label: 'check it', location: 'content',
    pageHref: 'https://www.danmercede.com/proof', reference: true })!;
  assert.deepEqual([ref.cta_kind, ref.cta_destination], ['oia_reference', 'orionintelligenceagency.com/other']);
  const plain = ctaClickParams({ href: 'https://www.orionintelligenceagency.com/contact', label: 'Contact OIA', location: 'content',
    pageHref: 'https://www.danmercede.com/proof' })!;
  assert.deepEqual([plain.cta_kind, plain.cta_destination], ['oia', 'orionintelligenceagency.com/contact']);
  const dom = makeDom('<main><a id="e" data-cta-kind="reference" href="https://www.orionintelligenceagency.com/contact">check it</a></main>',
    'https://www.danmercede.com/proof');
  const fromAnchor = ctaClickFromAnchor(dom.window.document.getElementById('e')!, dom.window.location.href)!;
  assert.deepEqual([fromAnchor.cta_kind, fromAnchor.cta_destination], ['oia_reference', 'orionintelligenceagency.com/other']);
});

test('ctaClickFromAnchor resolves a relative href against the page it sits on', () => {
  const dom = makeDom('<main><a id="rel" href="connect">Contact</a><a id="up" href="../connect">Contact</a></main>',
    'https://www.danmercede.com/guides/some-guide');
  const doc = dom.window.document;
  assert.equal(ctaClickFromAnchor(doc.getElementById('rel')!, dom.window.location.href), null);
  assert.equal(ctaClickFromAnchor(doc.getElementById('up')!, dom.window.location.href)!.cta_kind, 'connect');
});

test('the /proof evidence source links carry the reference marker', () => {
  const app = read('App.tsx');
  const block = app.slice(app.indexOf('(c.sources ?? []).map('), app.indexOf('(c.sources ?? []).map(') + 900);
  assert.match(block, /data-cta-kind="reference"/);
});

test('ctaClickParams caps label length and falls back to the kind when the label is empty', () => {
  const long = ctaClickParams({ href: '/speaking', label: 'x'.repeat(300), location: 'footer', pageHref: 'https://www.danmercede.com/' })!;
  assert.equal(long.cta_label.length, 80);
  const empty = ctaClickParams({ href: '/speaking', label: '', location: 'footer', pageHref: 'https://www.danmercede.com/' })!;
  assert.equal(empty.cta_label, 'speaking');
});

// ---------------------------------------------------------------------------
// DOM: location comes from the nearest data-cta-location, else the landmark;
// label from data-cta-label, else the link text. One delegated listener sends
// exactly one cta_click per qualifying click and nothing for other links.
// ---------------------------------------------------------------------------

function makeDom(body: string, url = 'https://www.danmercede.com/works?q=secret') {
  return new JSDOM(`<!doctype html><html><body>${body}</body></html>`, { url });
}

test('ctaClickFromAnchor reads data-cta-location / data-cta-label and falls back to landmarks', () => {
  const dom = makeDom(`
    <header><nav><a id="nav" href="/connect">Contact</a>
      <div data-cta-location="nav_mobile"><a id="mob" data-cta-label="Contact" href="/connect"><span>Contact</span><span>06</span></a></div></nav></header>
    <main><section data-cta-location="works_availability"><a id="avail" href="/connect">Get in touch</a></section>
      <p><a id="body" href="https://www.orionintelligenceagency.com/readiness-scan">Request a Readiness Scan.</a></p></main>
    <footer><a id="foot" href="/speaking">Speaking</a></footer>`);
  const doc = dom.window.document;
  const page = dom.window.location.href;
  const at = (id: string) => ctaClickFromAnchor(doc.getElementById(id)!, page)!;
  assert.equal(at('nav').cta_location, 'nav');
  assert.deepEqual([at('mob').cta_location, at('mob').cta_label], ['nav_mobile', 'Contact']);
  assert.deepEqual([at('avail').cta_location, at('avail').cta_label], ['works_availability', 'Get in touch']);
  assert.deepEqual([at('body').cta_location, at('body').cta_kind], ['content', 'oia']);
  assert.deepEqual([at('foot').cta_location, at('foot').cta_destination], ['footer', '/speaking']);
  assert.equal(at('nav').page_location, 'https://www.danmercede.com/works');
});

test('installCtaClickTracking sends one cta_click per qualifying primary click and is removable', () => {
  const dom = makeDom('<main><a id="c" href="/connect"><span id="inner">Contact Dan</span></a><a id="w" href="/works">Work</a></main>');
  const win = dom.window as unknown as Window & { gtag?: (...a: unknown[]) => void };
  const calls: unknown[][] = [];
  win.gtag = (...a: unknown[]) => { calls.push(a); };
  // Block jsdom navigation so the test stays on the page.
  win.document.addEventListener('click', (e) => e.preventDefault());
  const uninstall = installCtaClickTracking(win);
  const click = (id: string, init: MouseEventInit = {}) =>
    win.document.getElementById(id)!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init }));

  click('inner');
  click('w');
  click('c', { button: 2 });
  assert.equal(calls.length, 1, 'exactly one event: non-CTA and secondary clicks send nothing');
  assert.equal(calls[0][0], 'event');
  assert.equal(calls[0][1], 'cta_click');
  assert.deepEqual(
    { ...(calls[0][2] as Record<string, unknown>), debug_mode: undefined },
    { cta_kind: 'connect', cta_destination: '/connect', cta_location: 'content', cta_label: 'Contact Dan', page_location: 'https://www.danmercede.com/works', debug_mode: undefined },
  );

  // Review 2026-12-04: a middle-click opens the link in a new tab (auxclick).
  win.document.getElementById('c')!.dispatchEvent(new dom.window.MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }));
  assert.equal(calls.length, 2, 'middle-click counts once');
  assert.deepEqual(
    [calls[1][0], calls[1][1], { ...(calls[1][2] as Record<string, unknown>), debug_mode: undefined }],
    ['event', 'cta_click', { cta_kind: 'connect', cta_destination: '/connect', cta_location: 'content', cta_label: 'Contact Dan', page_location: 'https://www.danmercede.com/works', debug_mode: undefined }],
    'the middle-click payload is the same cta_click',
  );
  win.document.getElementById('w')!.dispatchEvent(new dom.window.MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }));
  win.document.getElementById('c')!.dispatchEvent(new dom.window.MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 2 }));
  assert.equal(calls.length, 2, 'a middle-click on a non-CTA link, or a right auxclick, sends nothing');

  uninstall();
  click('c');
  win.document.getElementById('c')!.dispatchEvent(new dom.window.MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }));
  assert.equal(calls.length, 2, 'no events after uninstall');
});

test('installCtaClickTracking is a no-op without gtag (dev, preview, unconfigured)', () => {
  const dom = makeDom('<a id="c" href="/connect">Contact</a>');
  const win = dom.window as unknown as Window;
  win.document.addEventListener('click', (e) => e.preventDefault());
  const uninstall = installCtaClickTracking(win);
  assert.doesNotThrow(() => win.document.getElementById('c')!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })));
  uninstall();
});

// ---------------------------------------------------------------------------
// Wiring guards: the listener mounts inside the production/consent-gated GA
// component only, and the command palette (which navigates without an anchor)
// reports its Contact jump through the same helper.
// ---------------------------------------------------------------------------

test('Analytics.tsx installs the cta_click listener inside the gaConfig-gated GoogleAnalytics component', () => {
  const src = read('components/Analytics.tsx');
  assert.match(src, /installCtaClickTracking\(window\)/);
  const gaComponent = src.slice(src.indexOf('const GoogleAnalytics'), src.indexOf('const Analytics ='));
  assert.match(gaComponent, /if \(!gaConfig \|\| visitorOptedOut\(window\)\) return;\s*return installCtaClickTracking\(window\)/, 'listener must sit behind the gaConfig gate and the privacy signal');
});

test('the command palette reports CTA navigations through ctaClickParams', () => {
  const src = read('components/CommandPalette.tsx');
  assert.match(src, /ctaClickParams\(/);
  assert.match(src, /trackEvent\(\s*window\s*,\s*['"]cta_click['"]/);
  // PR 286: the in-app referrer the page context set, not the entry page's.
  assert.match(src, /referrer:\s*analyticsReferrer\(window\)/);
});

// Review 2026-12-05 (round 3): navigation never depends on analytics. The palette's
// tracking call sits in its own try/catch, before onClose and navigate.
test('the command palette isolates its cta_click call from navigation', () => {
  const src = read('components/CommandPalette.tsx');
  const activate = src.slice(src.indexOf('const activate = '), src.indexOf('onClose();', src.indexOf('const activate = ')));
  assert.match(activate, /try\s*\{[\s\S]*?ctaClickParams\([\s\S]*?trackEvent\([\s\S]*?\}\s*catch\s*\{/);
});

test('every mapped CTA source site carries a data-cta-location', () => {
  const app = read('App.tsx');
  for (const loc of ['nav_mobile', 'home_hero', 'home_speaking', 'home_implementation', 'ecosystem_venture', 'ecosystem_readiness',
    'proof_readiness', 'proof_runnable_callout', 'proof_commercial', 'case_study', 'works_outbound_rail', 'works_availability',
    'thoughts_routing', 'connect_direct_email', 'connect_intents', 'connect_readiness_note']) {
    assert.match(app, new RegExp(`data-cta-location="${loc}"`), `App.tsx missing data-cta-location="${loc}"`);
  }
  assert.match(read('components/SpeakingView.tsx'), /data-cta-location="speaking_hero"/);
  assert.match(read('components/SpeakingView.tsx'), /data-cta-location="speaking_workshops"/);
  assert.match(read('components/SpeakingResources.tsx'), /data-cta-location="speaking_resources"/);
  assert.match(read('components/WorkShowcasePage.tsx'), /data-cta-location="works_fold"/);
  assert.match(read('components/ArticleEngagement.tsx'), /data-cta-location="guide_journey"/);
});

// The email signup form posts to Buttondown's embed-subscribe endpoint. Its submit
// is a newsletter intent: the destination is bucketed (no username, no query) and
// the event never carries the address typed into the form.
test('classifyCtaHref buckets the Buttondown embed-subscribe action as a newsletter intent', () => {
  assert.deepEqual(
    classifyCtaHref('https://buttondown.com/api/emails/embed-subscribe/some_list?email=private%40example.com'),
    { kind: 'newsletter', destination: 'buttondown.com/embed-subscribe' },
  );
  assert.equal(classifyCtaHref('https://buttondown.com/some_list'), null);
  assert.equal(classifyCtaHref('https://buttondown.com.example.org/api/emails/embed-subscribe/x'), null);
  const params = ctaClickParams({
    href: 'https://buttondown.com/api/emails/embed-subscribe/some_list',
    label: 'Join email list',
    location: 'guide_signup',
    pageHref: 'https://www.danmercede.com/guides/claude-code-controls-grok-bot',
  });
  assert.deepEqual(params, {
    cta_kind: 'newsletter',
    cta_destination: 'buttondown.com/embed-subscribe',
    cta_location: 'guide_signup',
    cta_label: 'Join email list',
    page_location: 'https://www.danmercede.com/guides/claude-code-controls-grok-bot',
  });
});
