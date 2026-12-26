import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

import { ABOUT_BIO, AI_RELIABILITY_BRIDGE, CASE_STUDIES, CONTACT_EMAIL, CONTACT_INTENTS, DIAGRAMS, GUIDES, NEWSLETTER, PRIVACY_SECTIONS, PROOF_EVIDENCE, READINESS_SCAN, REFERENCE_ARCHITECTURE_NOTICE, SELECTED_WORK, SPEAKING, UPCOMING_SPEAKING, THOUGHT_LANES, THOUGHTS, WORKS, WORKS_HUB, WORKS_START_HERE, contactHref, featuredEssays } from '../constants';
import { FORBIDDEN_NEEDLES } from './contentBoundaryNeedles';
import { proofAnchorTargetIds } from './proofAnchorTargets';
import { lintExtractability } from '../extractability';
import { RENDERED_ROUTES, collectRoutes } from '../scripts/injectRouteMeta';
import { PROOF_CASES } from '../constants.cases.generated';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = path.join(root, 'build');
const ssrEntry = path.join(root, 'build-ssr', 'entry-server.js');

/**
 * Reads the BUILT output (run after `npm run build`, via `npm run test:built`).
 *
 * Visible initial HTML spec. Seam 1: the built route files. Every published
 * route ships the real page render inside a stamped #root; the not-found file
 * keeps an empty #root. Seam 2: the build's render function, called directly.
 */

const fileFor = (route: string) =>
  route === '/' ? path.join(buildDir, 'index.html') : path.join(buildDir, route.slice(1), 'index.html');

const decode = (html: string) =>
  html.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function rootOf(html: string): { tag: string; inner: string } {
  const open = /<div id="root"[^>]*>/.exec(html);
  assert.ok(open, 'expected a #root');
  const start = open.index + open[0].length;
  const end = html.lastIndexOf('</div>', html.indexOf('</body>'));
  return { tag: open[0], inner: html.slice(start, end) };
}

async function loadRender(): Promise<(url: string) => string> {
  assert.ok(fs.existsSync(ssrEntry), 'run `npm run build` first; this test reads build-ssr/');
  return ((await import(pathToFileURL(ssrEntry).href)) as { render: (url: string) => string }).render;
}

// n1956 (1) offer path: every commercial OIA CTA in the built pages resolves to the
// Track B bridge, and /works offers the OIA audit instead of the five-day readout.
// /connect is out of scope here (PR 314 reorders it).
test('built pages route every commercial OIA CTA through AI_RELIABILITY_BRIDGE.href', () => {
  const commercial: [string, string][] = [
    ['/', 'home_implementation'],
    ['/ecosystem', 'ecosystem_readiness'],
    ['/proof', 'proof_readiness'],
    ['/proof', 'proof_runnable_callout'],
    [`/case-studies/${CASE_STUDIES[0].slug}`, 'case_study'],
    ['/thoughts', 'thoughts_routing'],
    ['/works', 'works_availability'],
    ['/works', 'works_outbound_rail'],
  ];
  for (const [route, loc] of commercial) {
    const doc = new JSDOM(rootOf(fs.readFileSync(fileFor(route), 'utf8')).inner).window.document;
    const anchors = [
      ...doc.querySelectorAll(`a[data-cta-location="${loc}"]`),
      ...doc.querySelectorAll(`[data-cta-location="${loc}"] a`),
    ].filter((a) => /orionintelligenceagency\.com/.test(a.getAttribute('href') ?? ''));
    assert.ok(anchors.length > 0, `${route} ${loc}: an OIA CTA must render`);
    for (const a of anchors) assert.equal(a.getAttribute('href'), AI_RELIABILITY_BRIDGE.href, `${route} ${loc}`);
  }
  for (const route of new Set(commercial.map(([r]) => r))) {
    assert.ok(!rootOf(fs.readFileSync(fileFor(route), 'utf8')).inner.includes(`href="${READINESS_SCAN.href.replace(/&/g, '&amp;')}"`), `${route}: no hub Readiness Scan CTA`);
  }
  const works = decode(rootOf(fs.readFileSync(fileFor('/works'), 'utf8')).inner);
  assert.doesNotMatch(works, /five-day readout|readout on your own logs/i);
});

test('Works links each reference architecture to its published diagram and companion repository', () => {
  const worksPage = rootOf(fs.readFileSync(fileFor('/works'), 'utf8')).inner;
  for (const study of CASE_STUDIES) {
    const route = `/case-studies/${study.slug}`;
    assert.ok(worksPage.includes(`href="${route}"`), `/works must link ${route}`);
    const work = WORKS.find(item => item.slug === study.relatedWorkSlug);
    const diagram = DIAGRAMS.find(item => item.slug === study.relatedDiagramSlug);
    assert.ok(work && diagram, `${study.slug}: both companions must exist in the published catalogs`);
    const studyPage = rootOf(fs.readFileSync(fileFor(route), 'utf8')).inner;
    for (const href of [work.repo, `/diagrams/${diagram.slug}`, study.filePath]) {
      assert.ok(studyPage.includes(`href="${href}"`), `${route} must link ${href}`);
    }
  }
});

