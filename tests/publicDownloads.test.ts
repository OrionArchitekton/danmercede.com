import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { RESOURCES, CASE_STUDIES } from '../constants';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = path.join(projectRoot, 'public', 'assets');

/**
 * Regression guard for the 2026-09-29 site audit (Executive Deck finding).
 *
 * The 2026-07-26 honesty pass removed unsourced outcome figures from the /proof
 * cards and scanned the case-study DOCX downloads, but the Executive Deck (PPTX,
 * plus an unlinked PDF twin) kept serving the same figures because nothing
 * scanned those file types. The fix is on the coverage axis, not the file: a
 * document served from public/assets must be linked from the site, and a
 * document type this suite cannot read must carry a human review bound to the
 * exact bytes that were reviewed.
 */

const DOCUMENT_EXTS = new Set(['.pdf', '.pptx', '.docx', '.doc', '.ppt', '.xlsx']);

// The downloads whose prose caseStudyHonesty.test.ts actually reads and scans:
// the CASE_STUDIES DOCX files, not every DOCX. A file-type rule here is what let
// the template (and before it, the deck) sit unscanned.
const SCANNED = new Set(
  CASE_STUDIES.filter((c) => c.filePath.toLowerCase().endsWith('.docx')).map((c) => c.filePath.slice('/assets/'.length)),
);

// Served documents of a type no test can read, keyed by path under public/assets.
// The sha256 pins the reviewed bytes: replacing the file fails this suite until
// someone re-reviews it and updates the hash (`sha256sum public/assets/<file>`).
// `renderedFrom` pins the source a document is rendered from, in the same
// reviewed record as the document's own hash. It is a tripwire, not proof: no
// test can read the PDF's text, so nothing here confirms these bytes were
// rendered from that source. What it enforces is that the source and the PDF
// are re-pinned together: an edit to the source fails until this record is
// updated, and the render procedure in the source's README runs at that step.
const REVIEWED_UNSCANNED: Record<string, { sha256: string; review: string; renderedFrom?: { path: string; sha256: string } }> = {
  'Case_Study_Template.docx': {
    sha256: '604413e451b238ede4a0617c0258a6d6816f7780bcaca16037292032fccbc494',
    review: '2026-09-29: blank template. Field labels only (e.g. ROI Scorecard, Baseline KPI) with no figures, percentages, or currency. The case-study scanner is not applied because it bans those labels as claim shapes.',
  },
  'Speaking_One_Sheet.pdf': {
    sha256: 'b583652ee6e7cc3a15b8211833a9a2de17fffe7a8c344522013786d0864a79b8',
    review: '2026-12-29: the sentence about offline backup demos is gone; no other text change (pdftotext compared). 2026-12-22: the footer gives the company name without a postal address; no other text change (pdftotext compared). 2026-12-22: the total of fifteen years is gone (the dates stay); no other text change (pdftotext compared). 2026-12-22: 24 Hour Fitness sentence corrected (2021 to 2025 at the company, moved up from sales to General Manager); no other text change (pdftotext compared). 2026-12-05: refreshed with the checked chronology (Apple and Diageo via Mosaic Sales Solutions 2006-2009, Nestle USA 2011-2014) and the UiPath AgentHack 2026 finalist wording (31 finalists from 203 judged submissions, Track 3, no finale presentation or prize), $3M+ P&L parity, delivered NODES 2026 + upcoming OpsWorld 2027, verified OSS links. Zero outcome figures.',
    renderedFrom: { path: 'docs/one-sheets/speaking-one-sheet.html', sha256: '26128a27b47f6c58117fce007f75c0de66e06c2a3eab3031085e5d033636a1a3' },
  },
  'Dan_Mercede_Resume.pdf': {
    sha256: '831abe85f5417e153ee62a07594d735565f850c45a7fe98a9c14ca2fe5c0deec',
    review: '2026-12-23: the second line of the first job describes the diagnostic-first service as an offer; no other text change (pdftotext compared). 2026-12-22: the 24 Hour Fitness heading names no place (the bullet names the club), and the guide count is 30+; no other text change (pdftotext compared). 2026-12-22: Experience moved above the open-source section; no text change (pdftotext compared). 2026-12-22: new headline (AI Adoption, Implementation & Business Operations), the summary starts with the operator work, and both totals of fifteen years are gone (the dates stay); no other text change (pdftotext compared). 2026-12-22: package version numbers removed, names and counts stay; no other text change (pdftotext compared). 2026-12-22: counts read at their sources (7 packages, 6 on PyPI, orion-browser-oss added; failclosed more than 200 tests; 30 guides); no other text change (pdftotext compared). 2026-12-22: 24 Hour Fitness entry and summary corrected (moved up from sales to General Manager; awards named by title and year; unsourced target streak removed); no other text change (pdftotext compared). 2026-12-09: current OIA title aligned with LinkedIn (Principal AI Systems Engineer, was Founder & Principal); no other text change (pdftotext diff is that one line). 2026-12-05: 1-page Letter ATS-safe public candidate resume rendered from docs/one-sheets/dan-mercede-resume.html with the checked chronology (Apple and Diageo via Mosaic Sales Solutions 2006-2009, Nestle USA 2011-2014, B.A. Economics Queen\'s University) and the UiPath AgentHack 2026 finalist recognition (31 finalists from 203 judged submissions, Track 3, no finale presentation or prize), $3M+ P&L parity, 5 merged upstream PRs, 5 PyPI + 1 npm packages, NODES 2026 delivered, OpsWorld 2027 accepted. Zero phone/Gmail/address PII, zero $6M/50+/Day of Data/winner overclaim, zero long dashes (enforced by tests/resumePdf.test.ts).',
    renderedFrom: { path: 'docs/one-sheets/dan-mercede-resume.html', sha256: '4ff7c1d14044a1ded34389045e0ccec0d771501cdb5b23aa2ca41ece467fb8c2' },
  },
};

