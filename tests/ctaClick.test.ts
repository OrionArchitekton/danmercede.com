import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { classifyCtaHref, ctaClickParams, ctaClickFromAnchor, installCtaClickTracking } from '../analytics/ctaClick';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

// ---------------------------------------------------------------------------
// cta_click: one GA4 event per click on a link that leads to an inquiry path
// (/connect, /speaking, the OIA site, email, or a booking page). Measurement
// only: it never carries an email address, a query string, or a fragment.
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

test('classifyCtaHref recognizes booking hosts by host only', () => {
  assert.deepEqual(classifyCtaHref('https://calendly.com/someone/30min?email=a@b.co'), { kind: 'booking', destination: 'calendly.com' });
  assert.deepEqual(classifyCtaHref('https://cal.com/x'), { kind: 'booking', destination: 'cal.com' });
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
    page_location: 'https://www.danmercede.com/works/proctor?utm_source=li',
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
  assert.equal(onPath.page_location, 'https://www.danmercede.com/');
  const doubleEncoded = ctaClickParams({ href: '/connect', label: 'Contact', location: 'nav',
    pageHref: 'https://www.danmercede.com/guides/a?utm_source=li&utm_content=alex%2540example.com' })!;
  assert.equal(doubleEncoded.page_location, 'https://www.danmercede.com/guides/a?utm_source=li');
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
  assert.match(gaComponent, /if \(!gaConfig\) return;\s*return installCtaClickTracking\(window\)/, 'listener must sit behind the gaConfig gate');
});

test('the command palette reports CTA navigations through ctaClickParams', () => {
  const src = read('components/CommandPalette.tsx');
  assert.match(src, /ctaClickParams\(/);
  assert.match(src, /trackEvent\(\s*window\s*,\s*['"]cta_click['"]/);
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
