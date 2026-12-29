// Compile content/cases/*.md (frontmatter + markdown body) into a committed
// constants.cases.generated.ts bundle exporting PROOF_CASES: ProofCase[].
//
// Proof cases are real, sourced case narratives rendered at /proof/cases/<slug>.
// They are deliberately NOT /case-studies, which hold illustrative reference
// architectures and must say "not a client implementation or measured case study".
//
// Integrity gate:
// - Reuses the strict guides frontmatter contract (scripts/compileGuides.mjs `parse`).
// - Refuses Unicode long dashes (U+2013/2014/2015) and `automated: true`.
// - Requires an allowlisted `evidence_class` so internal systems and hackathon
//   benchmarks are never misrepresented as external client engagements.
// - Binds the review stamp (`reviewed: YYYY-MM-DD`) cryptographically to the
//   canonical LF-normalized JSON SHA-256 of every visible and metadata field via
//   `reviewed_sha256: <64-char-hex>`. Half-stamps and malformed hashes fail compile;
//   post-review text edits hold back the case fail-closed in production and unknown
//   environments while remaining visible in Vercel preview / CI builds for re-review.
//
// Run: node scripts/compileCases.mjs [--all | --check | --print-hashes]
//   (no flag):      the build step (prebuild). Writes publishableCases(all) only.
//   --all:          the authoring compile (`npm run compile:cases`). Writes every case.
//   --check:        exit 1 if the committed bundle differs from a fresh --all compile; never writes.
//   --print-hashes: print `<slug>  <sha256>  <status>` for every case; never writes.
import { createHash } from 'node:crypto';
import { promises as fs, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isCalendarDate, parse } from './compileGuides.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CASES_DIR = path.join(ROOT, 'content', 'cases');
const OUT_FILE = path.join(ROOT, 'constants.cases.generated.ts');
const LONG_DASH_RE = /[\u2013\u2014\u2015]/;

export const EVIDENCE_CLASSES = [
  'Internal AI operational outcome',
  'Demonstration / benchmark',
  'Commercial operations outcome',
  'External engineering engagement',
  'External client outcome',
];

export const SHA256_HEX = /^[0-9a-f]{64}$/;

const SAFE_SOURCE_REPO_RE = /^(?:https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/.*)?|\/(?:guides|works)\/[A-Za-z0-9_./-]+)$/;

// Canonical LF-normalized JSON payload over every visible and metadata case field,
// excluding `reviewed` and `reviewedSha256`. Must stay byte-identical to
// `canonicalCaseHashPayload` in data/proofCases.ts (verified by tests/proofCaseHashGate.test.ts).
export function canonicalCasePayload(entry) {
  return JSON.stringify([
    entry.title,
    entry.slug,
    entry.date,
    entry.modified ?? null,
    entry.category,
    entry.evidenceClass,
    entry.description,
    entry.lead,
    entry.youtube ?? null,
    entry.image ?? null,
    entry.imageAlt ?? null,
    entry.sourceRepo ?? null,
    entry.sourceRepoLabel ?? null,
    entry.body.replace(/\r\n/g, '\n'),
  ]);
}

export function caseContentSha256(entry) {
  return createHash('sha256').update(canonicalCasePayload(entry), 'utf8').digest('hex');
}

export function isCaseReviewCurrent(entry) {
  if (typeof entry.reviewed !== 'string' || entry.reviewed.length === 0) return false;
  if (typeof entry.reviewedSha256 !== 'string' || !SHA256_HEX.test(entry.reviewedSha256)) return false;
  if (entry.modified && entry.modified > entry.reviewed) return false;
  return entry.reviewedSha256 === caseContentSha256(entry);
}

export async function compileCases(dir = CASES_DIR) {
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md')).sort();
  const seen = new Set();
  const cases = [];
  for (const file of files) {
    const raw = await fs.readFile(path.join(dir, file), 'utf8');
    if (LONG_DASH_RE.test(raw)) {
      throw new Error(`${file}: contains a banned Unicode long dash (U+2013/2014/2015)`);
    }
    const parsed = parse(raw, file, {
      extraOptionalKeys: ['evidence_class', 'reviewed_sha256', 'source_repo', 'source_repo_label'],
      rejectEmptyOptionalKeys: ['reviewed', 'reviewed_sha256', 'evidence_class', 'source_repo', 'source_repo_label'],
    });
    if (parsed.automated) {
      throw new Error(
        `${file}: a case cannot be "automated: true"; it needs a human reread (reviewed: YYYY-MM-DD + reviewed_sha256: <64-hex>)`,
      );
    }
    if (!parsed.evidence_class || !EVIDENCE_CLASSES.includes(parsed.evidence_class)) {
      throw new Error(
        `${file}: frontmatter "evidence_class" is required and must be one of [${EVIDENCE_CLASSES.join(', ')}], got ${JSON.stringify(parsed.evidence_class)}`,
      );
    }
    const hasReviewed = 'reviewed' in parsed;
    const hasHash = 'reviewed_sha256' in parsed;
    if (hasReviewed !== hasHash) {
      throw new Error(
        `${file}: half-stamp refused; frontmatter "reviewed" and "reviewed_sha256" must be provided together`,
      );
    }
    if (hasReviewed) {
      if (!isCalendarDate(parsed.reviewed) || parsed.reviewed < parsed.date) {
        throw new Error(
          `${file}: frontmatter "reviewed" must be a real YYYY-MM-DD on or after the case date, got ${JSON.stringify(parsed.reviewed)}`,
        );
      }
      if (!SHA256_HEX.test(parsed.reviewed_sha256)) {
        throw new Error(
          `${file}: frontmatter "reviewed_sha256" must be a 64-character lowercase hex SHA-256 digest, got ${JSON.stringify(parsed.reviewed_sha256)}`,
        );
      }
    }
    if ('source_repo' in parsed && !SAFE_SOURCE_REPO_RE.test(parsed.source_repo)) {
      throw new Error(
        `${file}: frontmatter "source_repo" must be a public GitHub URL or /guides|/works path, got ${JSON.stringify(parsed.source_repo)}`,
      );
    }
    if ('source_repo_label' in parsed && !('source_repo' in parsed)) {
      throw new Error(`${file}: frontmatter "source_repo_label" requires "source_repo"`);
    }
    if (seen.has(parsed.slug)) throw new Error(`${file}: duplicate case slug "${parsed.slug}"`);
    seen.add(parsed.slug);

    const {
      evidence_class: evidenceClass,
      reviewed_sha256: reviewedSha256,
      source_repo: sourceRepo,
      source_repo_label: sourceRepoLabel,
      ...rest
    } = parsed;

    cases.push({
      ...rest,
      evidenceClass,
      ...(reviewedSha256 ? { reviewedSha256 } : {}),
      ...(sourceRepo ? { sourceRepo } : {}),
      ...(sourceRepoLabel ? { sourceRepoLabel } : {}),
    });
  }
  // Newest first, stable by slug for ties (deterministic output).
  cases.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return cases;
}