test('/thoughts puts the three latest admitted essays ahead of the curated entry points and lanes', () => {
  const html = decode(rootOf(fs.readFileSync(fileFor('/thoughts'), 'utf8')).inner);
  const latest = /<section\b[^>]*aria-labelledby="latest-releases-heading"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  assert.ok(latest, 'Latest releases must ship in the initial HTML');
  assert.match(latest[1], /id="latest-releases-heading"[^>]*>Latest releases<\/h2>/);
  const expected = [...THOUGHTS].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)).slice(0, 3);
  const links = [...latest[1].matchAll(/href="(\/thoughts\/[^"#]+)"/g)].map(m => m[1]);
  assert.deepEqual(links, expected.map(t => `/thoughts/${t.slug}`));
  for (const thought of expected) {
    assert.ok(latest[1].includes(thought.title), `latest title: ${thought.slug}`);
    assert.ok(latest[1].includes(thought.date), `latest date: ${thought.slug}`);
  }
  const end = latest.index + latest[0].length;
  assert.ok(html.indexOf('>Start here</h2>') > end, 'Start here follows Latest releases');
  for (const lane of THOUGHT_LANES) {
    assert.ok(html.indexOf(`>${lane.name}</h2>`) > end, `${lane.name} stays below Latest releases`);
  }
});

test('every rendered route ships its page render, stamped', async () => {
  const render = await loadRender();
  assert.ok(RENDERED_ROUTES.size > 0);
  for (const route of RENDERED_ROUTES) {
    const html = fs.readFileSync(fileFor(route), 'utf8');
    const { tag, inner } = rootOf(html);
    assert.equal(tag, `<div id="root" data-rendered-path="${route}">`);
    assert.equal(inner, render(route), `${route}: the file must carry exactly the build render`);
    assert.equal(html.match(/<h1\b/g)?.length, 1, `${route}: exactly one H1 in the initial HTML`);
    const lint = lintExtractability(html);
    assert.ok(lint.ok, `${route}: ${lint.findings.filter((f) => !f.ok).map((f) => f.detail).join('; ')}`);
  }
});

// Vercel serves /about/ from the same file as /about, and the client hydrates
// it there. The page must render identically at the slashed path, or hydration
// on /about/ would not match the shipped markup.
test('every rendered route renders identically with a trailing slash', async () => {
  const render = await loadRender();
  for (const route of [...RENDERED_ROUTES].filter((r) => r !== '/')) {
    assert.equal(render(`${route}/`), render(route), `${route}/ renders differently from ${route}`);
  }
});

test('/about shows the real biography before any script runs', () => {
  const { inner } = rootOf(fs.readFileSync(fileFor('/about'), 'utf8'));
  const text = decode(inner);
  assert.ok(text.includes(ABOUT_BIO.lead), 'the About lead');
  for (const section of ABOUT_BIO.sections) {
    assert.ok(text.includes(section.heading), `section "${section.heading}"`);
    for (const paragraph of section.paragraphs) assert.ok(text.includes(paragraph), `paragraph "${paragraph.slice(0, 40)}..."`);
  }
});

test('/works and /connect show their full content before any script runs', () => {
  const works = decode(rootOf(fs.readFileSync(fileFor('/works'), 'utf8')).inner);
  const missing = WORKS.filter((w) => !works.includes(w.title)).map((w) => w.title);
  assert.deepEqual(missing, [], 'every project title is in the initial HTML');
  const connect = decode(rootOf(fs.readFileSync(fileFor('/connect'), 'utf8')).inner);
  for (const intent of CONTACT_INTENTS) assert.ok(connect.includes(intent.label), `contact intent "${intent.label}"`);
});

