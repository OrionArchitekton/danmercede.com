import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import { analyticsPageContext, setAnalyticsPageContext } from '../analytics/gaConfig';
import { ctaClickParams, installCtaClickTracking } from '../analytics/ctaClick';
import { isCfBeaconSafeReferrer } from '../analytics/cfBeacon';
import { REDACTED_REFERRER } from '../analytics/referrerPolicy';
import { THOUGHTS_META } from '../constants.meta.generated';

/**
 * Issue 322: the page context and cta_click cleaned a referrer's path and query but
 * kept its hostname, so a phone number in a subdomain reached both payloads. One
 * policy now reads every referrer. All values here are synthetic (555-01xx numbers,
 * reserved example domains).
 */

const PAGE = 'https://www.danmercede.com/connect';
const pageContext = (referrer: string) =>
  (analyticsPageContext({ location: { href: PAGE }, document: { referrer } }) as { page_referrer?: string }).page_referrer;
const ctaReferrer = (referrer: string | null | undefined) =>
  (ctaClickParams({ href: '/speaking', label: 'Speaking', location: 'nav', pageHref: PAGE, referrer }) as { page_referrer?: string }).page_referrer;

// Arabic-Indic digits: the URL parser writes this host as Punycode.
const FOREIGN_DIGITS = '٥٥٥٠١٠٠١٩٩';

const PERSONAL_HOSTS = [
  // Phone numbers: plain, split by hyphens and dots, split across labels, with a port.
  'https://5550100199.example.com/',
  'https://user-5550100199.example.com/',
  'https://555-010-0199.example.org/',
  'https://555.010.0199.example.org/',
  'http://call-555-01.00199.example.com/',
  'https://555-010.0199-x.example.com:8443/',
  // The same, percent-encoded in the address and in another script.
  'https://%35%35%35%30%31%30%30%31%39%39.example.com/',
  `https://${FOREIGN_DIGITS}.example.com/`,
  // An address spelled out, as a hostname has to write it.
  'https://alex-doe-at-example-com.referrer.example/',
  'https://alex.at.example.com.referrer.example/',
  'https://alex_doe_at_example_com.referrer.example/',
  // Any run of characters that are neither letters nor digits can stand around "at".
  'https://alex(at)example.com.referrer.example/',
  'https://alex+at+example.com.referrer.example/',
  'https://alex~at~example.com.referrer.example/',
  'https://alex.-_at_-.example.com.referrer.example/',
  // The cost of that rule: a shop whose name reads the same way.
  'https://shop-at-home.example.com/',
  // An app referrer whose host carries either.
  'android-app://5550100199/',
  'android-app://alex%40example.com/',
  // An app host keeps its escapes, so a spelled-out address is read at every decode step.
  'android-app://alex%5Fat%5Fexample.com/',
  'android-app://alex%255Fat%255Fexample.com/',
];

const UNREADABLE = [
  'not a url',
  'http://[::1',
  // A real at sign cannot stand in a web hostname: the parser refuses it.
  'https://alex%40example.com.referrer.example/',
  // Punycode that does not decode.
  'https://xn--zz.example.com/',
  // No host at all.
  'about:srcdoc',
  // Only web pages and Android apps have a form this policy knows how to read.
  'ftp://files.example.com/a',
  'ios-app://com.example.app/',
  'chrome-extension://abcdefgh/page.html',
  'capacitor://localhost/',
];

const CLEAN: Array<[string, string, string]> = [
  // [referrer, page context, cta_click]
  ['https://www.google.com/', 'https://www.google.com/', 'https://www.google.com/'],
  ['https://news.example/item?utm_campaign=ed11&id=7', 'https://news.example/item?utm_campaign=ed11', 'https://news.example/'],
  ['https://web2024.example.com/', 'https://web2024.example.com/', 'https://web2024.example.com/'],
  // "at" as part of a word, or as the first label (a country page), is not an address.
  ['https://at.linkedin.com/', 'https://at.linkedin.com/', 'https://at.linkedin.com/'],
  ['https://data-platform.example.com/', 'https://data-platform.example.com/', 'https://data-platform.example.com/'],
  ['https://www.orf.at/', 'https://www.orf.at/', 'https://www.orf.at/'],
  ['android-app://com.example.app/path?x=1', 'android-app://com.example.app/', 'android-app://com.example.app/'],
  ['https://www.danmercede.com/speaking', 'https://www.danmercede.com/speaking', 'https://www.danmercede.com/speaking'],
];

test('a referrer hostname with a phone number or an address is replaced in both payloads', () => {
  assert.equal(REDACTED_REFERRER, '(redacted)');
  for (const referrer of PERSONAL_HOSTS) {
    assert.equal(pageContext(referrer), REDACTED_REFERRER, `page context for ${referrer}`);
    assert.equal(ctaReferrer(referrer), REDACTED_REFERRER, `cta_click for ${referrer}`);
  }
});

