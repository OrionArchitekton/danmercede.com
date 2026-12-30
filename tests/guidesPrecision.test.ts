import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUIDES } from '../constants.guides.generated';
import { compileGuides } from '../scripts/compileGuides.mjs';
import { compileCases } from '../scripts/compileCases.mjs';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

test('PM tutorial is bound to its installed-artifact walkthrough receipt', () => {
  const guide = readFileSync(new URL('../content/guides/coordinate-local-agents-with-orion-pm.md', import.meta.url));
  const receipt = JSON.parse(readFileSync(new URL('../docs/releases/orion-pm-0.1.1-validation.json', import.meta.url), 'utf8'));
  assert.equal(receipt.guide.source_sha256, createHash('sha256').update(guide).digest('hex'));
  // The install fence pins the release manifest; it must be the manifest the receipt validated.
  const pins = [...guide.toString('utf8').matchAll(/'([0-9a-f]{64}) {2}SHA256SUMS'/g)].map((m) => m[1]);
  assert.deepEqual(pins, [receipt.core.manifest_sha256]);
  assert.equal(receipt.core.version, '0.1.1');
  assert.equal(receipt.core.anonymous_download_verified, true);
  assert.deepEqual(receipt.walkthrough, {
    bash_blocks_executed: 7, exit: 0, done_status: 'done', done_claim: 'absent',
    unfinished_status: 'todo', unfinished_claim: 'absent', stale_refusal: 'stale_claim',
  });
});

