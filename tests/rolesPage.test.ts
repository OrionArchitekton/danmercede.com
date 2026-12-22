import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ABOUT_BIO,
  AI_RELIABILITY_BRIDGE,
  AI_RELIABILITY_TARGET_URL,
  CONTACT_INTENTS,
  FOOTER_LINKS,
  NAV_ITEMS,
  RECRUITER_FAST_TRACK,
  contactHref,
} from '../constants';
import { SPEAKING_IDENTITY } from '../speakingData';
import { ROUTE_META, UNLISTED_ROUTE_META, renderSeoBlock, routeMetaFor } from '../seoMeta';
import { buildSitemapExtraEntries, collectRoutes } from '../scripts/injectRouteMeta';

/**
 * Dan decision n1863 (2026-12-16): the recruiter content leaves the homepage and
 * /connect for an unlisted /roles page. /connect leads with AI reliability audits
 * and advisory (routed to OIA /ai-reliability), then speaking and workshops, then
 * open source. /roles is reachable only by direct link: noindex, and absent from
 * the sitemap, llms.txt, the nav, and the footer.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
const slice = (start: string, end: string) => {
  const a = appSrc.indexOf(start);
  const b = appSrc.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `App.tsx must contain ${start} before ${end}`);
  return appSrc.slice(a, b);
};

test('the homepage no longer carries the hiring link', () => {
  const home = slice('const HomePage', '\nconst ');
  assert.doesNotMatch(home, /Hiring\?/);
  assert.doesNotMatch(home, /home_recruiter/);
  assert.doesNotMatch(home, /recruiter-fast-track/);
  assert.doesNotMatch(home, /\/roles/);
});

test('/connect leads with AI reliability audits, then speaking and workshops, then open source', () => {
  assert.deepEqual(
    CONTACT_INTENTS.slice(0, 3).map((i) => i.id),
    ['implementation', 'speaking', 'collaboration'],
  );
  const [audits, speaking, openSource] = CONTACT_INTENTS;
  assert.equal(audits.label, 'AI reliability audits and advisory');
  assert.equal(contactHref(audits), AI_RELIABILITY_BRIDGE.href);
  assert.ok(
    AI_RELIABILITY_TARGET_URL.startsWith('https://www.orionintelligenceagency.com/ai-reliability?'),
    'the live bridge target is OIA /ai-reliability',
  );
  assert.equal(speaking.label, 'Speaking and workshops');
  assert.match(openSource.label, /^Open source/);
});

test('/connect no longer renders the recruiter block or the resume download', () => {
  const connect = slice('const ConnectPage', 'const RolesPage');
  assert.doesNotMatch(connect, /RECRUITER_FAST_TRACK/);
  assert.doesNotMatch(connect, /RESUME_PDF_PATH/);
  assert.doesNotMatch(connect, /id="recruiter-fast-track"/);
});

test('/roles carries the recruiter content verbatim and keeps resume access', () => {
  const roles = slice('const RolesPage', 'const LegalPage');
  for (const token of [
    'id="recruiter-fast-track"',
    '<p className="folio-index text-copper-400 mb-1.5">Hiring</p>',
    '{RECRUITER_FAST_TRACK.heading}',
    '{RECRUITER_FAST_TRACK.headline}',
    '{RECRUITER_FAST_TRACK.summary}',
    '{RECRUITER_FAST_TRACK.logistics}',
    'RECRUITER_FAST_TRACK.proofPills.map(',
    'href={RESUME_PDF_PATH}',
    'Download 1-page resume (PDF)',
    'Email about a role',
    'Inspect technical proof',
  ]) {
    assert.ok(roles.includes(token), `/roles is missing ${token}`);
  }
  assert.doesNotMatch(appSrc, /TECHNICAL SCREENING|DUAL-TRACK/i, 'the label is one plain word');
  assert.match(roles, /usePageMeta\(UNLISTED_ROUTE_META\['\/roles'\], \{ noindex: true \}\)/);
  const employment = CONTACT_INTENTS.find((i) => i.id === 'employment');
  assert.ok(employment, 'the role email keeps its intent');
  assert.match(roles, /contactHref\(EMPLOYMENT_INTENT\)/);
  assert.match(appSrc, /<Route path="\/roles" element=\{<RolesPage \/>\} \/>/);
});

// Wording of 2026-12-22: operator roles first; engineering is the evidence.
test('/roles leads with the operator headline and opens to matching roles', () => {
  assert.equal(RECRUITER_FAST_TRACK.headline, 'Operator & Systems Builder | AI Adoption, Implementation & Business Operations');
  const roles = slice('const RolesPage', 'const LegalPage');
  assert.ok(roles.indexOf('{RECRUITER_FAST_TRACK.headline}') < roles.indexOf('{RECRUITER_FAST_TRACK.summary}'), 'the headline comes first');
  assert.match(RECRUITER_FAST_TRACK.summary, /^Open to full-time and contract roles in AI adoption, implementation, and business operations\b/);
  const composer = fs.readFileSync(path.join(root, 'components', 'ConnectComposer.tsx'), 'utf8');
  for (const [where, text] of [['/roles', JSON.stringify(RECRUITER_FAST_TRACK)], ['the role intent', JSON.stringify(CONTACT_INTENTS)], ['the contact form', composer]]) {
    assert.doesNotMatch(text, /Staff ?\/ ?Principal|Forward-Deployed|\bFDE\b|engineering leadership/i, `${where} has no old role target`);
  }
});

// Give the dates of the earlier work, never a total.
test('the biographies give the dates of the earlier work, not a total of years', () => {
  for (const [where, text] of [['/about', JSON.stringify(ABOUT_BIO)], ['the speaker bios', JSON.stringify(SPEAKING_IDENTITY)]]) {
    assert.doesNotMatch(text, /\bfifteen years\b|\b15\+? years\b/i, `${where} gives no total`);
    assert.ok(text.includes('2006-2009') && text.includes('2011-2014'), `${where} gives the dates`);
  }
});

test('/roles is unlisted: noindex, no canonical, and absent from ROUTE_META, the sitemap, llms.txt, nav and footer', () => {
  assert.ok(!('/roles' in ROUTE_META), '/roles must not be a listed route');
  const meta = UNLISTED_ROUTE_META['/roles'];
  assert.ok(meta, '/roles has unlisted meta');
  assert.equal(meta.noindex, true);
  assert.deepEqual(routeMetaFor('/roles'), meta, 'the client resolves the same noindex meta the build bakes');

  const head = renderSeoBlock('/roles', meta);
  assert.match(head, /<meta name="robots" content="noindex, follow" \/>/);
  assert.doesNotMatch(head, /rel="canonical"/);
  assert.doesNotMatch(head, /og:url/);
  assert.doesNotMatch(head, /index, follow, max-image-preview/);

  const baked = collectRoutes().find((r) => r.path === '/roles');
  assert.ok(baked, '/roles is prerendered so direct links get a real page');
  assert.equal(baked.meta.noindex, true);

  const sitemap = fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8') + buildSitemapExtraEntries();
  assert.doesNotMatch(sitemap, /\/roles\b/);
  const llms = fs.readFileSync(path.join(root, 'public', 'llms.txt'), 'utf8');
  assert.doesNotMatch(llms, /\/roles\b/);
  assert.ok(!NAV_ITEMS.some((n) => n.path === '/roles'));
  assert.ok(!FOOTER_LINKS.some((l) => l.href === '/roles'));
});

test('no page links to /roles; it is reachable by direct link only', () => {
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', 'build', 'build-ssr', 'tests', 'docs', 'specs', '.git'].includes(entry.name)) continue;
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (/\.(tsx?|mjs|json|txt|xml|md|html)$/.test(entry.name)) {
        const src = fs.readFileSync(p, 'utf8');
        if (/(?:to|href)=["{`']+\/roles\b|["'`]\/roles["'`#?]/.test(src)) {
          const rel = path.relative(root, p);
          // Only the route table, the unlisted meta map, and the analytics route
          // allowlist may name it; none of them is a link.
          // vercel.json may name it only as the /roles/ to /roles slash redirect
          // (a server redirect, not a link), checked exactly below.
          if (rel === 'vercel.json') {
            const cfg = JSON.parse(src) as { redirects: Array<{ source: string; destination: string }> };
            const named = cfg.redirects.filter((r) => /\/roles\b/.test(r.source) || /\/roles\b/.test(r.destination));
            if (!(named.length === 1 && named[0].source === '/roles/' && named[0].destination === '/roles')) offenders.push(rel);
          } else if (!['App.tsx', 'seoMeta.ts', path.join('analytics', 'ctaClick.ts')].includes(rel)) offenders.push(rel);
        }
      }
    }
  };
  walk(root);
  assert.deepEqual(offenders, []);
  assert.doesNotMatch(appSrc, /(?:to|href)=["{`']+\/roles\b/);
});

test('the old /connect#recruiter-fast-track deep link forwards to /roles', () => {
  const connect = slice('const ConnectPage', 'const RolesPage');
  assert.match(connect, /hash === '#recruiter-fast-track'/);
  // Campaign tags on a saved link survive the forward (the analytics redactor filters them).
  assert.match(connect, /navigate\(\{ pathname: '\/roles', search \}, \{ replace: true \}\)/);
});

// Review pipeline (PR 314): a direct /roles visit must get the same page security
// headers as /connect, and recruiter CTA events must keep their source page.
test('/roles and /roles/ get the page CSP and anti-framing headers', () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
  };
  for (const url of ['/roles', '/roles/', '/connect']) {
    const rule = config.headers.find(
      (r) => !r.source.includes(':') && new RegExp(`^${r.source}$`).test(url) && r.headers.some((h) => h.key === 'Content-Security-Policy'),
    );
    assert.ok(rule, `${url}: no page CSP rule`);
    const csp = rule.headers.find((h) => h.key === 'Content-Security-Policy')!.value;
    assert.match(csp, /frame-ancestors 'none'/, `${url}: anti-framing`);
  }
});

test('recruiter CTA events on /roles keep their source page', async () => {
  const { routeForAnalytics } = await import('../analytics/ctaClick');
  assert.equal(routeForAnalytics('/roles'), '/roles');
  assert.equal(routeForAnalytics('/roles/'), '/roles');
});


// Merge of PR 314 with PR 318 (2026-12-18): both mark pages noindex. /roles is
// UNLISTED (noindex, no canonical, no og:url), while a thin essay is noindex but
// keeps its canonical and og:url. Both must hold together.
test('unlisted /roles and a noindex thin essay keep their different canonical rules', async () => {
  const seo = await import('../seoMeta');
  const roles = seo.renderSeoBlock('/roles', seo.UNLISTED_ROUTE_META['/roles']);
  assert.equal(seo.UNLISTED_ROUTE_META['/roles'].robots, seo.NOINDEX_ROBOTS);
  assert.match(roles, /<meta name="robots" content="noindex, follow" \/>/);
  assert.doesNotMatch(roles, /rel="canonical"/);
  assert.doesNotMatch(roles, /property="og:url"/);

  const thin = seo.thoughtPaths().find((p) => seo.routeMetaFor(p)?.robots === seo.NOINDEX_ROBOTS);
  assert.ok(thin, 'expected a thin essay in the corpus');
  const essay = seo.renderSeoBlock(thin, seo.routeMetaFor(thin)!);
  assert.match(essay, /<meta name="robots" content="noindex, follow" \/>/);
  assert.match(essay, new RegExp(`<link rel="canonical" href="https://www\\.danmercede\\.com${thin}" />`));
  assert.match(essay, /property="og:url"/);

  // /roles stays out of every sitemap source.
  assert.equal(Object.keys(seo.ROUTE_META).includes('/roles'), false);
});
