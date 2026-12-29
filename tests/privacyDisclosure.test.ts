import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PRIVACY_SECTIONS } from '../constants';
import { isCfBeaconSafeReferrer, shouldLoadCfBeacon } from '../analytics/cfBeacon';
import { ctaClickParams } from '../analytics/ctaClick';
import { analyticsPageContext, redactUrlForAnalytics, resolveGaConfig } from '../analytics/gaConfig';
import { guideNextStep } from '../analytics/guideJourney';
import { visitorOptedOut } from '../analytics/privacySignals';
import { ROUTE_META } from '../seoMeta';
import { YOUTUBE_EMBED_ORIGIN, YOUTUBE_THUMB_ORIGIN } from '../components/GuideVideo';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => fs.readFileSync(path.join(projectRoot, rel), 'utf8');

/**
 * Regression guard for the 2026-09-29 site audit (privacy finding).
 *
 * The /privacy page said the site used no behavioral tracking and collected no
 * personal data, while GA4 ran with analytics_storage granted and Vercel Web
 * Analytics + Speed Insights were mounted. The copy and the code were written
 * separately, so nothing noticed when they diverged. These tests derive what the
 * disclosure MUST say from the analytics code itself.
 */

const policyText = () => PRIVACY_SECTIONS.map((s) => `${s.heading}\n${s.body}`).join('\n\n');

test('the privacy policy has content to check', () => {
  assert.ok(PRIVACY_SECTIONS.length >= 3, 'expected a multi-section privacy policy');
  for (const s of PRIVACY_SECTIONS) {
    assert.ok(s.heading.trim() && s.body.trim(), 'every section needs a heading and a body');
  }
});

test('when GA4 runs with analytics storage granted, the policy discloses it and does not deny tracking', () => {
  const cfg = resolveGaConfig('G-TEST123');
  // Positive control: a well-formed id must enable GA, or this test checks nothing.
  assert.ok(cfg, 'resolveGaConfig must enable GA for a well-formed measurement id');

  const text = policyText();
  if (cfg!.consentDefaults.analytics_storage === 'granted') {
    assert.match(text, /Google Analytics/, 'analytics storage is granted, so GA4 must be named');
    assert.match(text, /cookie/i, 'GA4 sets first-party cookies when analytics storage is granted');
  }
  for (const denial of [
    /do not use (?:advertising or )?behavioral tracking/i,
    /do not collect personal data/i,
    /strictly for essential technical functionality/i,
  ]) {
    assert.doesNotMatch(text, denial, `the policy must not claim ${denial} while analytics runs`);
  }
});

