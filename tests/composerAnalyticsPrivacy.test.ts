import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

// The /connect Quick Inquiry Composer must never let visitor-typed draft text (name,
// organization, message, or the subject built from them) reach Google Analytics.
//
// GA4 Enhanced Measurement collects outbound clicks with the full destination URL as
// link_url, read from the clicked anchor's href. A composer link whose href carries
// the draft (su/body/subject query) would therefore ship the draft to GA on click,
// before anything is sent. This test drives the site's real gtag stub (createGtag)
// and real cta_click listener (installCtaClickTracking), plus a conservative model
// of Enhanced Measurement: every click on an anchor that leaves the page host,
// mailto included, is recorded with link_url = the anchor's href at click time,
// before any page handler can run. Every dataLayer command is serialized as the
// request payload GA would receive, and no typed value may appear in it.
//
// Fake data only.
const PAGE_URL = 'https://www.danmercede.com/connect';
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: PAGE_URL });
const globals = globalThis as Record<string, unknown>;
globals.window = dom.window;
globals.document = dom.window.document;
globals.IS_REACT_ACT_ENVIRONMENT = true;
if (!('navigator' in globalThis)) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true });
}

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { createGtag } = await import('../analytics/gaConfig');
const { installCtaClickTracking } = await import('../analytics/ctaClick');
const composerModule = await import('../components/ConnectComposer');
const { PRIVACY_SECTIONS } = await import('../constants');
const ConnectComposer = composerModule.default;

const TYPED = {
  name: 'Test Person 0123',
  organization: 'Sample Works 0456',
  message: 'hello example 5550123',
};

// Every form a typed value can take inside a GA request: raw, percent-encoded, form
// encoded, plus each value's distinctive digits on their own.
function leakNeedles(): string[] {
  const values = [TYPED.name, TYPED.organization, TYPED.message];
  const needles = new Set<string>(['0123', '0456', '5550123']);
  for (const v of values) {
    needles.add(v);
    needles.add(encodeURIComponent(v));
    needles.add(new URLSearchParams({ v }).toString().slice(2));
    for (const word of v.split(' ')) if (word.length >= 4) needles.add(word);
  }
  // "hello", "Test", "Person", "Sample", "Works", "example" never appear in GA
  // payloads for this page otherwise; the digits above are the strongest signal.
  return [...needles];
}

type Win = typeof dom.window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
const win = dom.window as Win;

function installAnalytics() {
  win.dataLayer = [];
  const gtag = createGtag(win);
  win.gtag = gtag;
  gtag('consent', 'default', { ad_storage: 'denied', analytics_storage: 'granted' });
  gtag('config', 'G-FAKEMEASURE', { anonymize_ip: true, send_page_view: false });
  const removeCta = installCtaClickTracking(win as unknown as Parameters<typeof installCtaClickTracking>[0]);
  // Enhanced Measurement outbound-click model (capture phase: it sees the href as it
  // is at click time, before any React handler can preventDefault or rewrite it).
  const onEnhancedClick = (event: MouseEvent) => {
    const target = event.target as Element | null;
    const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const url = new URL(anchor.href, PAGE_URL);
    if (url.host === new URL(PAGE_URL).host) return;
    gtag('event', 'click', { link_url: anchor.href, link_domain: url.hostname || url.protocol, outbound: true });
  };
  win.document.addEventListener('click', onEnhancedClick, true);
  return () => {
    removeCta();
    win.document.removeEventListener('click', onEnhancedClick, true);
  };
}

// The payload GA receives for each command pushed to dataLayer.
function requestPayloads(): string[] {
  return (win.dataLayer ?? []).map((entry) => JSON.stringify(Array.from(entry as ArrayLike<unknown>)));
}

function typeInto(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof win.HTMLTextAreaElement ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new win.Event('input', { bubbles: true }));
}

function findLink(container: HTMLElement, label: string): HTMLAnchorElement {
  const link = [...container.querySelectorAll('a')].find((a) => (a.textContent ?? '').trim() === label);
  assert.ok(link, `composer must render the "${label}" link`);
  return link as HTMLAnchorElement;
}

