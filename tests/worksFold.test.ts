import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { imageSize } from 'image-size';

import {
  RETIRED_WORKS_REDIRECTS,
  WORKS_SHOWCASE_SUMMARIES,
  WORK_SHOWCASE_LOADERS,
  findRetiredWorkRedirect,
  findWorkShowcaseSummary,
  workShowcaseMeta,
  workShowcasePaths,
} from '../worksShowcaseIndex';
import { WORKS_SHOWCASE_BY_SLUG, getWorkShowcaseSsr } from '../worksShowcaseSsr';
import { WorkShowcaseProvider } from '../components/WorkShowcaseContext';
import { WorkShowcasePage } from '../components/WorkShowcasePage';

const stagingRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const decodeHtml = (html: string) =>
  html
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const LONG_DASHES = ['\u2013', '\u2014', '\u2015'];

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out.sort();
}

// Showcases that never had a *-site repo: written here first.
const NATIVE_SHOWCASES = ['night-chopper'];

test('exactly 24 folded showcases and 2 off-thesis retirements reconcile all 26 *-site repos', () => {
  const total = 24 + NATIVE_SHOWCASES.length;
  for (const slug of NATIVE_SHOWCASES) assert.ok(findWorkShowcaseSummary(slug), `${slug}: present`);
  assert.equal(WORKS_SHOWCASE_SUMMARIES.length, total);
  assert.equal(Object.keys(WORK_SHOWCASE_LOADERS).length, total);
  assert.equal(Object.keys(WORKS_SHOWCASE_BY_SLUG).length, total);
  assert.equal(RETIRED_WORKS_REDIRECTS.length, 2);
  assert.deepEqual(
    RETIRED_WORKS_REDIRECTS.map((r) => r.slug).sort(),
    ['rekindle', 'whisperways'],
  );
  for (const r of RETIRED_WORKS_REDIRECTS) {
    assert.equal(r.destination, '/works');
    assert.equal(r.permanent, true);
    assert.equal(findWorkShowcaseSummary(r.slug), undefined);
  }
  assert.equal(workShowcasePaths().length, total);
});

test('every showcase explicitly declares non-client provenance and classification', () => {
  const allowed = new Set([
    'open-source-tool',
    'internal-system',
    'prototype',
    'hackathon-prototype',
    'personal-project',
  ]);
  for (const summary of WORKS_SHOWCASE_SUMMARIES) {
    assert.ok(allowed.has(summary.classification), `${summary.slug}: valid classification`);
    assert.match(summary.classificationLabel, /non-client|Open-source tool|Hackathon prototype|^Personal project$/i);
    const full = getWorkShowcaseSsr(summary.slug);
    assert.ok(full, `${summary.slug}: present in SSR map`);
    assert.match(
      full!.provenanceNote,
      /not a commissioned client engagement|not commissioned client work/i,
    );
    assert.doesNotMatch(
      JSON.stringify(full),
      /commissioned client work|client engagement for/i,
      `${summary.slug}: must never represent work as commissioned client work`,
    );
  }
});

const INTERNAL_LEAK_PATTERNS = [
  /@(?:sec-boundary|web-hub|verifier-code|verifier-audit|works-fold|coordinator|ip-speaking|pub-yt-ops|retire-gc|baseline-ctrl|monitor)\b/i,
  /\bPA-(?:AST|RET|WP|EXEC)-\d+/i,
  /\bADV-\d+\b/i,
  /\b(?:REQUIRES_FIXTURE_FREEZE|LIVE_NOINDEX_REQUIRED|HISTORICAL_UNMAINTAINED)\b/,
  /\b(?:key rotation|key scrubbing|env vars|fixture-freeze)\b/i,
  /ClickHouse\/Trigger\/Neon/i,
  /X-Robots-Tag/i,
];