// Publish gate. A person reads each case in the Vercel preview and then records the reread
// as `reviewed: YYYY-MM-DD` paired with `reviewed_sha256: <64-hex>` matching the
// canonical digest of the reviewed text. Unreviewed or tampered cases are compiled
// only on an explicit non-production signal: a Vercel preview build, a GitHub Actions
// run (which never deploys), or PROOF_CASES_INCLUDE_DRAFTS=1 for a local build. Any
// other build, including one whose environment is unknown, keeps only hash-verified
// reviewed cases, and VERCEL_ENV=production always does.
export function draftsAllowed(env = process.env) {
  if (env.VERCEL_ENV === 'production') return false;
  return env.VERCEL_ENV === 'preview' || env.GITHUB_ACTIONS === 'true' || env.PROOF_CASES_INCLUDE_DRAFTS === '1';
}

export function publishableCases(cases, env = process.env) {
  if (draftsAllowed(env)) return cases;
  return cases.filter((c) => isCaseReviewCurrent(c));
}

export function renderCasesBundle(cases) {
  const header =
    '// GENERATED FILE (do not edit by hand).\n' +
    '// Source: content/cases/*.md (frontmatter + markdown body).\n' +
    '// Regenerated by scripts/compileCases.mjs: node scripts/compileCases.mjs\n' +
    '// Static, in-repo content (NOT substrate-sourced). See AGENTS.md.\n\n' +
    "import type { ProofCase } from './types';\n\n" +
    'export const PROOF_CASES: ProofCase[] = ';
  return `${header}${JSON.stringify(cases, null, 2)};\n`;
}

function holdReason(entry) {
  if (!entry.reviewed || !entry.reviewedSha256) {
    return 'no current reviewed + reviewed_sha256 stamp; not a preview build';
  }
  if (entry.modified && entry.modified > entry.reviewed) {
    return `modified (${entry.modified}) is later than reviewed (${entry.reviewed})`;
  }
  const actual = caseContentSha256(entry);
  if (entry.reviewedSha256 !== actual) {
    return `reviewed_sha256 mismatch: stamped ${entry.reviewedSha256.slice(0, 12)}, current ${actual.slice(0, 12)}`;
  }
  return 'held by publish gate';
}

async function main() {
  const all = await compileCases();

  if (process.argv.includes('--print-hashes')) {
    for (const c of all) {
      const digest = caseContentSha256(c);
      const status = !c.reviewedSha256
        ? 'unstamped'
        : isCaseReviewCurrent(c)
          ? `current (reviewed ${c.reviewed})`
          : `stale (stamped ${c.reviewedSha256.slice(0, 12)})`;
      console.log(`${c.slug}  ${digest}  ${status}`);
    }
    return;
  }

  // --check and --all use the committed bundle, which always carries every case.
  const checking = process.argv.includes('--check');
  const cases = checking || process.argv.includes('--all') ? all : publishableCases(all);
  for (const held of all.filter((c) => !cases.includes(c))) {
    console.log(`compileCases: holding back "${held.slug}" (${holdReason(held)})`);
  }
  const out = renderCasesBundle(cases);
  if (checking) {
    const committed = await fs.readFile(OUT_FILE, 'utf8').catch(() => '');
    if (committed !== out) {
      console.error('compileCases: constants.cases.generated.ts does not match content/cases; run `npm run compile:cases` and commit.');
      process.exit(1);
    }
    console.log(`compileCases: committed bundle matches ${cases.length} case(s).`);
    return;
  }
  await fs.writeFile(OUT_FILE, out, 'utf8');
  console.log(`compileCases: wrote ${cases.length} case(s) -> ${path.relative(ROOT, OUT_FILE)}`);
}

// Run main() only when this file is the process entry (real paths compared, as in
// scripts/compileNotes.mjs), so tests can import it without writing the bundle.
function isEntryPoint() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isEntryPoint()) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