// Source files that can carry an href to a downloadable document.
const HREF_SOURCES = [
  'App.tsx',
  'constants.ts',
  'constants.generated.ts',
  'constants.guides.generated.ts',
  'seoMeta.ts',
  'public/llms.txt',
];

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const abs = path.join(dir, e.name);
    return e.isDirectory() ? walk(abs) : e.isFile() ? [abs] : [];
  });
}

// Every document anywhere under public/assets, as a path relative to it.
function servedDocuments(): string[] {
  return walk(assetsDir)
    .filter((abs) => DOCUMENT_EXTS.has(path.extname(abs).toLowerCase()))
    .map((abs) => path.relative(assetsDir, abs).split(path.sep).join('/'))
    .sort();
}

function linkedDocuments(): string[] {
  const paths = [...RESOURCES.map((r) => r.filePath), ...CASE_STUDIES.map((c) => c.filePath)];
  return [...new Set(paths.filter((p) => p.startsWith('/assets/')).map((p) => p.slice('/assets/'.length)))].sort();
}

const sha256 = (rel: string) =>
  crypto.createHash('sha256').update(fs.readFileSync(path.join(assetsDir, rel))).digest('hex');

test('every document served from public/assets is linked from the site, and vice versa', () => {
  const served = servedDocuments();
  // Positive control: the scan must see the known case-study downloads.
  assert.ok(
    served.includes('Reference_Architecture_Healthcare.docx'),
    'expected the document scan to find a known committed download',
  );
  assert.deepEqual(
    served,
    linkedDocuments(),
    'a document removed from the page must also stop being served (and a linked one must exist)',
  );
});

test('every served document the honesty scanner does not read has a review pinned to its bytes', () => {
  const problems: string[] = [];
  for (const rel of servedDocuments()) {
    if (SCANNED.has(rel)) continue;
    const entry = REVIEWED_UNSCANNED[rel];
    if (!entry) {
      problems.push(`${rel}: served but no test can read it; review it and add an entry, or remove it`);
    } else if (sha256(rel) !== entry.sha256) {
      problems.push(`${rel}: bytes changed since the ${entry.review.slice(0, 10)} review; re-review and update its sha256`);
    }
  }
  assert.deepEqual(problems, []);
});

test('a rendered document is re-pinned together with its source', () => {
  const rendered = Object.entries(REVIEWED_UNSCANNED).filter(([, e]) => e.renderedFrom);
  assert.ok(rendered.length > 0, 'expected the speaker one-sheet (positive control)');
  for (const [name, entry] of rendered) {
    const { path: source, sha256: pinned } = entry.renderedFrom!;
    const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(projectRoot, source))).digest('hex');
    assert.equal(actual, pinned, `${source} changed: re-render ${name} from it (see its README), then update this record's two hashes and review`);
  }
});

test('the unscanned-review ledger names only files that still exist', () => {
  const served = new Set(servedDocuments());
  const stale = Object.keys(REVIEWED_UNSCANNED).filter((name) => !served.has(name));
  assert.deepEqual(stale, [], 'drop ledger entries for files that are no longer served');
});

test('no source file links a document that is not served', () => {
  const served = new Set(servedDocuments());
  // Old download names that vercel.json redirects to a served file are fine.
  const cfg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'vercel.json'), 'utf8'));
  const redirected = new Set<string>(
    (cfg.redirects ?? []).map((r: { source: string }) => r.source.replace(/^\/assets\//, '')),
  );
  const hrefs = HREF_SOURCES.flatMap((rel) =>
    [...fs.readFileSync(path.join(projectRoot, rel), 'utf8').matchAll(/\/assets\/([A-Za-z0-9_./-]+\.(?:pdf|pptx|docx|doc|ppt|xlsx))/gi)].map(
      (m) => `${rel}: /assets/${m[1]}`,
    ),
  );
  // Positive control: the scan must find the Proof page's known download links.
  assert.ok(hrefs.some((h) => h.includes('Speaking_One_Sheet.pdf')), 'expected to find a known download href');
  const dangling = hrefs.filter((h) => {
    const name = h.slice(h.indexOf('/assets/') + '/assets/'.length);
    return !served.has(name) && !redirected.has(name);
  });
  assert.deepEqual(dangling, [], 'these hrefs point at documents the site no longer serves');
});

test('every vercel.json redirect into /assets lands on a served document', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'vercel.json'), 'utf8'));
  const served = new Set(servedDocuments());
  const intoAssets = (cfg.redirects ?? []).filter((r: { destination: string }) => r.destination.startsWith('/assets/'));
  assert.ok(intoAssets.length > 0, 'expected the old case-study download redirects (positive control)');
  const broken = intoAssets
    .map((r: { source: string; destination: string }) => r)
    .filter((r: { destination: string }) => !served.has(r.destination.slice('/assets/'.length)))
    .map((r: { source: string; destination: string }) => `${r.source} -> ${r.destination}`);
  assert.deepEqual(broken, [], 'these redirects point at documents the site no longer serves');
});