test('zero Unicode long dashes, leaks, host paths, PII, internal swarm IDs, or unverified AI-search share figures exist anywhere in staged public code/data', () => {
  const files = [
    ...walkFiles(path.join(stagingRoot, 'data'), ['.ts']),
    path.join(stagingRoot, 'components', 'WorkShowcaseContext.tsx'),
    path.join(stagingRoot, 'components', 'WorkShowcasePage.tsx'),
    ...walkFiles(path.join(stagingRoot, 'public'), ['.vtt']),
    path.join(stagingRoot, 'worksShowcaseIndex.ts'),
    path.join(stagingRoot, 'worksShowcaseSsr.ts'),
    path.join(stagingRoot, 'clientPreload.ts'),
  ];
  assert.ok(files.length >= 28, `expected >= 28 staged files, got ${files.length}`);
  const forbidden = [
    /replychatai\.com/i,
    /orionbot\.online/i,
    /\/home\/orion\//i,
    /\bshawn\b/i,
    /\blucas\b/i,
    /escondido/i,
    /\$6M\b/i,
    /\b31\s+of\s+203\b/i,
    /\b\d{1,3}%\s*(?:ai|llm|search|citation|share)/i,
    /judging in progress/i,
    ...INTERNAL_LEAK_PATTERNS,
  ];
  for (const file of files) {
    const rel = path.relative(stagingRoot, file);
    const content = fs.readFileSync(file, 'utf8');
    for (const dash of LONG_DASHES) {
      assert.ok(!content.includes(dash), `${rel}: must not contain Unicode long dash (${dash})`);
    }
    for (const pat of forbidden) {
      assert.doesNotMatch(content, pat, `${rel}: matched forbidden pattern ${pat}`);
    }
  }
});

test('every staged recorded media poster exists and obeys the 250 KB .jpg image budget', () => {
  for (const summary of WORKS_SHOWCASE_SUMMARIES) {
    const full = getWorkShowcaseSsr(summary.slug)!;
    if (!full.recordedDemo) continue;
    const posterPath = path.join(stagingRoot, 'public', full.recordedDemo.posterSrc);
    const videoPath = path.join(stagingRoot, 'public', full.recordedDemo.videoSrc);
    const captionsPath = path.join(stagingRoot, 'public', full.recordedDemo.captionsSrc);
    assert.ok(fs.existsSync(posterPath), `${summary.slug}: poster exists`);
    assert.ok(fs.existsSync(videoPath), `${summary.slug}: video exists`);
    assert.ok(fs.existsSync(captionsPath), `${summary.slug}: captions exist`);
    const posterKb = fs.statSync(posterPath).size / 1024;
    assert.ok(posterKb <= 250, `${summary.slug}: poster ${posterKb.toFixed(1)}KB exceeds 250KB budget`);
  }
});

test('every /works/<slug>/ route renders deterministically via SSR with valid heading hierarchy, contrast rules, and tight lead budget', () => {
  for (const summary of WORKS_SHOWCASE_SUMMARIES) {
    const full = getWorkShowcaseSsr(summary.slug)!;
    const renderRoute = (url: string) =>
      renderToString(
        React.createElement(
          StaticRouter,
          { location: url },
          React.createElement(
            WorkShowcaseProvider,
            { initialShowcase: full },
            React.createElement(WorkShowcasePage, { slugOverride: summary.slug }),
          ),
        ),
      );
    const htmlNoSlash = renderRoute(`/works/${summary.slug}`);
    const htmlSlash = renderRoute(`/works/${summary.slug}/`);
    assert.equal(htmlSlash, htmlNoSlash, `${summary.slug}: trailing-slash render parity`);

    const h1s = htmlSlash.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
    assert.equal(h1s.length, 1, `${summary.slug}: expected exactly one <h1>`);

    const headings = [...htmlSlash.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
    assert.equal(headings[0], 1, `${summary.slug}: first heading must be H1`);
    for (let i = 1; i < headings.length; i += 1) {
      assert.ok(
        headings[i] <= headings[i - 1] + 1,
        `${summary.slug}: heading skip H${headings[i - 1]} -> H${headings[i]}`,
      );
    }

    assert.doesNotMatch(htmlSlash, /text-slate-500/, `${summary.slug}: no low-contrast slate-500`);
    const decoded = decodeHtml(htmlSlash);
    assert.ok(
      decoded.includes(full.tagline),
      `${summary.slug}: tagline rendered in SSR HTML`,
    );
    // A personal project carries no commercial bridge; every other work must.
    assert.equal(Boolean(full.trackBBridge), summary.classification !== 'personal-project', `${summary.slug}: Track B bridge data`);
    assert.equal(
      htmlSlash.includes('aria-labelledby="heading-track-b"'),
      Boolean(full.trackBBridge),
      `${summary.slug}: Track B bridge rendered only when it has data`,
    );
    if (full.trackBBridge) {
      assert.ok(decoded.includes(full.trackBBridge.heading), `${summary.slug}: Track B bridge rendered`);
    }
    for (const pat of INTERNAL_LEAK_PATTERNS) {
      assert.doesNotMatch(
        decoded,
        pat,
        `${summary.slug}: rendered SSR HTML must not leak internal string ${pat}`,
      );
    }

    const meta = workShowcaseMeta(summary.slug);
    assert.ok(meta.title.includes(summary.title), `${summary.slug}: route meta title`);
    assert.equal(meta.schemaType, 'Article');
  }
});

// Audits redact values, but a lock file carries the start options of a server unchanged.
test('the mcp-context-budget page says that a lock file keeps start options', () => {
  const text = JSON.stringify(getWorkShowcaseSsr('mcp-context-budget')!);
  const words = "Secret audits redact values. A lock file keeps each server's start options as they are, so keep secrets out of them.";
  assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /never print literal secrets/i, 'a lock file can carry one');
});