// ---------------------------------------------------------------------------
// Review stamp: every guide says either when a human last reread it in full, or
// that no human reread it
// ---------------------------------------------------------------------------
// `reviewed` and `automated` are optional frontmatter fields at the compiler and type
// level, so an old checkout or a draft still compiles. This test is what makes ONE of
// them mandatory for every published guide, and never both:
//
//   reviewed: YYYY-MM-DD   a human reread the whole guide for accuracy that day. The
//                          reader sees "Reviewed <date>". It is a reread stamp and
//                          nothing more; it does not claim the guide's code was
//                          executed against any provider. Do not turn it into a
//                          "last tested" field.
//   automated: true        the guide came from the automated guides pipeline and no
//                          human reread it. The reader sees "Written and checked by my
//                          software factory" and no date claim.
//
// A new human guide sets `reviewed` to its publish date. A later full reread moves it
// forward. It can never predate the publish date. A human reread of an automated guide
// replaces `automated: true` with a `reviewed` stamp.

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function isRealCalendarDay(s: string): boolean {
  if (!ISO_DAY.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  // Reject rollover dates such as 2026-02-30, which Date silently normalizes.
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// A stamp more than two days ahead of today claims a reread that has not happened
// (same tolerance tests/headHygiene.test.ts gives sitemap lastmod values).
const MAX_FUTURE_DAYS = 2;

function reviewStampProblems(
  slug: string,
  reviewed: string | undefined,
  automated: unknown,
  published: string,
  today: Date,
): string[] {
  if (automated !== undefined && automated !== true) {
    return [`${slug}: automated must be exactly true when present (got ${JSON.stringify(automated)})`];
  }
  if (automated === true) {
    if (reviewed !== undefined) {
      return [`${slug}: has both "reviewed:" and "automated: true"; a guide is either human-reread or automated, never both`];
    }
    // No reread date bounds an automated guide's publish date, so bound it directly:
    // a real day, at most MAX_FUTURE_DAYS ahead (it drives sort order and the feed).
    if (!isRealCalendarDay(published)) return [`${slug}: date "${published}" is not a real YYYY-MM-DD calendar day`];
    const latestPublish = new Date(today.getTime() + MAX_FUTURE_DAYS * 86_400_000).toISOString().slice(0, 10);
    return published > latestPublish ? [`${slug}: date ${published} is in the future (latest allowed ${latestPublish})`] : [];
  }
  if (!reviewed) {
    return [`${slug}: no "reviewed:" or "automated: true" frontmatter (set reviewed to the publish date for a new human guide)`];
  }
  if (!isRealCalendarDay(reviewed)) return [`${slug}: reviewed "${reviewed}" is not a real YYYY-MM-DD calendar day`];
  const problems: string[] = [];
  // Same-length YYYY-MM-DD strings compare correctly as text.
  if (reviewed < published) problems.push(`${slug}: reviewed ${reviewed} predates publish date ${published}`);
  const latest = new Date(today.getTime() + MAX_FUTURE_DAYS * 86_400_000).toISOString().slice(0, 10);
  if (reviewed > latest) problems.push(`${slug}: reviewed ${reviewed} is in the future (latest allowed ${latest})`);
  return problems;
}

test('every guide carries exactly one of a well-formed reviewed date or automated: true', () => {
  assert.ok(GUIDES.length > 0, 'guards against a vacuous pass: the guides corpus is empty');
  const today = new Date();
  const problems = GUIDES.flatMap((g) => {
    const stamp = g as { reviewed?: string; automated?: unknown };
    return reviewStampProblems(g.slug, stamp.reviewed, stamp.automated, g.date, today);
  });
  assert.deepEqual(problems, [], `guide review stamps are missing or invalid:\n  ${problems.join('\n  ')}`);
});

test('the review-stamp checker flags each bad case and accepts a new guide', () => {
  const today = new Date('2026-09-29T12:00:00Z');
  assert.equal(reviewStampProblems('f', undefined, undefined, '2026-09-01', today).length, 1, 'missing');
  assert.equal(reviewStampProblems('f', '2026-02-30', undefined, '2026-01-01', today).length, 1, 'rollover date');
  assert.equal(reviewStampProblems('f', '2026-08-31', undefined, '2026-09-01', today).length, 1, 'predates publish');
  assert.equal(reviewStampProblems('f', '2099-01-01', undefined, '2026-09-01', today).length, 1, 'far future');
  assert.deepEqual(reviewStampProblems('f', '2026-09-01', undefined, '2026-09-01', today), [], 'a new guide stamps its publish date');
  assert.deepEqual(reviewStampProblems('f', '2026-10-01', undefined, '2026-09-01', today), [], 'within the two-day tolerance');
});

test('the review-stamp checker accepts automated: true alone and refuses both, neither, or a non-true value', () => {
  const today = new Date('2026-09-29T12:00:00Z');
  assert.deepEqual(reviewStampProblems('f', undefined, true, '2026-09-01', today), [], 'automated alone');
  assert.equal(reviewStampProblems('f', '2026-09-01', true, '2026-09-01', today).length, 1, 'both');
  assert.equal(reviewStampProblems('f', undefined, undefined, '2026-09-01', today).length, 1, 'neither');
  assert.equal(reviewStampProblems('f', undefined, true, '2099-12-03', today).length, 1, 'automated far-future publish date');
  assert.equal(reviewStampProblems('f', undefined, true, '2026-02-30', today).length, 1, 'automated rollover publish date');
  assert.deepEqual(reviewStampProblems('f', undefined, true, '2026-10-01', today), [], 'automated within the two-day tolerance');
  for (const bad of [false, 'true', 1, null]) {
    assert.equal(reviewStampProblems('f', undefined, bad, '2026-09-01', today).length, 1, `automated ${JSON.stringify(bad)}`);
    assert.equal(reviewStampProblems('f', '2026-09-01', bad, '2026-09-01', today).length, 1, `reviewed + automated ${JSON.stringify(bad)}`);
  }
});

// ---------------------------------------------------------------------------
// Delivery-claim precision: "exactly once" never stands alone
// ---------------------------------------------------------------------------
// "Exactly once" is the strongest delivery claim there is, and a real system only
// approximates it by composing a weaker guarantee with something else (deduplication,
// idempotent receivers, or a human who resolves the ambiguous case). A design that
// withholds a retry after an ambiguous outcome is AT MOST once; one that retries until
// acknowledged is AT LEAST once. The guides must say which one they actually provide.
//
// The rule is deliberately blunt: any clause (a sentence, or a part of one split at a
// semicolon, taken line by line so list items stand alone) that contains "exactly once"
// or "exactly-once" must, in that same clause, also say "at most once" or "at least
// once" (hyphenated or not). A sibling list item or another sentence cannot qualify it. It does not try to tell a
// delivery claim from an unrelated counting use of the phrase; that is judgment a
// pattern match does not have. If a non-delivery sentence trips it, reword the sentence.

const EXACTLY_ONCE = /\bexactly[\s-]+once\b/i;
const QUALIFIER = /\bat[\s-]+(most|least)[\s-]+once\b/i;

// Split the way a reader sees it: paragraphs (blank lines), then list items and
// headings, with soft-wrapped lines joined back together (Markdown renders a single
// newline as a space) and emphasis markers removed (so **exactly** once still reads
// as the phrase), then sentences, then semicolon clauses.
function splitUnits(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .flatMap((block) => block.split(/\n(?=\s*(?:[-*+]|\d+\.|#{1,6})\s)/))
    .map((unit) => unit.replace(/\s*\n\s*/g, ' ').replace(/\*\*|__|\*|`/g, ''))
    .flatMap((unit) => unit.split(/(?<=[.!?])\s+/))
    .flatMap((sentence) => sentence.split(/;\s*/))
    .filter((u) => u.trim());
}

function unqualifiedExactlyOnce(label: string, units: string[]): string[] {
  const problems: string[] = [];
  for (const unit of units) {
    const text = unit.replace(/\s+/g, ' ').trim();
    if (EXACTLY_ONCE.test(text) && !QUALIFIER.test(text)) {
      problems.push(`${label}: "${text.slice(0, 140)}"`);
    }
  }
  return problems;
}

test('no guide says "exactly once" unless the same clause names the guarantee it actually provides', async () => {
  const guides = await compileGuides();
  assert.ok(guides.length > 0, 'guards against a vacuous pass: the guides corpus is empty');
  const problems = guides.flatMap((g) =>
    unqualifiedExactlyOnce(g.slug, [g.title, g.description, g.lead, g.body].flatMap(splitUnits)),
  );
  assert.deepEqual(
    problems,
    [],
    `unqualified "exactly once" claim(s); say "at most once" or "at least once" in the same clause:\n  ${problems.join('\n  ')}`,
  );
});

// Proof cases (/proof/cases) make real-world claims, so the same delivery-claim rule
// applies to them as to guides.
test('no proof case says "exactly once" unless the same clause names the guarantee', async () => {
  const cases = await compileCases();
  assert.ok(cases.length > 0, 'guards against a vacuous pass: the cases corpus is empty');
  const problems = cases.flatMap((c) =>
    unqualifiedExactlyOnce(c.slug, [c.title, c.description, c.lead, c.body].flatMap(splitUnits)),
  );
  assert.deepEqual(problems, [], `unqualified "exactly once" claim(s) in proof cases:\n  ${problems.join('\n  ')}`);
});

// A case has no automated label, so `reviewed` is its only stamp. It stays optional
// at compile time so a case can be read in a preview before its reread; when present
// it must be a real day on or after the publish date and not in the future.
test('every proof case review stamp, when present, is well-formed', async () => {
  const cases = await compileCases();
  assert.ok(cases.length > 0, 'guards against a vacuous pass: the cases corpus is empty');
  const today = new Date();
  const problems = cases
    .filter((c) => c.reviewed !== undefined)
    .flatMap((c) => reviewStampProblems(c.slug, c.reviewed, undefined, c.date, today));
  assert.deepEqual(problems, [], `proof case review stamps are invalid:\n  ${problems.join('\n  ')}`);
});

test('the exactly-once checker flags a bare claim and passes a qualified one', () => {
  // Without this, a broken checker and a clean corpus look identical: both report
  // nothing. Drive the detector with fixtures before trusting its silence.
  assert.equal(unqualifiedExactlyOnce('fixture', ['Send exactly once under a lease.']).length, 1);
  assert.equal(unqualifiedExactlyOnce('fixture', splitUnits('An exactly-once pipeline.')).length, 1);
  // A sibling list item or a neighbouring clause must not launder the claim.
  assert.equal(unqualifiedExactlyOnce('fixture', splitUnits('1. Send exactly once.\n2. Retries are at least once.')).length, 1);
  assert.equal(unqualifiedExactlyOnce('fixture', splitUnits('The audit runs at least once daily; customer delivery is exactly once.')).length, 1);
  // Markdown shapes that render as the bare phrase: a soft-wrapped line and emphasis.
  assert.equal(unqualifiedExactlyOnce('fixture', splitUnits('Each email is sent exactly\nonce to the customer.')).length, 1);
  assert.equal(unqualifiedExactlyOnce('fixture', splitUnits('Each email is sent **exactly** once.')).length, 1);
  assert.deepEqual(
    unqualifiedExactlyOnce('fixture', [
      'Not exactly once: at most once, with ambiguous sends held for a human.',
      'Exactly-once is at-least-once plus an idempotent receiver.',
      'Send at most once under a lease.',
    ]),
    [],
  );
});

// ---------------------------------------------------------------------------
// The stamp the reader sees beside the publish date
// ---------------------------------------------------------------------------
// GuideDetailPage renders guideReviewStamp(guide). An automated guide makes no date
// claim at all: it says plainly that the software factory wrote and checked it.

test('guideReviewStamp shows the reread date for a human guide and an honest label for an automated one', async () => {
  const { guideReviewStamp, AUTOMATED_GUIDE_LABEL } = await import('../guideStamp');
  assert.equal(AUTOMATED_GUIDE_LABEL, 'Written and checked by my software factory');
  assert.equal(guideReviewStamp({ reviewed: '2026-11-17' }), 'Reviewed 2026-11-17');
  assert.equal(guideReviewStamp({ automated: true }), AUTOMATED_GUIDE_LABEL);
  assert.equal(guideReviewStamp({}), null);
  assert.doesNotMatch(AUTOMATED_GUIDE_LABEL, /\d/, 'the automated label carries no date claim');
  assert.doesNotMatch(AUTOMATED_GUIDE_LABEL, /[\u2013\u2014\u2015]/);
});

test('the guide page renders the stamp through guideReviewStamp, not a hard-coded "Reviewed"', () => {
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  assert.match(app, /guideReviewStamp\(guideMetaEntry\)/);
  assert.doesNotMatch(app, />Reviewed \{/, 'the reviewed label must come from guideReviewStamp');
});

// ---------------------------------------------------------------------------
// The usage guide's script prices a model by its own row, never by a shorter name
// ---------------------------------------------------------------------------
// The script is taken out of the guide text and run on made-up usage in a temporary
// home folder. It needs python3 (preinstalled on ubuntu-latest). Without python3 the
// test fails: a skipped check would look like a passed one.

test('weigh.py from the usage guide prices a model by its full ID and leaves an unknown one out', (t) => {
  const guide = readFileSync(new URL('../content/guides/where-claude-code-usage-goes.md', import.meta.url), 'utf8');
  const scripts = [...guide.matchAll(/```python\n([\s\S]*?)```/g)].map((m) => m[1]).filter((s) => s.includes('PRICES = {'));
  assert.equal(scripts.length, 1, 'the guide carries exactly one script with a price table');

  const home = mkdtempSync(path.join(os.tmpdir(), 'weigh-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const script = path.join(home, 'weigh.py');
  const logs = path.join(home, '.claude', 'projects', 'demo');
  writeFileSync(script, scripts[0]);
  mkdirSync(logs, { recursive: true });

  const weigh = (model: string): string => {
    // Made-up usage: 1M uncached, 3M one-hour writes, 100M cache reads, 0.4M output.
    const usage = {
      input_tokens: 1_000_000,
      cache_creation_input_tokens: 3_000_000,
      cache_creation: { ephemeral_1h_input_tokens: 3_000_000 },
      cache_read_input_tokens: 100_000_000,
      output_tokens: 400_000,
    };
    const record = { requestId: 'r1', timestamp: new Date().toISOString(), message: { model, usage } };
    writeFileSync(path.join(logs, 'demo.jsonl'), `${JSON.stringify(record)}\n`);
    // Python finds the home folder by HOME, on Windows by USERPROFILE. Set both, so the
    // script never reads the real transcripts of the person who runs the tests.
    const env = { ...process.env, HOME: home, USERPROFILE: home };
    const run = spawnSync('python3', ['-I', script, '7'], { encoding: 'utf8', env });
    assert.ok(!run.error, `python3 is needed to run the script from the guide: ${run.error?.message}`);
    return `${run.stdout}${run.stderr}`.trim();
  };

  const priced: Array<[string, string]> = [
    ['claude-opus-5-6', '$56'], // 1 x $4 + 3 x $8 + 100 x $0.20 + 0.4 x $20
    ['claude-opus-5-6-20261215', '$56'],
    ['claude-opus-5-20261001', '$95'], // 1 x $5 + 3 x $10 + 100 x $0.50 + 0.4 x $25
  ];
  for (const [model, usd] of priced) {
    const out = weigh(model);
    assert.ok(out.includes(`, ${usd} at list price`), `${model} costs ${usd}, got: ${out}`);
  }
  const unknown = weigh('claude-opus-5-9');
  assert.ok(
    unknown.includes('no price row for claude-opus-5-9: 104.4M tokens left out'),
    `an unknown model is named and left out, got: ${unknown}`,
  );
  assert.doesNotMatch(unknown, /at list price/, 'an unknown model gets no price');
});

// ---------------------------------------------------------------------------
// A required check that cannot start blocks merges too
// ---------------------------------------------------------------------------

test('the harness guide links the pull_request_target guide right after the skipped or missing check', () => {
  const slug = 'pull-request-target-blocked-public-repos';
  assert.ok(GUIDES.some((g) => g.slug === slug), 'the linked guide is published');
  const harness = GUIDES.find((g) => g.slug === 'the-fail-closed-harness');
  const body = harness?.body ?? '';
  const paragraphs = body.split(/\n\s*\n/);
  const at = paragraphs.findIndex((p) => p.endsWith('from a skipped or missing one.'));
  assert.ok(at >= 0, 'the paragraph about skipped or missing evaluations is there');
  assert.equal(
    paragraphs[at + 1],
    "A required check that cannot start blocks merges too. On December 3, 2026, GitHub's new default stopped mine: `startup_failure`, zero jobs. " +
      `[How I confirmed and fixed the pull_request_target block](/guides/${slug}).`,
  );
  assert.ok((harness?.modified ?? '') >= '2026-12-03', `the guide says "Updated ${harness?.modified}" but names a fact of 2026-12-03`);
});