test('composer draft text never reaches a GA payload, and both drafts still open prefilled', async () => {
  const container = win.document.getElementById('root') as HTMLElement;
  const removeAnalytics = installAnalytics();
  const opened: Array<{ url: string; newTab: boolean }> = [];
  const windowOpens: unknown[][] = [];
  const originalOpen = win.open;
  win.open = ((...args: unknown[]) => { windowOpens.push(args); return null; }) as typeof win.open;
  const opener = (composerModule as Record<string, unknown>).composerDraftOpener as
    | { open: (url: string, newTab: boolean) => void }
    | undefined;
  const originalOpener = opener?.open;
  if (opener) opener.open = (url, newTab) => { opened.push({ url, newTab }); };

  const root = createRoot(container);
  try {
    await React.act(async () => { root.render(React.createElement(ConnectComposer)); });
    const mailLink = findLink(container, 'Open in email app');
    const gmailLink = findLink(container, 'Compose in Gmail');
    const hrefsBefore = [mailLink.getAttribute('href'), gmailLink.getAttribute('href')];

    await React.act(async () => {
      typeInto(container.querySelector('#inquiry-name') as HTMLInputElement, TYPED.name);
      typeInto(container.querySelector('#inquiry-org') as HTMLInputElement, TYPED.organization);
      typeInto(container.querySelector('#inquiry-message') as HTMLTextAreaElement, TYPED.message);
    });
    assert.match(container.textContent ?? '', /Test Person 0123/, 'typing must reach the composer (subject line)');

    const before = win.dataLayer!.length;
    await React.act(async () => { mailLink.click(); });
    await React.act(async () => { gmailLink.click(); });
    const clickPayloads = requestPayloads().slice(before);

    // The model really ran: each click produced an outbound-click hit with a link_url.
    const outbound = clickPayloads.filter((p) => p.includes('"link_url"'));
    assert.equal(outbound.length, 2, 'both composer links must be seen as outbound clicks');

    // 1. No typed value, in any encoding, in any GA payload.
    const needles = leakNeedles();
    for (const payload of requestPayloads()) {
      for (const needle of needles) {
        assert.equal(payload.includes(needle), false, `GA payload leaks typed text "${needle}": ${payload}`);
      }
    }

    // 2. The anchors never carry the draft: their hrefs do not change as the visitor types.
    assert.deepEqual([mailLink.getAttribute('href'), gmailLink.getAttribute('href')], hrefsBefore,
      'composer hrefs must be static, so outbound-click collection cannot read the draft');

    // 3. The site's own cta_click for the mailto link sends only fixed values.
    const cta = clickPayloads.filter((p) => p.includes('"cta_click"'));
    assert.equal(cta.length, 1, 'the mailto link keeps its single cta_click');
    assert.match(cta[0], /"cta_destination":"mailto"/);
    assert.match(cta[0], /"cta_label":"Open in email app"/);

    // 4. The drafts still open prefilled with the typed text.
    assert.equal(windowOpens.length, 0, 'drafts open through composerDraftOpener only');
    assert.equal(opened.length, 2, 'each click must open its draft');
    const [mail, gmail] = opened;
    assert.equal(mail.newTab, false);
    assert.match(mail.url, /^mailto:contact@danmercede\.com\?/);
    const mailParams = new URLSearchParams(mail.url.split('?')[1]);
    assert.equal(mailParams.get('subject'), `Speaking inquiry: ${TYPED.name} (${TYPED.organization})`);
    assert.match(mailParams.get('body') ?? '', /hello example 5550123/);
    assert.match(mailParams.get('body') ?? '', /Test Person 0123 \| Sample Works 0456/);
    assert.equal(gmail.newTab, true);
    const gmailUrl = new URL(gmail.url);
    assert.equal(gmailUrl.origin + gmailUrl.pathname, 'https://mail.google.com/mail/');
    assert.equal(gmailUrl.searchParams.get('view'), 'cm');
    assert.equal(gmailUrl.searchParams.get('to'), 'contact@danmercede.com');
    assert.equal(gmailUrl.searchParams.get('su'), `Speaking inquiry: ${TYPED.name} (${TYPED.organization})`);
    assert.match(gmailUrl.searchParams.get('body') ?? '', /hello example 5550123/);
  } finally {
    await React.act(async () => { root.unmount(); });
    removeAnalytics();
    win.open = originalOpen;
    if (opener && originalOpener) opener.open = originalOpener;
  }
});