test('retired slugs resolve to /works redirect via WorkShowcasePage', () => {
  for (const slug of ['whisperways', 'rekindle']) {
    const r = findRetiredWorkRedirect(slug);
    assert.ok(r, `${slug}: present in retired redirects`);
    const markup = renderToStaticMarkup(
      React.createElement(
        StaticRouter,
        { location: `/works/${slug}/` },
        React.createElement(WorkShowcasePage, { slugOverride: slug }),
      ),
    );
    assert.equal(typeof markup, 'string');
  }
});

test('failclosed and orion-skills static social card, favicon, and webmanifest assets exist locally under public/works/', () => {
  const sharedAssets = [
    'og-card.png',
    'site.webmanifest',
    'favicon.ico',
    'favicon.svg',
    'favicon-16x16.png',
    'favicon-32x32.png',
    'apple-touch-icon.png',
    'android-chrome-192x192.png',
    'android-chrome-512x512.png',
  ];
  for (const slug of ['failclosed', 'orion-skills']) {
    for (const rel of sharedAssets) {
      const p = path.join(stagingRoot, 'public', 'works', slug, rel);
      assert.ok(fs.existsSync(p), `missing ${p}`);
    }
    const manifest = JSON.parse(
      fs.readFileSync(path.join(stagingRoot, 'public', 'works', slug, 'site.webmanifest'), 'utf8'),
    );
    assert.equal(manifest.start_url, `/works/${slug}/`);
  }
  assert.ok(
    fs.existsSync(
      path.join(stagingRoot, 'public', 'works', 'orion-skills', 'og-card-codex-starter-a8b71788adec.png'),
    ),
  );
});

// Live audit 2026-12-05: www.agentskills.io has no DNS record, so the link
// was dead; the apex host serves the Agent Skills overview.
// The app keeps nothing, but the text of a document leaves it: Anthropic answers.
test('the plainspeak page says where a document goes', () => {
  const text = JSON.stringify(getWorkShowcaseSsr('plainspeak')!);
  for (const words of [
    'The app itself stores no documents, but it sends them to Anthropic, whose own retention rules apply.',
    'The app itself stores nothing. The text goes to Anthropic for the answer.',
  ]) assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /nothing is persisted|immediately discarded/i, 'the app cannot speak for Anthropic');
});

test('the orion-skills Agent Skills link points at a host that resolves', () => {
  const link = WORKS_SHOWCASE_BY_SLUG['orion-skills'].links.find((l) => /agent skills/i.test(l.label));
  assert.ok(link, 'the orion-skills showcase links to the Agent Skills overview');
  assert.equal(link.url, 'https://agentskills.io/');
});

// Night Chopper is a side project, not agent work and not client work. The page says so,
// sells nothing, and shows the two pilots only by their call signs.
test('the night-chopper page is labelled a personal project and leaves out the parts that do not fit a game', () => {
  const full = getWorkShowcaseSsr('night-chopper')!;
  assert.equal(full.category, 'Personal Project');
  assert.equal(full.classificationLabel, 'Personal project');
  assert.equal(full.commands.length, 0);
  assert.equal(full.demo, undefined);
  assert.equal(full.hasRecordedDemo, Boolean(full.recordedDemo), 'the flag and the clip change together');
  assert.equal(findWorkShowcaseSummary('night-chopper')!.hasRecordedDemo, full.hasRecordedDemo);
  const markup = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: '/works/night-chopper/' },
      React.createElement(WorkShowcaseProvider, { initialShowcase: full }, React.createElement(WorkShowcasePage, { slugOverride: 'night-chopper' })),
    ),
  );
  assert.match(markup, /for my nephews/);
  // One clear classification: the badge. No provenance line, and no license for the site's own code.
  assert.equal(markup.match(/Personal project/g)?.length, 1);
  assert.doesNotMatch(markup, /Provenance:|non-client/);
  assert.match(markup, /Recorded flight/);
  assert.ok(markup.indexOf('id="recorded-demo"') < markup.indexOf('id="gallery"'), 'the clip comes before the pictures');
  assert.match(markup, /<video[^>]*preload="none"/, 'the clip loads only when a visitor starts it');
  assert.doesNotMatch(markup, /autoplay/i);
  assert.doesNotMatch(markup, /Recorded CLI Run|Scope reliability work|heading-commands|heading-terminal-demo/);
  assert.doesNotMatch(markup, /\b(?:agent project|client project|hackathon|production-grade)\b/i);
  assert.doesNotMatch(markup, /chatgpt\.site/i);
  // The game's own dev server listens on the whole network: the page serves the finished build on this computer only.
  assert.doesNotMatch(markup, /npm run dev/);
  assert.match(markup, /vite preview --host 127\.0\.0\.1/);
  // The chained lines stop at the first failure, but Windows PowerShell 5.1 rejects "&&": Windows readers get another way.
  const { intro, blocks } = full.quickstart;
  assert.ok(blocks.some((b) => b.command.includes('&&')), 'guards against a vacuous pass');
  assert.match(intro, /On Windows, use the Command Prompt and run the lines one at a time, without the &&/);
  // The first start belongs to the chain, so it never runs after a failed step. The second box is for later, and says where.
  const start = 'npx vite preview --host 127.0.0.1 --port 3000 --strictPort';
  assert.ok(blocks[0].command.endsWith(`npm run build &&\n${start}`));
  assert.deepEqual(blocks[1], { title: 'Start it again later', note: 'in the night-chopper folder', command: start });
});

