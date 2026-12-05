import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PROOF_CASE_EVIDENCE_CLASSES,
  canonicalCaseHashPayload,
  computeCaseSha256,
  evidenceClassScopeNote,
  isValidEvidenceClass,
  isValidReviewSha256,
  sha256Utf8Hex,
} from '../data/proofCases';
import {
  canonicalCasePayload,
  caseContentSha256,
  compileCases,
  isCaseReviewCurrent,
  publishableCases,
} from '../scripts/compileCases.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeFixtureMarkdown(overrides: {
  title?: string;
  slug?: string;
  date?: string;
  modified?: string;
  category?: string;
  evidence_class?: string;
  description?: string;
  lead?: string;
  youtube?: string;
  source_repo?: string;
  source_repo_label?: string;
  reviewed?: string;
  reviewed_sha256?: string;
  extraLines?: string[];
  body?: string;
  eol?: '\n' | '\r\n';
} = {}) {
  const eol = overrides.eol ?? '\n';
  const lines = [
    '---',
    `title: "${overrides.title ?? 'Fixture Case'}"`,
    `slug: ${overrides.slug ?? 'fixture-case'}`,
    `date: ${overrides.date ?? '2026-10-01'}`,
    ...(overrides.modified !== undefined ? [`modified: ${overrides.modified}`] : []),
    `category: ${overrides.category ?? 'Conference talk'}`,
    ...(overrides.evidence_class !== undefined
      ? [`evidence_class: ${overrides.evidence_class}`]
      : ['evidence_class: Internal AI operational outcome']),
    `description: "${overrides.description ?? 'Fixture description.'}"`,
    `lead: "${overrides.lead ?? 'Fixture lead.'}"`,
    ...(overrides.youtube !== undefined ? [`youtube: ${overrides.youtube}`] : []),
    ...(overrides.source_repo !== undefined ? [`source_repo: ${overrides.source_repo}`] : []),
    ...(overrides.source_repo_label !== undefined ? [`source_repo_label: "${overrides.source_repo_label}"`] : []),
    ...(overrides.reviewed !== undefined ? [`reviewed: ${overrides.reviewed}`] : []),
    ...(overrides.reviewed_sha256 !== undefined ? [`reviewed_sha256: ${overrides.reviewed_sha256}`] : []),
    ...(overrides.extraLines ?? []),
    '---',
    '',
    overrides.body ?? '## Problem\n\nFixture problem.\n\n## Verified outcome\n\nFixture outcome.',
  ];
  return lines.join(eol);
}