test('an empty message opens nothing and still leaks nothing', async () => {
  const container = win.document.getElementById('root') as HTMLElement;
  const removeAnalytics = installAnalytics();
  const opened: string[] = [];
  const opener = (composerModule as Record<string, unknown>).composerDraftOpener as
    | { open: (url: string, newTab: boolean) => void }
    | undefined;
  const originalOpener = opener?.open;
  if (opener) opener.open = (url) => { opened.push(url); };
  const root = createRoot(container);
  try {
    await React.act(async () => { root.render(React.createElement(ConnectComposer)); });
    await React.act(async () => {
      typeInto(container.querySelector('#inquiry-name') as HTMLInputElement, TYPED.name);
    });
    await React.act(async () => { findLink(container, 'Compose in Gmail').click(); });
    assert.deepEqual(opened, [], 'no draft opens without a message');
    assert.match(container.textContent ?? '', /Write a short message first/);
    for (const payload of requestPayloads()) {
      for (const needle of leakNeedles()) assert.equal(payload.includes(needle), false, `GA payload leaks "${needle}"`);
    }
  } finally {
    await React.act(async () => { root.unmount(); });
    removeAnalytics();
    if (opener && originalOpener) opener.open = originalOpener;
  }
});

// Review 2026-12-05 (PR 299): a middle-click on a composer link must open the
// prefilled draft too (not the static href), and a throwing analytics callback must
// never stop the draft from opening.
async function renderTyped(container: HTMLElement) {
  const root = createRoot(container);
  await React.act(async () => { root.render(React.createElement(ConnectComposer)); });
  await React.act(async () => {
    typeInto(container.querySelector('#inquiry-name') as HTMLInputElement, TYPED.name);
    typeInto(container.querySelector('#inquiry-org') as HTMLInputElement, TYPED.organization);
    typeInto(container.querySelector('#inquiry-message') as HTMLTextAreaElement, TYPED.message);
  });
  return root;
}

test('a middle-click opens the prefilled draft instead of the static href, and leaks nothing', async () => {
  const container = win.document.getElementById('root') as HTMLElement;
  const removeAnalytics = installAnalytics();
  const opened: Array<{ url: string; newTab: boolean }> = [];
  const opener = composerModule.composerDraftOpener;
  const originalOpener = opener.open;
  opener.open = (url, newTab) => { opened.push({ url, newTab }); };
  const root = await renderTyped(container);
  try {
    const before = win.dataLayer!.length;
    const prevented: boolean[] = [];
    for (const label of ['Compose in Gmail', 'Open in email app']) {
      const event = new win.MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
      await React.act(async () => { findLink(container, label).dispatchEvent(event); });
      prevented.push(event.defaultPrevented);
    }
    assert.deepEqual(prevented, [true, true], 'middle-click must not follow the static href');
    assert.equal(opened.length, 2, 'middle-click must open each prefilled draft');
    assert.equal(opened[0].newTab, true);
    assert.equal(new URL(opened[0].url).searchParams.get('su'), `Speaking inquiry: ${TYPED.name} (${TYPED.organization})`);
    assert.match(opened[1].url, /^mailto:contact@danmercede\.com\?subject=/);
    for (const payload of requestPayloads().slice(before)) {
      for (const needle of leakNeedles()) assert.equal(payload.includes(needle), false, `GA payload leaks "${needle}"`);
    }
  } finally {
    await React.act(async () => { root.unmount(); });
    removeAnalytics();
    opener.open = originalOpener;
  }
});

test('a throwing analytics callback never stops the draft from opening', async () => {
  const container = win.document.getElementById('root') as HTMLElement;
  const opened: string[] = [];
  const opener = composerModule.composerDraftOpener;
  const originalOpener = opener.open;
  opener.open = (url) => { opened.push(url); };
  win.gtag = () => { throw new Error('analytics failure (fixture)'); };
  const root = await renderTyped(container);
  try {
    for (const label of ['Compose in Gmail', 'Open in email app']) {
      await React.act(async () => {
        try { findLink(container, label).click(); } catch { /* jsdom reports handler errors */ }
      });
    }
    assert.equal(opened.length, 2, 'both drafts open even when gtag throws');
  } finally {
    await React.act(async () => { root.unmount(); });
    delete win.gtag;
    opener.open = originalOpener;
  }
});