// GA fills a missing page_referrer from the raw document.referrer, so leaving the field
// out would send exactly the text that could not be checked.
test('a referrer that cannot be read is replaced, never left out', () => {
  for (const referrer of UNREADABLE) {
    assert.equal(pageContext(referrer), REDACTED_REFERRER, `page context for ${referrer}`);
    assert.equal(ctaReferrer(referrer), REDACTED_REFERRER, `cta_click for ${referrer}`);
  }
});

// The port and the path are sent side by side, so a number split between them is read
// as one, as the Cloudflare beacon already does.
test('a phone number split between the port and the path is replaced', () => {
  for (const referrer of [
    'https://news.example:5550/100199',
    'https://news.example:5550/100/199?utm_source=x',
    'http://news.example:555/item-010-0199',
  ]) {
    assert.equal(isCfBeaconSafeReferrer(referrer), false, `the beacon stays off for ${referrer}`);
  }
  // cta_click sends the origin only, port included, but it follows the same decision: the
  // whole referrer is judged before it is cut down.
  for (const referrer of [
    'https://news.example:5550/100199',
    'https://news.example:5550/100/199?utm_source=x',
    'https://news.example:5550/100?utm_source=199',
  ]) {
    assert.equal(pageContext(referrer), REDACTED_REFERRER, `page context for ${referrer}`);
    assert.equal(ctaReferrer(referrer), REDACTED_REFERRER, `cta_click for ${referrer}`);
  }
  // Clean ones stay: no port, a short path, or words between the digits.
  assert.equal(pageContext('https://news.example/100199'), 'https://news.example/100199');
  assert.equal(pageContext('https://news.example:8443/a'), 'https://news.example:8443/a');
  assert.equal(ctaReferrer('https://news.example:8443/a'), 'https://news.example:8443/');
  assert.equal(pageContext('https://news.example:8443/item/2024'), 'https://news.example:8443/item/2024');
});

// A same-site referrer keeps its path and its campaign tags, so the number can also be
// split over those. The beacon reads them joined; the page context does too.
test('a phone number split over the path and the campaign tags of a referrer is replaced', () => {
  for (const referrer of [
    'https://www.danmercede.com/speaking/555?utm_source=010&utm_campaign=0199',
    'https://www.danmercede.com/speaking?utm_source=555-010&utm_campaign=0199',
  ]) {
    assert.equal(isCfBeaconSafeReferrer(referrer), false, `the beacon stays off for ${referrer}`);
    assert.equal(pageContext(referrer), REDACTED_REFERRER, `page context for ${referrer}`);
    assert.equal(ctaReferrer(referrer), REDACTED_REFERRER, `cta_click for ${referrer}`);
  }
  // Clean campaign tags stay, a published dated slug included.
  const slug = THOUGHTS_META[0].slug;
  for (const clean of [
    'https://www.danmercede.com/speaking?utm_source=linkedin&utm_campaign=ed28&utm_term=2026',
    `https://www.danmercede.com/thoughts/${slug}?utm_source=linkedin&utm_content=${slug}`,
  ]) assert.equal(pageContext(clean), clean);
});

test('no referrer stays no referrer', () => {
  assert.equal(pageContext(''), undefined);
  for (const none of ['', '   ', null, undefined]) assert.equal(ctaReferrer(none), undefined);
});

test('clean referrers pass both payloads, and an app referrer reads the same in each', () => {
  for (const [referrer, context, cta] of CLEAN) {
    assert.equal(pageContext(referrer), context, `page context for ${referrer}`);
    assert.equal(ctaReferrer(referrer), cta, `cta_click for ${referrer}`);
  }
});

test('the Cloudflare beacon reads referrers with the same policy', () => {
  for (const referrer of [...PERSONAL_HOSTS, ...UNREADABLE]) {
    assert.equal(isCfBeaconSafeReferrer(referrer), false, `the beacon must stay off for ${referrer}`);
  }
  for (const [referrer] of CLEAN) {
    // The beacon reports the whole address, so it has its own, stricter path rules.
    const { protocol, host } = new URL(referrer);
    assert.equal(isCfBeaconSafeReferrer(`${protocol}//${host}/`), true, `the beacon may load for ${referrer}`);
  }
});

test('what is handed to gtag holds none of the referrer text', () => {
  for (const referrer of ['https://555-010-0199.example.org/', 'https://alex-doe-at-example-com.referrer.example/']) {
    const dom = new JSDOM('<!doctype html><a id="c" href="/speaking">Speaking</a>', { url: PAGE, referrer });
    const win = dom.window as unknown as Window & { gtag?: (...a: unknown[]) => void };
    const calls: unknown[][] = [];
    win.gtag = (...a: unknown[]) => { calls.push(a); };
    setAnalyticsPageContext(win);
    win.document.addEventListener('click', (e) => e.preventDefault());
    const uninstall = installCtaClickTracking(win);
    win.document.getElementById('c')!.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    uninstall();
    assert.equal(calls.length, 2, 'the page context and the click');
    assert.equal((calls[0][1] as Record<string, unknown>).page_referrer, REDACTED_REFERRER);
    assert.equal((calls[1][2] as Record<string, unknown>).page_referrer, REDACTED_REFERRER);
    assert.doesNotMatch(JSON.stringify(calls), /0199|alex|referrer\.example/);
  }
});