test('the not-found file derives from the empty template, never the rendered homepage', () => {
  const notFound = fs.readFileSync(path.join(buildDir, '404.html'), 'utf8');
  assert.ok(notFound.includes('<div id="root"></div>'));
  assert.doesNotMatch(notFound, /data-rendered-path/);
  assert.match(notFound, /<meta name="robots" content="noindex/, 'the not-found file is noindex');
  assert.match(fs.readFileSync(fileFor('/'), 'utf8'), /<div id="root" data-rendered-path="\/">/, 'the homepage itself is rendered');
});

test('every published route renders at build time, deterministically', async () => {
  const render = await loadRender();
  for (const { path: route } of collectRoutes()) {
    const first = render(route);
    assert.ok(first.length > 0, `${route}: empty render`);
    assert.equal(render(route), first, `${route}: two renders differ, so hydration would not match`);
  }
});

// Slice S4 (headings): every published route's page render must pass the
// extractability checks as if it were already in the rendered-route set, so a
// route can join the set without a heading fix of its own. Rendered-route files
// are also linted as built, above.
test('every published route renders with a clean heading outline', async () => {
  const render = await loadRender();
  const failing: string[] = [];
  for (const route of ['/', ...collectRoutes().map((r) => r.path)]) {
    const html = `<!doctype html><html><body><div id="root" data-rendered-path="${route}">${render(route)}</div></body></html>`;
    const bad = lintExtractability(html).findings.filter((f) => !f.ok);
    if (bad.length) failing.push(`${route}: ${bad.map((f) => f.detail).join('; ')}`);
  }
  assert.deepEqual(failing, []);
});

// Headings lead: no rendered heading is a small capitals label. The source check
// in homepage.test.ts reads class strings as written, so a class that arrives
// through a variable escapes it and two classes in exclusive branches trip it.
// The render has neither problem: every class here is one that actually applies.
const capsLabelHeading = (h: Element) => {
  const classes = (h.getAttribute('class') ?? '').split(/\s+/);
  return classes.includes('uppercase') && classes.some((c) => c.startsWith('tracking-'));
};

test('the rendered capitals-label check reads applied classes (positive control)', () => {
  const dom = new JSDOM('<h2 class="font-mono uppercase tracking-widest">A</h2><h3 class="tracking-tight">B</h3><p class="uppercase tracking-widest">C</p>');
  const hits = [...dom.window.document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(capsLabelHeading);
  assert.deepEqual(hits.map((h) => h.textContent), ['A']);
});

test('no published route renders a heading as a small capitals label', async () => {
  const render = await loadRender();
  const failing: string[] = [];
  let headings = 0;
  for (const route of ['/', ...collectRoutes().map((r) => r.path)]) {
    const dom = new JSDOM(`<!doctype html><html><body>${render(route)}</body></html>`);
    for (const h of dom.window.document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      headings += 1;
      if (capsLabelHeading(h)) failing.push(`${route}: <${h.tagName.toLowerCase()}> ${(h.textContent ?? '').slice(0, 60)}`);
    }
  }
  assert.ok(headings > 100, `expected to check the site's headings, saw ${headings}`);
  assert.deepEqual(failing, []);
});

// The content contracts that once bound the hidden crawl block (homepage,
// works hub, front door, content boundary, proof, privacy, case studies,
// diagrams) bind the render the build ships. Review of #184, 2026-09-29;
// the crawl block itself was retired in S5.
test('the Connect speaking section renders the past NODES talk with its speaker page and no registration link', async () => {
  const home = (await loadRender())('/connect');
  const document = new JSDOM(home).window.document;
  const heading = [...document.querySelectorAll('h3')].find((h) => h.textContent === SPEAKING.event);
  assert.ok(heading, 'Connect: expected the NODES speaking heading');
  const block = heading.closest('#speaking');
  assert.ok(block, 'the speaking heading belongs to a section');
  const hrefs = [...block.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
  assert.ok(hrefs.includes(SPEAKING.href), 'speaking block: the credential-proof link to the speaker page');
  assert.ok(!hrefs.some((h) => h.includes('SpeakerContest')), 'speaking block: no registration link after the event');
});

test('the Connect speaking section renders the upcoming OpsWorld workshop with its schedule proof', async () => {
  const home = (await loadRender())('/connect');
  const document = new JSDOM(home).window.document;
  const heading = [...document.querySelectorAll('h3')].find((h) => h.textContent === UPCOMING_SPEAKING.event);
  assert.ok(heading, 'Connect: expected the OpsWorld speaking heading');
  const block = heading.closest('#speaking');
  assert.ok(block, 'the OpsWorld heading belongs to a section');
  const hrefs = [...block.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
  assert.ok(hrefs.includes(UPCOMING_SPEAKING.href), 'speaking block: the organizer schedule proof link');
});

test('a selected-work card that opens an essay stays in-site and reads "Read the case"', async () => {
  const home = (await loadRender())('/');
  const essayCards = SELECTED_WORK.filter((w) => w.href.startsWith('/thoughts/'));
  assert.ok(essayCards.length > 0, 'expected at least one selected-work card linking an essay');
  for (const w of essayCards) {
    const start = home.indexOf(`<a href="${w.href}"`);
    assert.ok(start >= 0, `homepage: no card anchor for ${w.href}`);
    const card = home.slice(start, home.indexOf('</a>', start));
    assert.doesNotMatch(card.slice(0, card.indexOf('>')), /target=/, `${w.title}: an essay link opens in the same tab`);
    assert.ok(decode(card).includes('Read the case'), `${w.title}: CTA should read "Read the case"`);
  }
});

test('rendered routes keep the content contracts the retired crawl block carried', async () => {
  const render = await loadRender();
  const home = render('/');
  for (const w of SELECTED_WORK) assert.ok(decode(home).includes(w.title), `homepage: selected work ${w.title}`);
  const homeMain = home.slice(home.indexOf('<main'), home.indexOf('</main>'));
  assert.ok(homeMain.length > 0, 'homepage: expected a <main> region');
  // The shared footer names the entity on every page; the homepage body must not.
  assert.doesNotMatch(homeMain, /Orion Apex Capital/, 'homepage: entity-structure copy belongs on /ecosystem');

  const works = render('/works');
  const start = works.slice(works.indexOf('Start here'), works.indexOf('Build: Open Source'));
  const startingLinks = [...start.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
  assert.equal(startingLinks.length, 3, '/works: three starting cards precede the existing lists');
  WORKS_START_HERE.forEach((item, i) => {
    assert.ok(startingLinks[i][1].includes(`href="${item.href}"`), `/works: starting target ${item.href}`);
    assert.ok(decode(startingLinks[i][2]).includes(item.title), `/works: starting title ${item.title}`);
    if (item.description) assert.ok(decode(startingLinks[i][2]).includes(item.description), `/works: starting description ${item.title}`);
  });
  // React Router marks its intercepted links with data-discover. Rewritten
  // microsites require document navigation; the nav supplies a positive control
  // so a router upgrade cannot silently make this regression detector vacuous.
  const nav = works.slice(works.indexOf('<nav'), works.indexOf('</nav>'));
  assert.match(nav, /data-discover=/, 'control: router-managed links remain identifiable');
  assert.doesNotMatch(start, /data-discover=/, '/works: starting cards must make document requests');
  assert.ok(decode(works).includes(WORKS_HUB.pilot), '/works: pilot line');
  assert.ok(decode(works).includes(WORKS_HUB.availability), '/works: availability line');
  for (const e of featuredEssays()) {
    assert.ok(works.includes(`href="/thoughts/${e.slug}"`), `/works: featured essay ${e.slug}`);
    assert.ok(decode(works).includes(e.title), `/works: featured essay title ${e.title}`);
  }
  // /works is a pointer, not a library: no essay paragraph may run on it.
  const worksText = decode(works.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
  for (const t of THOUGHTS) {
    for (const para of t.body.split(/\n\s*\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 120)) {
      assert.ok(!worksText.includes(para.slice(0, 120)), `/works must not host the body of ${t.slug}`);
    }
  }
  assert.ok(works.includes(`href="${WORKS_HUB.signalUrl}"`), '/works: signal link');
  assert.ok(works.includes(`href="${WORKS_HUB.githubUrl}"`), '/works: GitHub link');

  const connect = render('/connect');
  assert.ok(connect.includes(CONTACT_EMAIL), '/connect: the email address');
  for (const intent of CONTACT_INTENTS) {
    assert.ok(decode(connect).includes(intent.label), `/connect: intent ${intent.id}`);
    assert.ok(connect.includes(`href="${contactHref(intent).replace(/&/g, '&amp;')}"`), `/connect: link for ${intent.id}`);
  }

  const about = render('/about');
  for (const r of ABOUT_BIO.recognition) {
    assert.ok(about.includes(`href="${r.href}"`), `/about: recognition link ${r.href}`);
    assert.ok(decode(about).includes(r.label), `/about: recognition label ${r.label}`);
  }
  const aboutText = decode(about.replace(/<[^>]+>/g, ' ')).toLowerCase();
  assert.deepEqual(FORBIDDEN_NEEDLES.filter((n) => aboutText.includes(n)), [], '/about is identity-only: no call-to-action copy');
  // Negative control: the same detector must flag the promotional /connect render,
  // so the /about check above cannot be an always-pass no-op.
  const connectText = decode(connect.replace(/<[^>]+>/g, ' ')).toLowerCase();
  const flagged = FORBIDDEN_NEEDLES.filter((n) => connectText.includes(n));
  assert.ok(flagged.includes('contact dan') && flagged.includes('hiring or team roles'), `detector must flag /connect, got ${JSON.stringify(flagged)}`);

  const proof = render('/proof');
  const proofText = decode(proof);
  for (const phrase of ['Evidence', 'Approach', 'Commercial and speaking']) assert.ok(proofText.includes(phrase), `/proof: "${phrase}"`);
  assert.doesNotMatch(proofText, /engagement sheet/i, '/proof must not promise the retired sheet');
  for (const tier of PROOF_EVIDENCE) {
    for (const c of tier.claims) {
      const probe = c.claim.split(/[.,]/)[0].slice(0, 45);
      assert.ok(proofText.includes(probe), `/proof: claim "${probe}"`);
      for (const src of c.sources ?? []) assert.ok(proof.includes(`href="${src}"`), `/proof: source link ${src}`);
    }
  }

  const privacy = decode(render('/privacy'));
  for (const sec of PRIVACY_SECTIONS) assert.ok(privacy.includes(sec.body), `/privacy: section "${sec.heading}"`);

  assert.ok(CASE_STUDIES.length > 0, 'expected case studies to check');
  for (const study of CASE_STUDIES) {
    const page = decode(render(`/case-studies/${study.slug}`));
    const noticeAt = page.indexOf(REFERENCE_ARCHITECTURE_NOTICE);
    assert.ok(noticeAt >= 0, `${study.slug}: the illustrative-not-client notice`);
    const descriptionAt = page.indexOf(study.description);
    assert.ok(descriptionAt < 0 || noticeAt < descriptionAt, `${study.slug}: the notice must precede the case-study description`);
  }
  for (const d of DIAGRAMS) {
    const page = decode(render(`/diagrams/${d.slug}`));
    assert.ok(page.includes(d.caption) && page.includes(d.alt), `/diagrams/${d.slug}: caption and alt text`);
  }

  const thoughts = decode(render('/thoughts'));
  assert.deepEqual(THOUGHTS.filter((t) => !thoughts.includes(t.title)).map((t) => t.slug), [], '/thoughts lists every essay');
  const guides = decode(render('/guides'));
  assert.deepEqual(GUIDES.filter((g) => !guides.includes(g.title)).map((g) => g.slug), [], '/guides lists every guide');
});

// S3: essays and guides ship their full text in the initial HTML, not a shell.
// Every published essay and guide route is checked (a missing file or body
// fails). The rendered root must carry most of the source's words (markdown
// syntax and figure captions make an exact comparison brittle, so the bar is 80%).
// 2026-09-29 re-audit P2: the newsletter link must reach the rendered page as a
// plain off-site anchor that opens in a new tab: once in the Writing body and
// once in the footer, and only the footer copy on other pages.
test('the newsletter renders as an off-site link on Writing and in the footer', () => {
  const escaped = NEWSLETTER.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const anchor = new RegExp(`<a href="${escaped}" target="_blank" rel="noopener noreferrer"`, 'g');
  const count = (route: string) => (rootOf(fs.readFileSync(fileFor(route), 'utf8')).inner.match(anchor) ?? []).length;
  assert.equal(count('/thoughts'), 3, 'Writing links the newsletter in Start here, FollowFieldNotes, and the footer');
  assert.equal(count('/about'), 1, 'every page carries the footer link');
});

test('every essay and guide ships its full text in the initial HTML', () => {
  const words = (text: string) => text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  const bodies = new Map<string, string | undefined>([
    ...THOUGHTS.map((t) => [`/thoughts/${t.slug}`, (t as { body?: string }).body] as [string, string | undefined]),
    ...GUIDES.map((g) => [`/guides/${g.slug}`, (g as { body?: string }).body] as [string, string | undefined]),
  ]);
  const routes = collectRoutes().map((r) => r.path).filter((p) => /^\/(thoughts|guides)\/./.test(p));
  assert.ok(routes.length > 40, `expected every published essay and guide, found ${routes.length}`);
  const short: string[] = [];
  for (const route of routes) {
    const body = bodies.get(route);
    assert.ok(body && body.trim(), `${route}: published without a body`);
    const root = decode(rootOf(fs.readFileSync(fileFor(route), 'utf8')).inner.replace(/<[^>]+>/g, ' '));
    const source = words(body.replace(/[#*_`>\[\]()!-]/g, ' '));
    if (words(root) < source * 0.8) short.push(`${route}: ${words(root)} of ~${source} words`);
  }
  assert.deepEqual(short, []);
});

// Guide video player (specs/guide-video-embed-spec.md, AC6). Data-driven from the
// corpus, so it asserts the facade the day a guide gains a `youtube:` id. A guide
// without one ships no YouTube host at all; a guide with one ships the facade for its
// id and never the live player (that loads only on a press, in the browser).
test('a guide page carries the video facade only when the guide declares a video', () => {
  assert.ok(GUIDES.length > 0, 'guards against a vacuous pass: the guides corpus is empty');
  for (const g of GUIDES) {
    const route = `/guides/${g.slug}`;
    const html = fs.readFileSync(fileFor(route), 'utf8');
    const inner = rootOf(html).inner;
    assert.ok(!html.includes('youtube-nocookie.com'), `${route}: the live player host must not be in the initial HTML`);
    assert.doesNotMatch(inner, /<iframe\b/i, `${route}: no frame in the initial HTML`);
    if (g.youtube) {
      assert.ok(inner.includes(`src="https://i.ytimg.com/vi/${g.youtube}/hqdefault.jpg"`), `${route}: preview image for ${g.youtube}`);
      assert.match(inner, /<button\b[^>]*aria-label="Play video: [^"]+"/, `${route}: a named play button`);
      assert.ok(inner.includes(`href="https://www.youtube.com/watch?v=${g.youtube}"`), `${route}: the Watch on YouTube fallback link`);
    } else {
      assert.ok(!html.includes('i.ytimg.com'), `${route}: no video declared, so no YouTube image`);
      assert.doesNotMatch(inner, /aria-label="Play video: /, `${route}: no video declared, so no player`);
    }
  }
});

// Re-running the injector without a new `vite build` must change nothing: the
// homepage render lands in build/index.html itself, so the injector keeps the
// empty template beside the SSR bundle, and it reads the committed sitemap
// rather than the copy a previous run already extended.
// Proof cases (/proof/cases/<slug>). The build publishes exactly the cases the publish
// gate allows in this build environment (every case in a GitHub Actions or preview
// build, reviewed cases only in production). Each published case ships its whole
// narrative in the initial HTML (every non-markup word of the source body), the video
// facade only when it declares a video, and a link from /proof; a held case has no
// page and no link.
test('the build publishes exactly the gated proof cases, each with its full narrative', async () => {
  const { compileCases, publishableCases } = await import('../scripts/compileCases.mjs');
  const source = await compileCases();
  const expected = publishableCases(source, process.env).map((c: { slug: string }) => c.slug).sort();
  assert.deepEqual(PROOF_CASES.map((c) => c.slug).sort(), expected, 'the built bundle carries exactly the publishable cases');
  const proof = rootOf(fs.readFileSync(fileFor('/proof'), 'utf8')).inner;
  if (PROOF_CASES.length > 0) {
    assert.match(proof, /id="cases"[^>]*scroll-mt-40/, '/proof#cases must render scroll-mt-40 to clear sticky bars');
  }
  for (const held of source.filter((c: { slug: string }) => !expected.includes(c.slug))) {
    const route = `/proof/cases/${held.slug}`;
    assert.ok(!proof.includes(`href="${route}"`), `/proof must not link the held case ${route}`);
    assert.ok(!fs.existsSync(fileFor(route)), `${route}: a held case must have no built page`);
  }
  const words = (text: string) => text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
  for (const c of PROOF_CASES) {
    const route = `/proof/cases/${c.slug}`;
    assert.ok(proof.includes(`href="${route}"`), `/proof must link ${route}`);
    const html = fs.readFileSync(fileFor(route), 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://www\\.danmercede\\.com${route}"`), `${route}: canonical`);
    const inner = rootOf(html).inner;
    const text = decode(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
    for (const field of [c.title, c.lead, c.evidenceClass]) assert.ok(text.includes(field), `${route}: "${field.slice(0, 40)}"`);
    assert.ok(inner.includes('data-cta-location="proof_case_cta"'), `${route}: post-read contextual CTA missing`);
    assert.ok(inner.includes('href="/connect"'), `${route}: /connect CTA link missing`);
    const body = c.body.replace(/\[([^\]]*)\]\([^)]*\)/g, ' $1 ').replace(/^#+\s*|^-\s+/gm, '');
    const missing = words(body).filter((w) => !text.includes(w));
    assert.deepEqual(missing, [], `${route}: body words missing from the initial HTML`);
    assert.doesNotMatch(inner, /<iframe\b/i, `${route}: no frame in the initial HTML`);
    if (c.youtube) {
      assert.ok(inner.includes(`src="https://i.ytimg.com/vi/${c.youtube}/hqdefault.jpg"`), `${route}: preview image for ${c.youtube}`);
    } else {
      assert.ok(!html.includes('i.ytimg.com'), `${route}: no video declared, so no YouTube image`);
    }
  }
});

test('re-running the injector changes no built file', () => {
  const snapshot = () =>
    Object.fromEntries(
      [...walkFiles(buildDir)].map((f) => [path.relative(buildDir, f), createHash('sha256').update(fs.readFileSync(f)).digest('hex')]),
    );
  const before = snapshot();
  const run = spawnSync('npx', ['tsx', 'scripts/injectRouteMeta.ts'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(snapshot(), before);
});

function* walkFiles(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walkFiles(full);
    else yield full;
  }
}

test('the diagram gallery offers the three former homepage previews and their notes', async () => {
  const document = new JSDOM((await loadRender())('/diagrams')).window.document;
  for (const title of ['Monitor After vs Constrain Before', 'The Two-Plane Architecture', 'Authority Decay Over a Session']) {
    const diagram = DIAGRAMS.find((candidate) => candidate.title === title);
    assert.ok(diagram);
    assert.ok(document.querySelector(`button[aria-haspopup="dialog"][aria-label="Inspect ${title} fullscreen"]`), title);
    assert.ok(document.querySelector(`a[href="/diagrams/${diagram.slug}"] img[src="${diagram.src}"]`), title);
  }
});

test('the homepage introduces Dan and immediately leads with Proctor', async () => {
  const document = new JSDOM((await loadRender())('/')).window.document;
  const hero = document.querySelector('main section');
  const work = document.getElementById('selected-work');
  assert.ok(hero && work);
  assert.equal(hero.nextElementSibling, work);
  assert.equal(hero.querySelector('h1')?.textContent, 'Dan Mercede');
  assert.match(hero.textContent ?? '', /Operator and systems builder\. I turn AI experiments into workflows teams can actually run\./);
  assert.ok(hero.querySelector('#operator-thesis a[href="/about"]'));
  assert.ok(hero.querySelector('a[href="#selected-work"]'));
  assert.ok(hero.querySelector('a[href="/connect"]'));
  assert.deepEqual([...work.querySelectorAll('h3')].map((h) => h.textContent),
    ['Proctor', 'failclosed', 'Production knowledge graph']);
  const projectLinks = [...work.querySelectorAll<HTMLAnchorElement>('article a')];
  for (const project of SELECTED_WORK) {
    const link = projectLinks.find((link) => link.getAttribute('href') === project.href);
    assert.ok(link, project.title);
    assert.ok(link.closest('article')?.textContent?.includes(project.status), project.status);
    assert.ok(!link.target, `${project.title} opens in the same tab`);
    if (project.href.startsWith('/works/')) assert.ok(!link.hasAttribute('data-discover'), project.href);
  }
  const finalist = work.querySelector('a[href*="forum.uipath.com"]');
  assert.ok(finalist?.closest('article')?.textContent?.includes('Proctor'));
});

test('the homepage links to reading, speaking, implementation and moved proof in the initial HTML', async () => {
  const document = new JSDOM((await loadRender())('/')).window.document;
  const main = document.querySelector('main');
  assert.ok(main);
  for (const [id, href] of [['gate-simulator', '/proof#gate-simulator'], ['visual-architecture', '/diagrams']]) {
    assert.ok(main.querySelector(`a[id="${id}"][href="${href}"]`), href);
  }
  const desk = main.querySelector('section[aria-labelledby="desk-heading"]');
  assert.ok(desk);
  const guide = GUIDES[0];
  const essay = [...THOUGHTS].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))[0];
  assert.deepEqual([...desk.querySelectorAll('a')].map((link) => link.getAttribute('href')),
    [`/guides/${guide.slug}`, `/thoughts/${essay.slug}`, '/guides', '/thoughts']);
  assert.equal(main.querySelectorAll(`a[href="${AI_RELIABILITY_BRIDGE.href}"]`).length, 1);
  assert.equal(main.querySelectorAll(`a[href="${READINESS_SCAN.href}"]`).length, 0);
  assert.ok(main.querySelector('a[href="/connect#speaking"]')?.closest('section')?.textContent?.includes(UPCOMING_SPEAKING.event));
  assert.equal(main.querySelectorAll('button[aria-pressed], button[aria-haspopup="dialog"], a[download]').length, 0);
});

test('organizers reach the full speaking kit from the homepage', async () => {
  const render = await loadRender();
  const source = fs.readFileSync(path.join(root, 'docs/one-sheets/speaking-one-sheet.html'), 'utf8');
  const speaking = CONTACT_INTENTS.find((intent) => intent.id === 'speaking')!;
  const home = new JSDOM(render('/')).window.document;
  assert.ok(home.querySelector('main a[href="/connect#speaking"]'));
  const kit = new JSDOM(render('/connect')).window.document.querySelector('#speaking');
  assert.ok(kit);
  assert.ok(kit.querySelector('a[download][href="/assets/Speaking_One_Sheet.pdf"]'));
  assert.ok(kit.querySelector(`a[href="${contactHref(speaking)}"]`));
  const topics = [...kit.querySelectorAll('dt')];
  assert.equal(topics.length, 3);
  topics.forEach((topic) => assert.ok(source.includes(topic.textContent!), topic.textContent!));
});

test('Proof hosts the simulator after checkable evidence with a report in the initial HTML', async () => {
  const document = new JSDOM((await loadRender())('/proof')).window.document;
  const demo = document.getElementById('gate-simulator');
  const evidence = document.getElementById('evidence');
  assert.ok(demo && evidence);
  assert.ok(evidence.compareDocumentPosition(demo) & document.defaultView!.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.match(demo.textContent ?? '', /Interactive example/);
  assert.equal(demo.querySelectorAll('button[aria-pressed]').length, 5);
  assert.ok([...demo.querySelectorAll('pre')].some((pre) => pre.textContent?.includes('"status": "FINDINGS_REMAIN"')));
  assert.ok(demo.querySelector('a[href="#evidence"]'));
  assert.ok(document.querySelector('#runnable-proof a[href="#gate-simulator"]'));
  for (const tier of PROOF_EVIDENCE) {
    const tierEl = document.getElementById(tier.id);
    assert.ok(tierEl, `/proof must render anchor target #${tier.id}`);
    assert.match(tierEl.getAttribute('class') ?? '', /\bscroll-mt-40\b/, `#${tier.id} must carry scroll-mt-40`);
  }
});

test('guide continuation markers cover the guide shelf and exclude global navigation', async () => {
  const render = await loadRender();
  const guide = new JSDOM(render('/guides/regression-test-ai-agent-prompt-model-change')).window.document;
  const shelf = guide.querySelector('aside[aria-label="Continue reading"]');
  assert.ok(shelf);
  const nextSteps = [...guide.querySelectorAll('a[data-guide-next-step]')];
  assert.ok(nextSteps.length > 0);
  assert.deepEqual(nextSteps, [...shelf.querySelectorAll('a[href]')]);
  assert.ok(guide.querySelector('nav a[href="/connect"]:not([data-guide-next-step])'));
  assert.ok(guide.querySelector('footer a[href*="/newsletters/"]:not([data-guide-next-step])'));
  const essay = new JSDOM(render('/thoughts/2026-09-30-the-knowledge-graph-my-agents-stopped-asking')).window.document;
  assert.equal(essay.querySelectorAll('[data-guide-next-step]').length, 0);
});

test('the rendered navigation marks the current page or its parent section', async () => {
  const render = await loadRender();
  for (const [url, href, current] of [
    ['/about', '/about', 'page'],
    ['/about/', '/about', 'page'],
    ['/guides/self-hosting-websites-and-apps', '/guides', 'location'],
  ]) {
    const nav = JSDOM.fragment(render(url)).querySelector('nav');
    const links = nav?.querySelectorAll('a[aria-current]');
    assert.equal(links?.length, 1, url);
    assert.equal(links[0].getAttribute('href'), href);
    assert.equal(links[0].getAttribute('aria-current'), current);
  }
});

test('built route HTML files satisfy Datadog aeo_structured_data_check.py invariants and emit UTM-tagged /ai-reliability bridges', () => {
  for (const route of ['/', '/proof', '/connect', '/about', '/thoughts/2026-03-10-extraction-without-a-frozen-contract']) {
    const html = fs.readFileSync(fileFor(route), 'utf8');
    const doc = new JSDOM(html).window.document;
    const h1 = doc.querySelector('h1')?.textContent?.trim() ?? '';
    assert.ok(h1.length > 0, `${route}: built HTML must contain non-empty <h1>`);
    const hasNonEmptyP = [...doc.querySelectorAll('p')].some((p) => (p.textContent?.trim().length ?? 0) > 0);
    assert.ok(hasNonEmptyP, `${route}: built HTML must contain non-empty <p>`);
    const ldBlocks = [...doc.querySelectorAll('script[type="application/ld+json"]')];
    assert.ok(ldBlocks.length >= 1, `${route}: built HTML must contain application/ld+json`);
    for (const block of ldBlocks) {
      const parsed = JSON.parse(block.textContent ?? '');
      assert.ok(parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0, `${route}: non-empty JSON-LD`);
    }
    const bodyClone = doc.body.cloneNode(true) as HTMLElement;
    bodyClone.querySelectorAll('script, style').forEach((el) => el.remove());
    const visibleBodyLen = (bodyClone.textContent ?? '').replace(/\s+/g, ' ').trim().length;
    assert.ok(visibleBodyLen >= 200, `${route}: visible body length ${visibleBodyLen} < 200 floor`);
  }

  const proofDoc = new JSDOM(fs.readFileSync(fileFor('/proof'), 'utf8')).window.document;
  assert.ok(proofDoc.querySelector(`#runnable-proof a[href="${AI_RELIABILITY_BRIDGE.href}"]`), '/proof built HTML includes /ai-reliability bridge');
  const connectDoc = new JSDOM(fs.readFileSync(fileFor('/connect'), 'utf8')).window.document;
  assert.ok(connectDoc.querySelector(`a[href="${AI_RELIABILITY_BRIDGE.href}"]`), '/connect built HTML includes /ai-reliability bridge');
});

// Live audit 2026-12-05: on /proof the fixed site header (h-20, 80 px) plus
// the sticky section sub-nav (44 px links, 6 px padding each side, 1 px
// border) cover about 137 px, so an anchor jump hid the top of the target's
// heading. Every in-page anchor target on /proof needs a scroll margin that
// clears both bars with some room to spare.
test('/proof anchor targets clear both sticky bars on a jump', () => {
  const dom = new JSDOM(fs.readFileSync(fileFor('/proof'), 'utf8'));
  const doc = dom.window.document;
  const MIN_PX = 144;
  assert.ok(doc.querySelector('div.sticky nav'), 'the /proof sticky section sub-nav renders');
  // Unlinked fragments are deep-link targets too (shared links, legacy hashes);
  // form field ids are not, so an env-gated newsletter form cannot fail this.
  const ids = proofAnchorTargetIds(doc);
  for (const legacy of ['authority', 'receipts', 'drift', 'substrate', 'runnable-proof', 'control-plane', 'gate-cascade', 'economics']) {
    assert.ok(ids.has(legacy), `#${legacy} is still a /proof fragment target`);
  }
  assert.ok(ids.size >= 5, `expected the sub-nav targets plus #gate-simulator, got ${[...ids].join(', ')}`);
  for (const id of ids) {
    const el = doc.getElementById(id);
    assert.ok(el, `#${id} exists on /proof`);
    const m = /(?:^|\s)scroll-mt-(\d+)(?:\s|$)/.exec(el.getAttribute('class') ?? '');
    const px = m ? Number(m[1]) * 4 : 0;
    assert.ok(px >= MIN_PX, `#${id} scroll margin is ${px} px; it must be at least ${MIN_PX} px`);
  }
});

// Dan n1863: the recruiter fast-track left the homepage and /connect for the
// unlisted /roles page. Checked on the files the build ships.
test('built /roles ships the recruiter content, noindex, with no canonical and no route JSON-LD', () => {
  const html = fs.readFileSync(fileFor('/roles'), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.match(head, /<meta name="robots" content="noindex, follow" \/>/);
  assert.doesNotMatch(head, /rel="canonical"/);
  assert.doesNotMatch(head, /property="og:url"/);
  const routeLd = head.slice(head.indexOf('<!--ROUTE_JSONLD-->'), head.indexOf('<!--/ROUTE_JSONLD-->'));
  assert.doesNotMatch(routeLd, /application\/ld\+json/, '/roles carries no route JSON-LD');
  const { tag, inner } = rootOf(html);
  assert.match(tag, /data-rendered-path="\/roles"/);
  const text = decode(inner);
  assert.ok(text.includes('Recruiter & Role-Fit Fast-Track'));
  assert.ok(text.includes('Download 1-page resume (PDF)'));
  assert.ok(inner.includes('href="/assets/Dan_Mercede_Resume.pdf"'), '/roles keeps resume access');
  assert.ok(inner.includes('href="mailto:contact@danmercede.com?subject=Role%20inquiry"'));
});

test('built homepage and /connect no longer carry the recruiter fast-track; /connect leads with AI reliability', () => {
  const home = decode(rootOf(fs.readFileSync(fileFor('/'), 'utf8')).inner);
  assert.doesNotMatch(home, /Hiring\?/);
  assert.doesNotMatch(home, /recruiter-fast-track|href="\/roles"/);
  const connect = decode(rootOf(fs.readFileSync(fileFor('/connect'), 'utf8')).inner);
  assert.doesNotMatch(connect, /recruiter-fast-track|Recruiter & Role-Fit|Dan_Mercede_Resume\.pdf/);
  const order = ['AI reliability audits and advisory', 'Speaking and workshops', 'Open source and collaboration'].map((l) => connect.indexOf(l));
  assert.ok(order.every((i) => i >= 0), `all three lead intents render, got ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the lead intents render in Dan\'s order');
  const sitemap = fs.readFileSync(path.join(buildDir, 'sitemap.xml'), 'utf8');
  assert.doesNotMatch(sitemap, /\/roles\b/, 'the built sitemap leaves /roles out');
  assert.doesNotMatch(fs.readFileSync(path.join(buildDir, 'llms.txt'), 'utf8'), /\/roles\b/);
});