// n1863 follow-up (2026-12-17): /connect now leads with AI reliability audits (an OIA
// route, not a composer route), so the composer must not default to a role inquiry.
// The hiring route stays available when a visitor picks it.
test('the composer defaults to a speaking inquiry unless the hiring route is chosen', async () => {
  const container = win.document.getElementById('root') as HTMLElement;
  const preview = () => {
    const match = (container.textContent ?? '').match(/Subject:\s*(\w+ inquiry)/);
    return match ? match[1] : null;
  };
  for (const [intent, expected] of [
    [undefined, 'Speaking inquiry'],
    ['implementation', 'Speaking inquiry'],
    ['employment', 'Role inquiry'],
  ] as const) {
    const root = createRoot(container);
    try {
      await React.act(async () => {
        root.render(React.createElement(ConnectComposer, intent ? { activeIntentId: intent } : {}));
      });
      assert.equal(preview(), expected, `intent ${intent ?? '(none)'}`);
    } finally {
      await React.act(async () => { root.unmount(); });
    }
  }
});

// Issue 311: the copy said no form data goes to third-party servers, while the
// Gmail link carries the whole draft to Google. The words must say so.
test('the composer copy says that Compose in Gmail gives Google the text', () => {
  const source = readFileSync(new URL('../components/ConnectComposer.tsx', import.meta.url), 'utf8');
  assert.match(source, /Compose in Gmail opens Gmail with your draft, so Google receives the text\./);
  assert.doesNotMatch(source, /without sending form data/i);
});

// The privacy page says what the three buttons of the contact form send to Google
// Analytics. Press each one with the real component and compare.
test('each button of the contact form sends the button and the topic only, and the privacy page says so', async () => {
  const container = win.document.getElementById('root') as HTMLElement;
  const removeAnalytics = installAnalytics();
  const opener = composerModule.composerDraftOpener;
  const originalOpener = opener.open;
  opener.open = () => {};
  const nav = globalThis.navigator as unknown as Record<string, unknown>;
  const originalClipboard = Object.getOwnPropertyDescriptor(nav, 'clipboard');
  const copied: string[] = [];
  Object.defineProperty(nav, 'clipboard', { configurable: true, value: { writeText: async (text: string) => { copied.push(text); } } });
  const lead = () => (win.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>))
    .filter((args) => args[0] === 'event' && args[1] === 'generate_lead').map((args) => args[2] as Record<string, unknown>);
  const button = (label: RegExp) => {
    const el = [...container.querySelectorAll('a, button')].find((b) => label.test((b.textContent ?? '').trim()));
    assert.ok(el, `the form has a button ${label}`);
    return el as HTMLElement;
  };
  const root = await renderTyped(container);
  try {
    // A topic is selected from the start, so the event carries one even if the visitor picks none.
    await React.act(async () => { button(/^Open in email app$/).click(); });
    assert.deepEqual(lead(), [{ method: 'composer_mailto', intent: 'speaking' }]);
    const topics = container.querySelectorAll<HTMLElement>('[role="group"] button');
    assert.equal(topics.length, 3);
    await React.act(async () => { topics[2].click(); });
    assert.equal(lead().length, 1, 'picking a topic sends nothing by itself');
    await React.act(async () => { button(/^Compose in Gmail$/).click(); });
    await React.act(async () => { button(/^Copy /).click(); });
    assert.equal(copied.length, 1, 'the text was copied (positive control)');
    assert.deepEqual(lead().slice(1), [
      { method: 'composer_gmail', intent: 'collaboration' },
      { method: 'composer_copy', intent: 'collaboration' },
    ]);
    for (const payload of requestPayloads()) {
      for (const needle of leakNeedles()) assert.equal(payload.includes(needle), false, `GA payload leaks "${needle}"`);
    }
  } finally {
    await React.act(async () => { root.unmount(); });
    removeAnalytics();
    opener.open = originalOpener;
    if (originalClipboard) Object.defineProperty(nav, 'clipboard', originalClipboard);
    else delete nav.clipboard;
  }

  const collection = PRIVACY_SECTIONS.find((s) => /Data Collection/.test(s.heading))!.body;
  assert.ok(collection.includes(
    'The form on the Contact page does not send what you type: it opens a draft in Gmail or your email app, or copies the text. Google Analytics records which of the three buttons you used and which topic was selected, never your text.',
  ), 'the data collection section names the button and the topic');
  assert.doesNotMatch(collection, /sends nothing by itself/);
  const analytics = PRIVACY_SECTIONS.find((s) => /Analytics and Cookies/.test(s.heading))!.body;
  assert.ok(analytics.includes('using the buttons of the contact form (which records the button and the topic),'), 'the list of interactions names them too');
});