async function compileSingle(md: string, filename = 'fixture-case.md') {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'proof-hash-'));
  try {
    writeFileSync(path.join(dir, filename), md, 'utf8');
    return (await compileCases(dir))[0];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('data/proofCases.ts and scripts/compileCases.mjs produce identical canonical payloads and SHA-256 digests', async () => {
  // Standard FIPS 180-4 vectors (empty + "abc").
  assert.equal(sha256Utf8Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256Utf8Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

  const entry = await compileSingle(makeFixtureMarkdown({
    youtube: 'GaTzq_fDmqU',
    source_repo: 'https://github.com/OrionArchitekton/proctor',
    source_repo_label: 'Inspect Proctor on GitHub',
  }));
  assert.equal(canonicalCaseHashPayload(entry), canonicalCasePayload(entry));
  const nodeHash = caseContentSha256(entry);
  const pureHash = computeCaseSha256(entry);
  assert.equal(pureHash, nodeHash);
  assert.ok(isValidReviewSha256(nodeHash));
});

test('CRLF and LF line endings in case body normalize to the same SHA-256 digest', async () => {
  const lf = await compileSingle(makeFixtureMarkdown({ body: 'Line one.\nLine two.', eol: '\n' }));
  const crlf = await compileSingle(makeFixtureMarkdown({ body: 'Line one.\r\nLine two.', eol: '\r\n' }));
  assert.equal(caseContentSha256(lf), caseContentSha256(crlf));
});

test('half-stamps and malformed reviewed_sha256 hashes fail compile closed', async () => {
  const base = await compileSingle(makeFixtureMarkdown());
  const validHash = caseContentSha256(base);

  // reviewed without reviewed_sha256 -> reject
  await assert.rejects(
    compileSingle(makeFixtureMarkdown({ reviewed: '2026-10-02' })),
    /fixture-case\.md:.*reviewed_sha256/,
  );

  // reviewed_sha256 without reviewed -> reject
  await assert.rejects(
    compileSingle(makeFixtureMarkdown({ reviewed_sha256: validHash })),
    /fixture-case\.md:.*reviewed/,
  );

  // empty reviewed or reviewed_sha256 -> reject
  await assert.rejects(
    compileSingle(makeFixtureMarkdown({ reviewed: '', reviewed_sha256: validHash })),
    /fixture-case\.md:.*reviewed/,
  );
  await assert.rejects(
    compileSingle(makeFixtureMarkdown({ reviewed: '2026-10-02', reviewed_sha256: '' })),
    /fixture-case\.md:.*reviewed_sha256/,
  );

  // malformed hash (uppercase, short, non-hex) -> reject
  for (const bad of [validHash.toUpperCase(), validHash.slice(0, 63), 'z'.repeat(64), `sha256:${validHash}`]) {
    await assert.rejects(
      compileSingle(makeFixtureMarkdown({ reviewed: '2026-10-02', reviewed_sha256: bad })),
      /fixture-case\.md:.*reviewed_sha256/,
      `expected rejection for malformed hash "${bad}"`,
    );
  }
});

test('missing or unknown evidence_class fails compile closed', async () => {
  assert.ok(PROOF_CASE_EVIDENCE_CLASSES.includes('Internal AI operational outcome'));
  assert.ok(PROOF_CASE_EVIDENCE_CLASSES.includes('Demonstration / benchmark'));
  assert.equal(isValidEvidenceClass('Internal AI operational outcome'), true);
  assert.equal(isValidEvidenceClass('Client ROI Magic'), false);
  for (const cls of PROOF_CASE_EVIDENCE_CLASSES) {
    assert.ok(evidenceClassScopeNote(cls).length > 10);
  }

  await assert.rejects(
    compileSingle(makeFixtureMarkdown({ evidence_class: '' })),
    /fixture-case\.md:.*evidence_class/,
  );
  await assert.rejects(
    compileSingle(makeFixtureMarkdown({ evidence_class: 'Unverified marketing claim' })),
    /fixture-case\.md:.*evidence_class/,
  );
});

test('tamper detection: editing ANY visible or metadata field invalidates a prior review stamp fail-closed', async () => {
  const original = await compileSingle(makeFixtureMarkdown({
    modified: '2026-10-02',
    youtube: 'GaTzq_fDmqU',
    source_repo: 'https://github.com/OrionArchitekton/proctor',
    source_repo_label: 'Inspect Proctor',
  }));
  const validHash = caseContentSha256(original);

  const stamped = await compileSingle(makeFixtureMarkdown({
    modified: '2026-10-02',
    youtube: 'GaTzq_fDmqU',
    source_repo: 'https://github.com/OrionArchitekton/proctor',
    source_repo_label: 'Inspect Proctor',
    reviewed: '2026-10-05',
    reviewed_sha256: validHash,
  }));
  assert.equal(isCaseReviewCurrent(stamped), true);
  assert.deepEqual(
    publishableCases([stamped], { VERCEL_ENV: 'production' }).map((c: { slug: string }) => c.slug),
    ['fixture-case'],
  );
  assert.deepEqual(
    publishableCases([stamped], {}).map((c: { slug: string }) => c.slug),
    ['fixture-case'],
  );

  // Every one of these single-field edits (without touching `reviewed` or bumping `modified`)
  // MUST fail closed in production and unknown environments, while remaining visible in preview.
  const mutations: Array<[string, Parameters<typeof makeFixtureMarkdown>[0]]> = [
    ['body edit', { body: '## Problem\n\nFixture problem EDITED.\n\n## Verified outcome\n\nFixture outcome.' }],
    ['title edit', { title: 'Fixture Case (Tweaked)' }],
    ['lead edit', { lead: 'Fixture lead slightly altered.' }],
    ['description edit', { description: 'Fixture description slightly altered.' }],
    ['category edit', { category: 'Hackathon build' }],
    ['evidence_class edit', { evidence_class: 'Demonstration / benchmark' }],
    ['date edit', { date: '2026-10-02' }],
    ['modified edit (same day as reviewed)', { modified: '2026-10-05' }],
    ['youtube edit', { youtube: 'XA3-3MLTkAM' }],
    ['source_repo edit', { source_repo: 'https://github.com/OrionArchitekton/failclosed' }],
    ['source_repo_label edit', { source_repo_label: 'Different label' }],
  ];

  for (const [label, patch] of mutations) {
    const mutated = await compileSingle(makeFixtureMarkdown({
      modified: '2026-10-02',
      youtube: 'GaTzq_fDmqU',
      source_repo: 'https://github.com/OrionArchitekton/proctor',
      source_repo_label: 'Inspect Proctor',
      reviewed: '2026-10-05',
      reviewed_sha256: validHash,
      ...patch,
    }));
    assert.equal(isCaseReviewCurrent(mutated), false, `${label}: stamp must be invalidated`);
    assert.deepEqual(
      publishableCases([mutated], { VERCEL_ENV: 'production' }),
      [],
      `${label}: production build must hold back tampered case`,
    );
    assert.deepEqual(
      publishableCases([mutated], {}),
      [],
      `${label}: unknown environment must hold back tampered case`,
    );
    assert.deepEqual(
      publishableCases([mutated], { VERCEL_ENV: 'preview' }).map((c: { slug: string }) => c.slug),
      ['fixture-case'],
      `${label}: preview build keeps case visible for Dan re-review`,
    );
  }
});

test('CLI --print-hashes is read-only and production build holds back tampered cases end-to-end', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'proof-cli-hash-'));
  try {
    mkdirSync(path.join(dir, 'scripts'));
    mkdirSync(path.join(dir, 'content', 'cases'), { recursive: true });
    for (const f of ['compileCases.mjs', 'compileGuides.mjs']) {
      copyFileSync(path.join(root, 'scripts', f), path.join(dir, 'scripts', f));
    }

    const cleanMd = makeFixtureMarkdown({ slug: 'valid-case', title: 'Valid Case' });
    writeFileSync(path.join(dir, 'content', 'cases', 'valid-case.md'), cleanMd);
    const computed = caseContentSha256((await compileCases(path.join(dir, 'content', 'cases')))[0]);

    // Write 3 cases: 1 cleanly stamped, 1 tampered after stamp, 1 unstamped.
    writeFileSync(
      path.join(dir, 'content', 'cases', 'valid-case.md'),
      makeFixtureMarkdown({ slug: 'valid-case', title: 'Valid Case', reviewed: '2026-10-05', reviewed_sha256: computed }),
    );
    writeFileSync(
      path.join(dir, 'content', 'cases', 'tampered-case.md'),
      makeFixtureMarkdown({
        slug: 'tampered-case',
        title: 'Valid Case',
        body: '## Problem\n\nTampered after review!',
        reviewed: '2026-10-05',
        reviewed_sha256: computed,
      }),
    );
    writeFileSync(
      path.join(dir, 'content', 'cases', 'draft-case.md'),
      makeFixtureMarkdown({ slug: 'draft-case', title: 'Draft Case' }),
    );

    const cleanEnv = { ...process.env, VERCEL_ENV: '', GITHUB_ACTIONS: '', PROOF_CASES_INCLUDE_DRAFTS: '' };

    // --print-hashes writes nothing and prints slug + 64-hex hash + status
    const printRes = spawnSync(process.execPath, [path.join(dir, 'scripts', 'compileCases.mjs'), '--all', '--print-hashes'], {
      env: cleanEnv,
      encoding: 'utf8',
    });
    assert.equal(printRes.status, 0, printRes.stderr);
    assert.match(printRes.stdout, new RegExp(`valid-case\\s+${computed}\\s+current`));
    assert.match(printRes.stdout, /tampered-case\s+[0-9a-f]{64}\s+stale/);
    assert.match(printRes.stdout, /draft-case\s+[0-9a-f]{64}\s+unstamped/);
    assert.throws(() => readFileSync(path.join(dir, 'constants.cases.generated.ts'), 'utf8'), 'must not write bundle on --print-hashes');

    // Production build publishes ONLY valid-case; tampered-case and draft-case are held back
    const prodRes = spawnSync(process.execPath, [path.join(dir, 'scripts', 'compileCases.mjs')], {
      env: { ...cleanEnv, VERCEL_ENV: 'production' },
      encoding: 'utf8',
    });
    assert.equal(prodRes.status, 0, prodRes.stderr);
    const out = readFileSync(path.join(dir, 'constants.cases.generated.ts'), 'utf8');
    assert.match(out, /"slug": "valid-case"/);
    assert.doesNotMatch(out, /"slug": "tampered-case"/, 'tampered case must NEVER publish in production');
    assert.doesNotMatch(out, /"slug": "draft-case"/, 'unstamped case must NEVER publish in production');
    assert.match(prodRes.stdout, /tampered-case.*reviewed_sha256 mismatch/);
    assert.match(prodRes.stdout, /draft-case/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
