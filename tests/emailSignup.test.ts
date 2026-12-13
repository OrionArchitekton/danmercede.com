import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// Guide email signup: a Buttondown hosted embed form (verified against Buttondown's
// own embed docs: a plain HTML form POST to /api/emails/embed-subscribe/<username>
// with an email field and embed=1, never fetch). It renders NOTHING unless
// VITE_BUTTONDOWN_USERNAME resolves to a real username, so merging is safe before
// the list is live. Submit sends the site's existing cta_click event with a bucketed
// destination and never the typed address.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'https://www.danmercede.com/guides/claude-code-controls-grok-bot',
});
const globals = globalThis as Record<string, unknown>;
globals.window = dom.window;
globals.document = dom.window.document;
globals.IS_REACT_ACT_ENVIRONMENT = true;
// Node 20 (CI) has no global navigator; react-dom/client reads it at import time.
if (!('navigator' in globalThis)) {
  Object.defineProperty(globalThis, 'navigator', {
    value: dom.window.navigator, configurable: true, writable: true,
  });
}

const React = await import('react');
const { renderToString } = await import('react-dom/server');
const { createRoot } = await import('react-dom/client');
const { MemoryRouter } = await import('react-router-dom');
const { default: GuideEmailSignup } = await import('../components/EmailSignup');

const html = (username?: string) => renderToString(
  React.createElement(MemoryRouter, null, React.createElement(GuideEmailSignup, { username })),
);

test('the guide signup renders nothing when the Buttondown username is unset or a sentinel', () => {
  for (const value of [undefined, '', '  ', 'false', 'placeholder', '../evil']) {
    assert.equal(html(value), '', `username ${JSON.stringify(value)} must render nothing`);
  }
});

test('with a username, the guide signup is a native Buttondown embed form', () => {
  const doc = new JSDOM(html('example_list')).window.document;
  const form = doc.querySelector('form');
  assert.ok(form);
  assert.equal(form.getAttribute('action'), 'https://buttondown.com/api/emails/embed-subscribe/example_list');
  assert.equal(form.getAttribute('method'), 'post');
  assert.equal(form.getAttribute('target'), '_blank');
  const email = form.querySelector('input[type="email"][name="email"][required]');
  assert.ok(email);
  const label = doc.querySelector(`label[for="${email.id}"]`);
  assert.ok(label && label.textContent?.trim(), 'the email field has a visible label');
  assert.ok(form.querySelector('input[type="hidden"][name="embed"][value="1"]'));
  assert.ok(form.querySelector('button[type="submit"]'));
  assert.ok(doc.querySelector('a[href="/privacy"]'), 'the form links the privacy policy');
  assert.ok(doc.querySelector('[aria-live="polite"]'), 'a live region announces the submit status');
});

test('submitting sends one cta_click newsletter event without the address and shows the next step', async () => {
  const container = dom.window.document.getElementById('root') as HTMLElement;
  const calls: unknown[][] = [];
  (dom.window as unknown as { gtag?: (...args: unknown[]) => void }).gtag = (...args: unknown[]) => { calls.push(args); };
  const reactRoot = createRoot(container);
  await React.act(async () => {
    reactRoot.render(React.createElement(MemoryRouter, null, React.createElement(GuideEmailSignup, { username: 'example_list' })));
  });
  const form = container.querySelector('form') as HTMLFormElement;
  const input = form.querySelector('input[type="email"]') as HTMLInputElement;
  input.value = 'reader@example.com';
  // jsdom does not navigate on submit; dispatch the event the browser would fire.
  await React.act(async () => {
    form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  });
  const cta = calls.filter((c) => c[0] === 'event' && c[1] === 'cta_click');
  assert.equal(cta.length, 1);
  const params = cta[0][2] as Record<string, unknown>;
  assert.equal(params.cta_kind, 'newsletter');
  assert.equal(params.cta_destination, 'buttondown.com/embed-subscribe');
  assert.equal(params.cta_location, 'guide_signup');
  assert.doesNotMatch(JSON.stringify(calls), /reader@example\.com|example_list/);
  const status = container.querySelector('[aria-live="polite"]');
  assert.ok(status?.textContent?.trim(), 'the live region shows the next step after submit');
  await React.act(async () => { reactRoot.unmount(); });
});

test('the guide detail page renders the signup after the continuation shelf', () => {
  const app = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const guidePage = app.slice(app.indexOf('const GuideDetailPage'), app.indexOf('const NotesIndexPage'));
  assert.match(guidePage, /<RelatedContentShelf kind="guide"[^>]*\/>\s*<GuideEmailSignup\s*\/>/);
});

test('the site CSP lets guide pages post the form to Buttondown', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const guideRule = vercel.headers.find((h) => h.source === '/(case-studies|thoughts|guides|diagrams|notes)/([^/]+)');
  const csp = guideRule?.headers.find((h) => h.key.toLowerCase() === 'content-security-policy')?.value ?? '';
  const formAction = /form-action ([^;]+)/.exec(csp)?.[1] ?? '';
  assert.match(formAction, /(^|\s)https:\/\/buttondown\.com(\s|$)/);
});

// The form enrolls readers in the existing field-notes list; nothing sends an email
// automatically when a guide publishes. The copy must not promise that.
test('the signup copy does not promise an automatic email for each new guide', () => {
  const text = new JSDOM(html('example_list')).window.document.body.textContent ?? '';
  assert.doesNotMatch(text, /when (they|it|each|a guide|new guides?) (publish|go live|ship)/i);
  assert.doesNotMatch(text, /next guide by email/i);
  assert.match(text, /field notes/i, 'names the list readers actually join');
});

// GA4 Enhanced Measurement "Form interactions" would also send form_start and
// form_submit with the form's destination, beyond the disclosed bucketed event. The
// runbook must say to turn it off before the signup username is set.
test('the analytics runbook turns off GA4 form interactions before the signup is enabled', () => {
  const runbook = fs.readFileSync(path.join(root, 'docs', 'runbooks', 'analytics-observability.md'), 'utf8');
  assert.match(runbook, /turn OFF "Form interactions"/);
  assert.match(runbook, /before setting `VITE_BUTTONDOWN_USERNAME`/);
  assert.doesNotMatch(runbook, /Keep the other Enhanced\s+measurement signals \(scrolls, outbound clicks, site search, etc\.\) ON/);
});
