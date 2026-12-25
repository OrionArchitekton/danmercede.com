import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROOF_CASES } from '../constants.cases.generated';
import { caseContentSha256, compileCases, renderCasesBundle } from '../scripts/compileCases.mjs';
import { ctaClickParams } from '../analytics/ctaClick';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Proof cases (/proof/cases/<slug>): real, sourced case narratives (a talk, a
 * hackathon finalist, a hackathon build). They are NOT /case-studies, which are
 * illustrative reference architectures and must say so. Source of truth is
 * content/cases/<slug>.md, compiled with the guides frontmatter contract into the
 * committed constants.cases.generated.ts.
 */

test('PROOF_CASES carries the three case narratives with every field', () => {
  assert.deepEqual(
    PROOF_CASES.map((c) => c.slug).sort(),
    ['invisible-hand-profit-only-objective', 'nodes-2026-dont-flatten-the-tree', 'proctor-agenthack-2026'],
  );
  for (const c of PROOF_CASES) {
    for (const field of ['title', 'slug', 'date', 'category', 'evidenceClass', 'description', 'lead', 'body'] as const) {
      assert.ok(c[field] && c[field].length > 0, `${c.slug}: field "${field}" is non-empty`);
    }
    for (const heading of ['## Problem', '## What I built', '## Verified outcome', '## What it shows', '## Sources']) {
      assert.ok(c.body.includes(heading), `${c.slug}: body carries "${heading}"`);
    }
  }
});

test('PROOF_CASES carry strict honest evidence classification, NODES recording, and Decision H Proctor scope', () => {
  const bySlug = Object.fromEntries(PROOF_CASES.map((c) => [c.slug, c]));
  assert.equal(bySlug['nodes-2026-dont-flatten-the-tree'].evidenceClass, 'Internal AI operational outcome');
  assert.equal(bySlug['proctor-agenthack-2026'].evidenceClass, 'Demonstration / benchmark');
  assert.equal(bySlug['invisible-hand-profit-only-objective'].evidenceClass, 'Demonstration / benchmark');
  for (const c of PROOF_CASES) {
    assert.notEqual(c.evidenceClass, 'External client outcome', `${c.slug}: must not be classified as external client work`);
    assert.ok(c.sourceRepo && c.sourceRepo.length > 0, `${c.slug}: requires source_repo for contextual CTA`);
  }

  // NODES 2026 links and embeds the verified official Neo4j YouTube recording.
  const nodes = bySlug['nodes-2026-dont-flatten-the-tree'];
  assert.equal(nodes.youtube, 'UNQyEG5QIO0');
  assert.ok(nodes.body.includes('https://www.youtube.com/watch?v=UNQyEG5QIO0'));

  // Proctor carries Decision H verified UiPath AgentHack 2026 finalist scope (topic 5762660)
  // while explicitly disclaiming any live finale presentation or prize.
  const proctor = bySlug['proctor-agenthack-2026'];
  const proctorText = [proctor.title, proctor.description, proctor.lead, proctor.body].join('\n');
  assert.match(proctorText, /1,400/);
  assert.match(proctorText, /500/);
  assert.match(proctorText, /\b203\b/);
  assert.match(proctorText, /\b31 finalists\b/i);
  assert.match(proctorText, /11 in Track 3: UiPath Test Cloud/);
  assert.ok(proctor.body.includes('https://forum.uipath.com/t/this-years-uipath-agenthack-finalist-teams-are-here/5762660'));
  assert.match(proctorText, /no live finale presentation/i);
  assert.match(proctorText, /no prize/i);
  assert.doesNotMatch(proctorText, /\b(won|winner|first place|1st place|grand prize|awarded)\b/i);
  assert.doesNotMatch(proctorText, /presented (?:it )?(?:at|in) the (?:uipath )?(?:agenthack )?live finale/i);
});

// Drift guard (mirrors tests/guidesBundle.test.ts): the committed bundle MUST equal a
// fresh compile of content/cases/*.md, so an edited case that skipped the generator
// fails CI instead of shipping the old text.
test('committed constants.cases.generated.ts matches a fresh compile (no .md/.ts drift)', async () => {
  const fresh = renderCasesBundle(await compileCases());
  const committed = readFileSync(path.join(root, 'constants.cases.generated.ts'), 'utf8');
  assert.equal(committed, fresh, 'constants.cases.generated.ts is stale; run `npm run compile:cases` and commit the result.');
});