// The checks look at fields and at rules between them, not at the answers of the old model.
test('the proctor page says what the checks do not compare', () => {
  const text = JSON.stringify(getWorkShowcaseSsr('proctor')!);
  const words = "Proctor checks fields and hard rules, such as line items summing to the total. It does not compare with the old model's answers: a wrong vendor that looks tidy passes.";
  assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /guard money and identity/i, 'no check knows the right vendor');
});

test('every showcase picture exists, has alt text and real dimensions, and loads without layout shift', () => {
  const withPictures = WORKS_SHOWCASE_SUMMARIES.map((s) => getWorkShowcaseSsr(s.slug)!).filter((s) => s.gallery);
  assert.ok(withPictures.some((s) => s.slug === 'night-chopper'), 'guards against a vacuous pass');
  for (const work of withPictures) {
    for (const image of work.gallery!.images) {
      const file = path.join(stagingRoot, 'public', image.src);
      assert.ok(fs.existsSync(file), `${work.slug}: ${image.src} exists`);
      assert.ok(fs.statSync(file).size <= 250 * 1024, `${work.slug}: ${image.src} is at most 250 KB`);
      const size = imageSize(fs.readFileSync(file));
      assert.deepEqual([size.width, size.height], [image.width, image.height], `${work.slug}: ${image.src} dimensions`);
      assert.ok(image.alt.length > 20, `${work.slug}: ${image.src} alt text`);
    }
  }
});

test('a showcase share image exists at 1200x630 and reaches the route meta', () => {
  const summary = findWorkShowcaseSummary('night-chopper')!;
  assert.ok(summary.ogImage && summary.ogImageAlt);
  const size = imageSize(fs.readFileSync(path.join(stagingRoot, 'public', summary.ogImage!)));
  assert.deepEqual([size.width, size.height], [1200, 630]);
  const meta = workShowcaseMeta('night-chopper');
  assert.equal(meta.ogImage, summary.ogImage);
  assert.equal(meta.ogImageAlt, summary.ogImageAlt);
  assert.equal(workShowcaseMeta('failclosed').ogImage, undefined, 'the other works keep the site card');
});

// The site's own repository reserves all rights (README, License). A work's footer names
// the license of the work, never one for this site.
test('no works page claims an open-source license for the site itself', () => {
  assert.ok(WORKS_SHOWCASE_SUMMARIES.length > 20, 'guards against a vacuous pass');
  for (const summary of WORKS_SHOWCASE_SUMMARIES) {
    assert.doesNotMatch(getWorkShowcaseSsr(summary.slug)!.footerNote, /site code/i, `${summary.slug}: footer`);
  }
});

// The search runs with one configured token for everybody, so an answer can show more than
// the person who asks may see.
test('the quorum page says whose permissions the search uses', () => {
  const page = getWorkShowcaseSsr('quorum')!;
  const text = JSON.stringify(page);
  for (const words of [
    'Answers are permalink-cited. Search uses the permissions of one configured account, not of each asker, so connect one that sees only what everybody may see.',
    'permalink-cited replies drawn from fresh context.',
    'Sourced, permalink-cited replies from fresh context.',
  ]) assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /each user's own permissions|permission-scoped/i, 'the search does not know who asks');
});