test('the policy names the Vercel analytics packages the site imports', () => {
  const component = read('components/Analytics.tsx');
  const text = policyText();
  const packages: [RegExp, string][] = [
    [/from\s+['"]@vercel\/analytics\/react['"]/, 'Vercel Web Analytics'],
    [/from\s+['"]@vercel\/speed-insights\/react['"]/, 'Vercel Speed Insights'],
  ];
  for (const [importRe, name] of packages) {
    assert.equal(text.includes(name), importRe.test(component), `${name} disclosure must match the integration`);
  }
});

test('the /privacy page renders the tested policy, not a separate copy', () => {
  const app = read('App.tsx');
  assert.match(app, /PRIVACY_SECTIONS\.map\(/, 'PrivacyPage must render PRIVACY_SECTIONS');
  assert.doesNotMatch(app, /behavioral tracking cookies/, 'the old inline privacy copy must be gone');
});

test('the privacy claims about GA4 settings match gaConfig.ts', () => {
  const cfg = resolveGaConfig('G-TEST123')!;
  const text = policyText();
  const claimsIpAnon = /IP anonymization is on/.test(text);
  assert.equal(claimsIpAnon, cfg.configParams.anonymize_ip === true, 'IP anonymization claim must match configParams.anonymize_ip');
  const adsOff =
    cfg.consentDefaults.ad_storage === 'denied' &&
    cfg.consentDefaults.ad_personalization === 'denied' &&
    cfg.consentDefaults.ad_user_data === 'denied';
  const claimsAdsOff = /advertising storage, ad personalization, and ad user data are turned off/.test(text);
  assert.equal(claimsAdsOff, adsOff, 'the ads-off claim must match the three ad consent defaults');
});

// Each GA event the site sends, and the phrase that discloses it.
const EVENT_DISCLOSURES: Record<string, RegExp> = {
  page_view: /page views/,
  generate_lead: /clicking Contact triage, Speaking inquiry links, or Orion Intelligence Agency Readiness Scan links/,
  connect_click: /clicking the LinkedIn link/,
  gate_simulator_run: /running the gate simulator/,
  hydration_error: /technical error report/,
  guide_next_step: /following links from a guide/,
  cta_click: /clicking any link to Contact, Speaking, Orion Intelligence Agency, or email/,
};

// Every first-party source file, not a hand-picked list: an event sent from a
// file the scan skipped would ship undisclosed.
function sourceFiles(dir = projectRoot): string[] {
  const skip = new Set(['node_modules', 'tests', 'build', 'dist', '.git', 'public', 'vendor']);
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return skip.has(e.name) ? [] : sourceFiles(path.join(dir, e.name));
    return /\.(ts|tsx)$/.test(e.name) && !/\.generated\.ts$/.test(e.name) ? [path.join(dir, e.name)] : [];
  });
}

test('every analytics event the site sends is disclosed', () => {
  const names = new Set<string>();
  for (const file of sourceFiles()) {
    const src = fs.readFileSync(file, 'utf8');
    for (const m of src.matchAll(/trackEvent\([^,]+,\s*['"]([a-z_]+)['"]/g)) names.add(m[1]);
    for (const m of src.matchAll(/gtag\??\.?\(\s*['"]event['"],\s*['"]([a-z_]+)['"]/g)) names.add(m[1]);
  }
  assert.ok(names.has('generate_lead') && names.has('page_view'), 'expected the known events (positive control)');
  const text = policyText();
  for (const name of names) {
    const phrase = EVENT_DISCLOSURES[name];
    assert.ok(phrase, `event "${name}" is sent but has no disclosure entry; add it to the policy and this map`);
    assert.match(text, phrase, `event "${name}" is not described in the privacy policy`);
  }
});

test('the automatic page-view hit is disclosed', () => {
  const component = read('components/Analytics.tsx');
  assert.match(component, /'page_view'/, 'expected Analytics.tsx to send page_view (positive control)');
  assert.match(policyText(), /page views/, 'Analytics.tsx sends page_view on every route change; the policy must say so');
});

// 2026-09-29 review: the choices section must not imply that cookie controls stop
// every analytics tool when the Vercel tools keep running without those cookies.
test('the stated choices match which tools they actually stop', () => {
  const choices = PRIVACY_SECTIONS.find((s) => /choices/i.test(s.heading));
  assert.ok(choices, 'expected a Your Choices section');
  const component = read('components/Analytics.tsx');
  if (/@vercel\/analytics|@vercel\/speed-insights/.test(component)) {
    assert.match(choices!.body, /do(es)? not stop Vercel/i, 'say that cookie controls leave the Vercel tools running');
    assert.match(choices!.body, /blocks analytics scripts/i, 'name a choice that stops every tool');
  }
  // 2026-09-29 final review: blocking or deleting cookies resets GA's identifiers, but
  // gtag still sends page views, so no sentence may say a cookie control stops GA.
  const sentences = choices!.body.split(/(?<=\.)\s+/);
  for (const sentence of sentences.filter((x) => /stops Google Analytics/i.test(x))) {
    assert.doesNotMatch(sentence, /cookies/i, `cookie controls do not stop GA: "${sentence}"`);
  }
  assert.ok(
    sentences.some((x) => /opt-out add-on/i.test(x) && /stops Google Analytics/i.test(x)),
    'name the choice that does stop Google Analytics',
  );
});

// Guide video player (specs/guide-video-embed-spec.md, AC7). The hosts come from the
// player's own constants, so moving the player to another host without updating the
// policy fails here.
test('the guide video player is disclosed, naming every YouTube host it contacts', () => {
  const app = read('App.tsx');
  assert.match(app, /<GuideVideo\b/, 'expected the guide page to mount the player (positive control)');
  const text = policyText();
  assert.match(text, /YouTube/);
  for (const origin of [YOUTUBE_THUMB_ORIGIN, YOUTUBE_EMBED_ORIGIN]) {
    const host = new URL(origin).hostname.replace(/^www\./, '');
    assert.ok(text.includes(host), `the player contacts ${host}; the policy must name it`);
  }
  assert.match(text, /until you press play/i, 'the policy says the player loads only on a press');
  assert.match(text, /preview image/i, 'the policy says what loads at rest');
});

// Cloudflare Web Analytics beacon (analytics/cfBeacon.ts). If the component can
// load the beacon, the analytics section names it in one plain sentence: it uses
// no cookies, what it measures, and that it receives the full page address and
// referrer (the GA query-string removal does not apply to it).
const CF_BEACON_SENTENCE =
  'This site also uses Cloudflare Web Analytics, which uses no cookies and stores nothing in your browser, to count page views and measure how fast pages load; Cloudflare receives each page address as your browser reports it, including any query string, and the address of the page you came from.';

test('the Cloudflare Web Analytics beacon is disclosed in the analytics section when the site can load it', () => {
  const component = read('components/Analytics.tsx');
  const beacon = read('analytics/cfBeacon.ts');
  const integrated = /ensureCfBeacon\(/.test(component) && /static\.cloudflareinsights\.com/.test(beacon);
  assert.ok(integrated, 'expected Analytics.tsx to load the Cloudflare beacon (positive control)');
  const analytics = PRIVACY_SECTIONS.find((s) => /Analytics and Cookies/.test(s.heading));
  assert.ok(analytics, 'expected the Analytics and Cookies section');
  assert.ok(analytics!.body.includes(CF_BEACON_SENTENCE), 'the beacon sentence must sit in the analytics section');
  // It follows the GA query-string sentence, so the reader sees the contrast.
  assert.ok(
    analytics!.body.indexOf('is removed before it is sent.') < analytics!.body.indexOf(CF_BEACON_SENTENCE),
    'the beacon sentence follows the GA query-string sentence',
  );
  assert.doesNotMatch(CF_BEACON_SENTENCE, /[\u2013\u2014\u2015]/);
});

// Proof case pages (/proof/cases/<slug>) mount the same player, so the policy must say
// the notice covers them too, not only guide pages.
test('the video notice covers every page kind that mounts the player', () => {
  const app = read('App.tsx');
  const casePage = app.slice(app.indexOf('const ProofCasePage = '), app.indexOf('const WorksPage = '));
  assert.match(casePage, /<GuideVideo\b/, 'expected the case page to mount the player (positive control)');
  const notice = PRIVACY_SECTIONS.find((s) => /Embedded Videos/.test(s.heading));
  assert.ok(notice, 'expected the Embedded Videos section');
  assert.match(read('components/SpeakingExtras.tsx'), /<GuideVideo\b/, 'expected /speaking to mount the player (positive control)');
  assert.match(notice!.body, /guide, case, and speaking pages/i, 'the notice must name case and speaking pages as well as guide pages');
});

// The email signup form sends cta_click on submit. The policy must say so, and must
// say the address typed into the form is not part of the event.
test('the signup form submit event is disclosed', () => {
  const signup = read('components/EmailSignup.tsx');
  assert.match(signup, /onSubmit=\{onSubmit\}/, 'expected the signup form to record its submit (positive control)');
  const text = policyText();
  assert.match(text, /submitting the email signup form \(which records the page section and that the form was sent, never the address you typed\)/);
  // It follows the sentence about Google's own record, so it names its subject.
  assert.match(text, /The events I added measure clicks and form submissions, not completed subscriptions or inquiries\./);
});

test('guide continuation disclosure names every destination kind guideNextStep sends', () => {
  const src = read('analytics/guideJourney.ts');
  assert.match(src, /kind = 'oia'/, 'expected guideNextStep to count OIA (positive control)');
  assert.match(policyText(), /following links from a guide to another guide, a project, an example, the simulator, the newsletter, Contact, or Orion Intelligence Agency\./);
});

// 2026-12-21 review: the signup form and the Cloudflare beacon are live, so the policy
// must describe them in the present tense, not as something that may be switched on.
test('the policy describes live services in the present tense and carries an effective date', () => {
  const text = policyText();
  for (const stale of [/when enabled/i, /when active/i, /embed is enabled/i, /may also use/i]) {
    assert.doesNotMatch(text, stale, `stale conditional wording: ${stale}`);
  }
  assert.match(text, /Effective [A-Z][a-z]+ \d{1,2}, 20\d{2}\./, 'the policy names its effective date');
});

// With Global Privacy Control or Do Not Track the site loads no analytics. The sentence
// is checked against the code that decides it, so neither can change alone.
test('the privacy-signal sentence matches the code', () => {
  const choices = PRIVACY_SECTIONS.find((s) => /choices/i.test(s.heading))!;
  assert.ok(choices.body.includes(
    'If your browser sends a Global Privacy Control or Do Not Track signal when a page loads, this site loads neither Google Analytics nor Cloudflare Web Analytics, and no page view or click is counted.',
  ), 'the choices section says what happens with a signal');
  assert.doesNotMatch(policyText(), /does not act on either one/i);
  // The pages are static, so a signal that comes only with the request is not seen.
  assert.ok(choices.body.includes(
    'The page can only act on a signal your browser shows it. A few unusual browser setups send it only with the request, and those are not recognized.',
  ), 'the choices section names the limit');
  assert.equal(visitorOptedOut({ navigator: {} }), false, 'nothing shown to the page, nothing recognized');

  const page = (navigator: Record<string, unknown>, referrer = '') => ({
    navigator,
    location: { hostname: 'www.danmercede.com', search: '', href: 'https://www.danmercede.com/' },
    document: { referrer, head: { appendChild: (n: unknown) => n }, createElement: () => ({ defer: false, src: '', setAttribute() {} }), querySelector: () => null },
  });
  const token = '0'.repeat(32); // well-formed, belongs to no site
  assert.equal(shouldLoadCfBeacon(token, page({})), true, 'positive control: the beacon loads without a signal');
  for (const navigator of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) {
    assert.equal(visitorOptedOut({ navigator }), true);
    assert.equal(shouldLoadCfBeacon(token, page(navigator)), false);
  }
  assert.match(read('components/Analytics.tsx'), /if \(!gaConfig \|\| visitorOptedOut\(window\)\) return;\s*ensureGtagLoaded\(gaConfig\);/);
});

// What a page view carries, and what replaces the previous page when its site name seems
// to hold personal data.
test('the page-view and referrer sentences match the code', () => {
  const text = policyText();
  const component = read('components/Analytics.tsx');
  assert.match(component, /page_title: document\.title/, 'positive control: the title is sent');
  assert.match(text, /Page views record the address and title of the page, campaign tags, and the page you came from;/);
  assert.doesNotMatch(text, /campaign tags only/);

  assert.ok(text.includes(
    'If the name of the site you came from seems to contain a phone number or an email address, Google Analytics gets "(redacted)" instead, and Cloudflare Web Analytics does not load on that page.',
  ));
  const sent = (referrer: string) => analyticsPageContext({ location: { href: 'https://www.danmercede.com/' }, document: { referrer } }).page_referrer;
  assert.equal(sent('https://news.example/'), 'https://news.example/', 'positive control: the page before is sent');
  for (const referrer of ['https://555-010-0199.example.org/', 'https://alex-doe-at-example-com.referrer.example/']) {
    assert.equal(sent(referrer), '(redacted)');
    assert.equal(isCfBeaconSafeReferrer(referrer), false);
  }
});

// What our own click events carry, and what Google's own outside-link event adds. The
// second part was read from Google's real script on 2026-12-22 (every request blocked):
// its link_url keeps the query string and drops the fragment.
test('the click-event sentences match the code', () => {
  const text = policyText();
  assert.ok(text.includes(
    "The click events I added record which guide or link you clicked, what kind of page it leads to, its path, and where on this site you clicked. They leave out the link's query string and fragment, your email address, and anything you typed into a form. Google's own record of a link to another site holds the link's address, including its query string.",
  ), 'the analytics section describes both kinds of click event');
  assert.doesNotMatch(text, /non-personal routing context/);

  const query = '?utm_source=danmercede&q=typed-0177#part-0177';
  const click = ctaClickParams({
    href: `https://www.orionintelligenceagency.com/readiness-scan${query}`, label: 'Readiness Scan', location: 'footer',
    pageHref: 'https://www.danmercede.com/about?x=typed-0177', referrer: '',
  });
  assert.deepEqual(click, {
    cta_kind: 'oia', cta_destination: 'orionintelligenceagency.com/readiness-scan', cta_location: 'footer',
    cta_label: 'Readiness Scan', page_location: 'https://www.danmercede.com/about',
  });
  assert.deepEqual(guideNextStep('/guides/build-a-supervisor-agent', `/works/schemafit/${query}`), {
    guide_slug: 'build-a-supervisor-agent', destination_kind: 'project', destination_path: '/works/schemafit',
  });
  const email = ctaClickParams({ href: 'mailto:alex@example.com?subject=typed-0177', label: 'alex@example.com', pageHref: 'https://www.danmercede.com/connect' });
  assert.doesNotMatch(JSON.stringify(email), /alex|typed-0177/, 'no email address');

  // Every lead event names a method and an intent, never a form value.
  const calls = ['App.tsx', 'components/ConnectComposer.tsx', 'components/SpeakingResources.tsx', 'components/SpeakingView.tsx']
    .flatMap((file) => [...read(file).matchAll(/trackEvent\(window, '(?:generate_lead|connect_click)', \{([^}]*)\}/g)].map((m) => m[1]));
  assert.ok(calls.length >= 9, `the lead events were found: ${calls.length}`);
  for (const args of calls) {
    const keys = args.split(',').map((part) => part.trim().split(':')[0].trim()).filter(Boolean);
    assert.deepEqual(keys.filter((key) => key !== 'method' && key !== 'intent'), [], args);
  }
  assert.match(read('components/EmailSignup.tsx'), /ctaClickParams\(\{\s*href: config\.actionUrl,\s*label: SUBMIT_LABEL,\s*location,\s*pageHref: window\.location\.href,/);
});

test('the sentence about query strings speaks of page addresses only', () => {
  const text = policyText();
  assert.ok(text.includes("any other part of a page address's query string is removed before it is sent."));
  assert.doesNotMatch(text, /query string of a link is removed/);
  assert.equal(
    redactUrlForAnalytics('https://www.danmercede.com/speaking?q=typed-0177&utm_source=linkedin'),
    'https://www.danmercede.com/speaking?utm_source=linkedin',
  );
});

// Every method the contact form can send has its button, so a fourth one cannot ship
// while the page still says three.
test('the contact form has exactly the three measured buttons the policy counts', () => {
  const methods = new Set([...read('components/ConnectComposer.tsx').matchAll(/'(composer_[a-z]+)'/g)].map((m) => m[1]));
  assert.deepEqual([...methods].sort(), ['composer_copy', 'composer_gmail', 'composer_mailto']);
  assert.match(policyText(), /which of the three buttons you used/);
});

// Google's help: answer 11593727 (approximate geolocation, browser and device
// information) and answer 12017362 (city worked out from the IP address, screen size).
test('the policy says Google Analytics receives browser, device and approximate location', () => {
  const analytics = PRIVACY_SECTIONS.find((s) => /Analytics and Cookies/.test(s.heading))!.body;
  const own = analytics.indexOf('Google Analytics also records some actions on its own:');
  const device = analytics.indexOf('It also receives information about your browser and device, such as the type of device and the screen size, and an approximate location, such as your city, worked out from your IP address.');
  assert.ok(own > -1 && device > own, 'it follows the sentence on what Google Analytics records on its own');
});

// Google's help, answer 1011397: support staff can access the data, and shared data is
// aggregated with other sites and apps to help create features and publications.
test('the policy names both uses the data sharing settings allow', () => {
  assert.ok(policyText().includes(
    'My Google Analytics settings do let Google use the data for technical support. They also let Google mix it with data from many other sites and apps, so that it does not identify you, and use the result to create features and reports about whole industries.',
  ), 'the analytics section names both uses');
});

// The simulator records which scenario and which of its two run conditions was shown.
// tests/guideJourneyDom.test.ts presses the real buttons and pins the same two fields.
test('the simulator sentence matches what the simulator sends', () => {
  const simulator = read('components/GateSimulator.tsx');
  const sent = simulator.match(/'gate_simulator_run', \{([\s\S]*?)\n    \}\);/)![1];
  const keys = [...sent.matchAll(/(\w+): (?!\{)/g)].map((m) => m[1]);
  assert.deepEqual(keys, ['scenario', 'outcome_mode', 'page_location']);
  assert.match(simulator, /type OutcomeMode = 'clean' \| 'drift';/, 'two run conditions');
  assert.match(simulator, />\s*Clean run\s*</);
  assert.match(simulator, />\s*Trigger failure mode\s*</);
  assert.ok(policyText().includes(
    'running the gate simulator (which records the scenario and whether it was a clean run or a failure),',
  ), 'the list of interactions says what the simulator records');
});

test('site search is off in Google Analytics: the policy and the runbook say the same', () => {
  const policy = policyText();
  assert.doesNotMatch(policy, /search words when a page address/);
  assert.match(policy, /Effective December 29, 2026\./);
  assert.ok(policy.includes(
    'Changed on December 29, 2026: Google Analytics no longer records search words from page addresses.',
  ));
  assert.match(read('docs/runbooks/analytics-observability.md'), /turn\s+OFF "Site search"/);
});