test('PROOF_CASES is ordered newest-first', () => {
  const dates = PROOF_CASES.map((c) => c.date);
  for (let i = 1; i < dates.length; i += 1) {
    assert.ok(dates[i - 1] >= dates[i], `PROOF_CASES out of order at index ${i}`);
  }
});

async function compileFixture(extra: string[]) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'proof-case-'));
  try {
    writeFileSync(path.join(dir, 'fixture.md'), [
      '---', 'title: Fixture', 'slug: fixture', 'date: 2026-10-01',
      'category: Talk', 'evidence_class: Internal AI operational outcome',
      'description: Fixture.', 'lead: Fixture.', ...extra, '---', 'Body.',
    ].join('\n'));
    return (await compileCases(dir))[0];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('case compiler reuses the strict guides frontmatter contract', async () => {
  const base = await compileFixture(['youtube: GaTzq_fDmqU']);
  const sha = caseContentSha256(base);
  const c = await compileFixture(['youtube: GaTzq_fDmqU', 'reviewed: 2026-10-02', `reviewed_sha256: ${sha}`]);
  assert.equal(c.youtube, 'GaTzq_fDmqU');
  assert.equal(c.reviewed, '2026-10-02');
  assert.equal(c.reviewedSha256, sha);
  await assert.rejects(compileFixture(['youtube: not-an-id']), /youtube/);
  await assert.rejects(
    compileFixture(['reviewed: 2026-10-02', 'reviewed: 2026-10-03', `reviewed_sha256: ${sha}`]),
    /reviewed.*appears 2 times/,
  );
});

test('a case is never automated: a real-world claim needs a human reread', async () => {
  await assert.rejects(compileFixture(['automated: true']), /fixture\.md:.*automated/);
});

test('case compiler refuses a long dash in a source file', async () => {
  await assert.rejects(compileFixture([`lead: A ${String.fromCodePoint(0x2014)} B`]), /fixture\.md:.*long dash/);
});

test('every case source file compiles to exactly one entry', () => {
  const files = readdirSync(path.join(root, 'content', 'cases')).filter((f) => f.endsWith('.md'));
  assert.equal(files.length, PROOF_CASES.length);
  for (const f of files) {
    assert.ok(PROOF_CASES.some((c) => `${c.slug}.md` === f), `${f}: file name must equal its slug`);
  }
});

// ---------------------------------------------------------------------------
// Sources: public only, and every internal link lands on a published page
// ---------------------------------------------------------------------------
// Private repositories are never public proof. A case may link a GitHub repository
// only when that repository is in the public WORKS catalog, and these private names
// must never appear at all.
const PRIVATE_REPO_NAMES = ['harness-league', 'video-scene-kit', 'dan-mercede-brand-publish'];

function markdownLinks(body: string): string[] {
  return [...body.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[1]);
}

function sourceProblems(slug: string, text: string, publicRepos: Set<string>, internal: Set<string>): string[] {
  const problems: string[] = [];
  const lower = text.toLowerCase();
  for (const name of PRIVATE_REPO_NAMES) {
    if (lower.includes(name)) problems.push(`${slug}: names private repository "${name}"`);
  }
  for (const href of markdownLinks(text)) {
    if (href.startsWith('/')) {
      if (!internal.has(href)) problems.push(`${slug}: internal link ${href} is not a published page`);
      continue;
    }
    const repo = /^https:\/\/github\.com\/([^/]+\/[^/#?]+)/i.exec(href);
    if (repo && !publicRepos.has(repo[1].toLowerCase())) {
      problems.push(`${slug}: links GitHub repository ${repo[1]}, which is not in the public WORKS catalog`);
    }
  }
  return problems;
}

async function linkContext() {
  const { WORKS } = await import('../constants');
  const { guidePaths, ROUTE_META } = await import('../seoMeta');
  const { workShowcasePaths } = await import('../worksShowcaseIndex');
  const publicRepos = new Set(
    WORKS.map((w) => /^https:\/\/github\.com\/([^/]+\/[^/#?]+)/i.exec(w.repo)?.[1]?.toLowerCase()).filter(Boolean) as string[],
  );
  const internal = new Set([...Object.keys(ROUTE_META), ...guidePaths(), ...workShowcasePaths()]);
  return { publicRepos, internal };
}

test('every case source is public: no private repository, internal links resolve', async () => {
  const { publicRepos, internal } = await linkContext();
  assert.ok(publicRepos.size > 0 && internal.size > 0, 'link context must not be empty');
  const problems = PROOF_CASES.flatMap((c) => {
    const repoLink = c.sourceRepo ? `[source](${c.sourceRepo})` : '';
    return sourceProblems(c.slug, [c.title, c.description, c.lead, c.body, repoLink].join('\n'), publicRepos, internal);
  });
  assert.deepEqual(problems, [], problems.join('\n'));
  // Positive evidence that the cases do link real sources.
  assert.ok(PROOF_CASES.every((c) => markdownLinks(c.body).length > 0), 'every case lists at least one source');
});

test('the source checker flags a private repo, an unknown repo and a dead internal link', async () => {
  const { publicRepos, internal } = await linkContext();
  assert.equal(sourceProblems('f', '[x](https://github.com/OrionArchitekton/harness-league)', publicRepos, internal).length, 2);
  assert.equal(sourceProblems('f', '[x](https://github.com/OrionArchitekton/not-a-public-work)', publicRepos, internal).length, 1);
  assert.equal(sourceProblems('f', '[x](/guides/no-such-guide)', publicRepos, internal).length, 1);
  assert.deepEqual(sourceProblems('f', '[x](https://github.com/OrionArchitekton/proctor) [y](/works/proctor/)', publicRepos, internal), []);
});

// ---------------------------------------------------------------------------
// Routes, head meta, JSON-LD and sitemap (mirrors the /guides/:slug family)
// ---------------------------------------------------------------------------
test('proofCasePaths covers every case under /proof/cases and routeMetaFor resolves each', async () => {
  const { proofCasePaths, proofCaseMeta, routeMetaFor } = await import('../seoMeta');
  assert.deepEqual(
    proofCasePaths().sort(),
    PROOF_CASES.map((c) => `/proof/cases/${c.slug}`).sort(),
  );
  for (const c of PROOF_CASES) {
    const meta = proofCaseMeta(c.slug);
    assert.equal(meta.title, `${c.title} | Dan Mercede`);
    assert.equal(meta.headline, c.title);
    assert.equal(meta.articleDescription, c.description);
    // `date` is when the event happened (a talk, a submission), not when the page was
    // published, so it must never become Article.datePublished or article:published_time.
    assert.equal(meta.datePublished, undefined, `${c.slug}: no publication date claimed`);
    assert.equal(meta.ogType, 'article');
    assert.equal(meta.schemaType, 'Article');
    assert.ok((meta.description ?? '').length <= 160, `${c.slug}: meta description is capped`);
    assert.deepEqual(routeMetaFor(`/proof/cases/${c.slug}`), meta);
    assert.deepEqual(routeMetaFor(`/proof/cases/${c.slug}/`), meta);
  }
  assert.equal(proofCaseMeta('no-such-case').title, 'Case Not Found | Dan Mercede');
  assert.equal(routeMetaFor('/proof/cases/no-such-case'), null);
});

test('a case page JSON-LD is an Article with a Home > Proof > case breadcrumb', async () => {
  const { proofCaseMeta, routeJsonLdText } = await import('../seoMeta');
  const c = PROOF_CASES[0];
  const doc = JSON.parse(routeJsonLdText(`/proof/cases/${c.slug}`, proofCaseMeta(c.slug)));
  const article = doc['@graph'].find((n: { '@type': string }) => n['@type'] === 'Article');
  assert.equal(article.headline, c.title);
  assert.equal(article.datePublished, undefined, 'the event date is not a publication date');
  const crumbs = doc['@graph'].find((n: { '@type': string }) => n['@type'] === 'BreadcrumbList');
  assert.deepEqual(
    crumbs.itemListElement.map((i: { name: string }) => i.name),
    ['Home', 'Proof', c.title],
  );
});

test('the build bakes every case route and adds it to the served sitemap', async () => {
  const { collectRoutes, buildSitemapExtraEntries } = await import('../scripts/injectRouteMeta');
  const { renderProofCaseSitemapEntries } = await import('../seoMeta');
  const baked = new Set(collectRoutes().map((r) => r.path));
  const sitemap = buildSitemapExtraEntries();
  const own = renderProofCaseSitemapEntries();
  for (const c of PROOF_CASES) {
    assert.ok(baked.has(`/proof/cases/${c.slug}`), `${c.slug}: baked by injectRouteMeta`);
    assert.ok(sitemap.includes(`<loc>https://www.danmercede.com/proof/cases/${c.slug}</loc>`), `${c.slug}: in the sitemap`);
  }
  // No lastmod from the event date or the reread; only an explicit content change counts.
  const fixture = { slug: 'fixture', date: '2026-07-23', reviewed: '2026-12-06' };
  assert.doesNotMatch(renderProofCaseSitemapEntries([fixture]), /<lastmod>/);
  assert.match(renderProofCaseSitemapEntries([{ ...fixture, modified: '2026-12-10' }]), /<lastmod>2026-12-10<\/lastmod>/);
  assert.ok(own.length > 0);
});

test('/proof/cases/<slug> carries the same security headers as other detail routes', () => {
  const config = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const reference = config.headers.find((r) => r.source === '/(case-studies|thoughts|guides|diagrams|notes)/([^/]+)');
  assert.ok(reference, 'reference detail-route rule exists');
  for (const source of ['/proof/cases/([^/]+)', '/proof/cases/([^/]+)/']) {
    const rule = config.headers.find((r) => r.source === source);
    assert.ok(rule, `missing security headers for ${source}`);
    assert.deepEqual(rule!.headers, reference!.headers, `${source}: headers match the detail-route rule`);
  }
});

// ---------------------------------------------------------------------------
// Publish gate: an unreviewed case never reaches the production site
// ---------------------------------------------------------------------------
// A person reads each case in the Vercel preview, then records the reread as
// `reviewed: YYYY-MM-DD`. The build step compiles unreviewed cases only on an explicit
// non-production signal (a Vercel preview, a GitHub Actions run, or
// PROOF_CASES_INCLUDE_DRAFTS=1). Anything else, including a build whose environment
// is unknown, publishes reviewed cases only, and VERCEL_ENV=production always does.
test('publishableCases holds unreviewed or hash-drifted cases unless the build is explicitly non-production', async () => {
  const { publishableCases } = await import('../scripts/compileCases.mjs');
  const baseFields = {
    title: 'Fixture',
    date: '2026-10-01',
    category: 'Talk',
    evidenceClass: 'Internal AI operational outcome',
    description: 'Fixture.',
    lead: 'Fixture.',
    body: 'Body.',
  };
  const stampedBase = { ...baseFields, slug: 'stamped' };
  const changedBase = { ...baseFields, slug: 'changed-after-reread', modified: '2026-12-08' };
  const cases = [
    { ...stampedBase, reviewed: '2026-12-06', reviewedSha256: caseContentSha256(stampedBase) },
    { ...baseFields, slug: 'unstamped' },
    { ...changedBase, reviewed: '2026-12-06', reviewedSha256: caseContentSha256(changedBase) },
  ];
  const slugs = (env: Record<string, string>) => publishableCases(cases, env).map((c: { slug: string }) => c.slug);
  const all = ['stamped', 'unstamped', 'changed-after-reread'];
  assert.deepEqual(slugs({}), ['stamped'], 'an unknown environment fails closed');
  assert.deepEqual(slugs({ VERCEL_ENV: 'production' }), ['stamped']);
  assert.deepEqual(slugs({ VERCEL_ENV: 'development' }), ['stamped']);
  assert.deepEqual(slugs({ VERCEL_ENV: 'preview' }), all);
  assert.deepEqual(slugs({ GITHUB_ACTIONS: 'true' }), all);
  assert.deepEqual(slugs({ PROOF_CASES_INCLUDE_DRAFTS: '1' }), all);
  assert.deepEqual(
    slugs({ VERCEL_ENV: 'production', GITHUB_ACTIONS: 'true', PROOF_CASES_INCLUDE_DRAFTS: '1' }),
    ['stamped'],
    'production never publishes a draft, whatever else is set',
  );
});

test('case compiler refuses a review stamp that is not a real day on or after the case date', async () => {
  const sha = caseContentSha256(await compileFixture([]));
  await assert.rejects(compileFixture(['reviewed: 2026-11-31', `reviewed_sha256: ${sha}`]), /fixture\.md:.*reviewed/);
  await assert.rejects(compileFixture(['reviewed: 2026-09-30', `reviewed_sha256: ${sha}`]), /fixture\.md:.*reviewed/);
  await assert.rejects(compileFixture(['reviewed: soon', `reviewed_sha256: ${sha}`]), /fixture\.md:.*reviewed/);
});

test('the case compiler build step writes no unreviewed case unless told the build is not production', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'proof-case-prod-'));
  try {
    mkdirSync(path.join(dir, 'scripts'));
    mkdirSync(path.join(dir, 'content', 'cases'), { recursive: true });
    for (const f of ['compileCases.mjs', 'compileGuides.mjs']) {
      copyFileSync(path.join(root, 'scripts', f), path.join(dir, 'scripts', f));
    }
    const write = (slug: string, extra: string[]) => writeFileSync(path.join(dir, 'content', 'cases', `${slug}.md`), [
      '---', 'title: Fixture', `slug: ${slug}`, 'date: 2026-10-01', 'category: Talk',
      'evidence_class: Internal AI operational outcome',
      'description: Fixture.', 'lead: Fixture.', ...extra, '---', 'Body.',
    ].join('\n'));
    write('stamped', []);
    const sha = caseContentSha256((await compileCases(path.join(dir, 'content', 'cases')))[0]);
    write('stamped', ['reviewed: 2026-10-02', `reviewed_sha256: ${sha}`]);
    write('unstamped', []);
    const run = (env: Record<string, string>, args: string[] = []) => {
      const clean = { ...process.env, VERCEL_ENV: '', GITHUB_ACTIONS: '', PROOF_CASES_INCLUDE_DRAFTS: '', ...env };
      const res = spawnSync(process.execPath, [path.join(dir, 'scripts', 'compileCases.mjs'), ...args], { env: clean, encoding: 'utf8' });
      assert.equal(res.status, 0, res.stderr);
      return { out: readFileSync(path.join(dir, 'constants.cases.generated.ts'), 'utf8'), log: res.stdout + res.stderr };
    };
    for (const env of [{ VERCEL_ENV: 'production' }, {}]) {
      const built = run(env);
      assert.match(built.out, /"slug": "stamped"/);
      assert.doesNotMatch(built.out, /"slug": "unstamped"/, `${JSON.stringify(env)}: must not publish an unreviewed case`);
      assert.match(built.log, /unstamped/, 'the build log names the held case');
    }
    assert.match(run({ VERCEL_ENV: 'preview' }).out, /"slug": "unstamped"/, 'the preview shows every case for review');
    assert.match(run({}, ['--all']).out, /"slug": "unstamped"/, 'the authoring compile writes every case');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The back link targets the #cases list on /proof. A client-side <Link> would change
// only the path, and ScrollToTop then scrolls to the top, skipping the fragment; a
// plain anchor lets the browser land on the list (as /works#reference-architectures does).
test('a case page links back to the /proof cases list with a plain anchor and renders evidence class + contextual CTA', () => {
  const app = readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const page = app.slice(app.indexOf('const ProofCasePage = '), app.indexOf('const WorksPage = '));
  assert.ok(page.length > 0, 'expected ProofCasePage in App.tsx');
  assert.match(page, /<a href="\/proof#cases"/);
  assert.doesNotMatch(page, /<Link to="\/proof#cases"/);
  assert.match(app, /id="cases"[^>]*scroll-mt-40/, '/proof#cases must clear the 137px combined sticky header (scroll-mt-40 = 160px)');
  assert.match(page, /entry\.evidenceClass/);
  assert.match(page, /evidenceClassScopeNote\(entry\.evidenceClass\)/);
  assert.match(page, /data-cta-location="proof_case_cta"/);
  assert.match(page, /to="\/connect"/);

  // Verify the CTA location attribute is accepted by existing ctaClick without modifying analytics/.
  const params = ctaClickParams({
    href: '/connect',
    label: 'Discuss a similar system (proctor-agenthack-2026)',
    location: 'proof_case_cta',
    pageHref: 'https://www.danmercede.com/proof/cases/proctor-agenthack-2026',
  });
  assert.ok(params, 'expected ctaClickParams to recognize /connect CTA');
  assert.equal(params!.cta_kind, 'connect');
  assert.equal(params!.cta_destination, '/connect');
  assert.equal(params!.cta_location, 'proof_case_cta');
});
