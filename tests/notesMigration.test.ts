import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOTES } from '../constants.notes.generated';
import { NOTES_SEO } from '../constants.meta.generated';
import { NOTES_META } from '../constants.notes.index';
import { noteMeta, renderRouteJsonLd, renderSeoBlock, routeMetaFor } from '../seoMeta';
import { renderNotesAtom, renderNotesRss } from '../scripts/renderFeed';
import migratedNoteSlugs from './fixtures/migratedNoteSlugs.json';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LONG_DASH_RE = /[\u2013\u2014\u2015]/;

// Notes migrated on 2026-12-01 (#271). New notes add to this set; each migrated slug
// must stay present, so a deletion fails even after the count grows.
const MIGRATED_NOTE_FLOOR = 145;

test('every migrated note slug is still present in the source folder and all three bundles', () => {
  assert.equal(migratedNoteSlugs.length, MIGRATED_NOTE_FLOOR);
  assert.equal(new Set(migratedNoteSlugs).size, MIGRATED_NOTE_FLOOR);
  const dir = path.join(root, 'content', 'notes');
  const sources = new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')));
  const compiled = new Set(NOTES.map((n) => n.slug));
  const meta = new Set(NOTES_META.map((n) => n.slug));
  const seo = new Set(NOTES_SEO.map((n) => n.slug));
  for (const slug of migratedNoteSlugs) {
    assert.ok(sources.has(slug), `migrated note source deleted: content/notes/${slug}.md`);
    assert.ok(compiled.has(slug), `migrated note missing from NOTES: ${slug}`);
    assert.ok(meta.has(slug), `migrated note missing from NOTES_META: ${slug}`);
    assert.ok(seo.has(slug), `migrated note missing from NOTES_SEO: ${slug}`);
  }
});

test('all working notes compiled cleanly with valid slugs, dates, claims, and zero long dashes', () => {
  assert.ok(NOTES.length >= MIGRATED_NOTE_FLOOR, `notes dropped below ${MIGRATED_NOTE_FLOOR}: ${NOTES.length}`);
  assert.equal(NOTES_META.length, NOTES.length);
  assert.equal(NOTES_SEO.length, NOTES.length);

  const seen = new Set<string>();
  for (const note of NOTES) {
    assert.match(note.slug, /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/, `invalid slug: ${note.slug}`);
    assert.ok(!seen.has(note.slug), `duplicate slug: ${note.slug}`);
    seen.add(note.slug);
    assert.ok(note.title.trim().length > 0, `empty title on ${note.slug}`);
    assert.ok(note.claim.trim().length > 0, `empty claim on ${note.slug}`);
    assert.match(note.date, /^\d{4}-\d{2}-\d{2}/, `invalid date on ${note.slug}`);
    assert.ok(!LONG_DASH_RE.test(note.title), `long dash in note title ${note.slug}`);
    assert.ok(!LONG_DASH_RE.test(note.claim), `long dash in note claim ${note.slug}`);
    assert.ok(!LONG_DASH_RE.test(note.implication), `long dash in note implication ${note.slug}`);
    assert.ok(!LONG_DASH_RE.test(note.body), `long dash in note body ${note.slug}`);
    assert.ok(!/fbevents|fbq\(|Meta Pixel/i.test(note.body), `tracking artifact in ${note.slug}`);
  }
});

test('notes markdown directory matches the compiled bundle with zero long dashes', () => {
  const dir = path.join(root, 'content', 'notes');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  assert.ok(files.length >= MIGRATED_NOTE_FLOOR);
  assert.equal(files.length, NOTES.length);
  for (const file of files) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.ok(!LONG_DASH_RE.test(raw), `long dash in content/notes/${file}`);
  }
  const greenGatesRaw = fs.readFileSync(path.join(dir, '2026-07-17-green-gates-that-never-fired.md'), 'utf8');
  assert.doesNotMatch(greenGatesRaw, /client site/i, 'B4 generalization: zero client-site phrase in 2026-07-17-green-gates-that-never-fired.md');
  assert.match(greenGatesRaw, /web application's build log/);
  const greenGatesCompiled = NOTES.find((n) => n.slug === '2026-07-17-green-gates-that-never-fired');
  assert.ok(greenGatesCompiled);
  assert.doesNotMatch(JSON.stringify(greenGatesCompiled), /client site/i);
});

test('notes routes emit canonical CollectionPage / BlogPosting metadata without legacy online links', () => {
  const indexMeta = routeMetaFor('/notes');
  assert.ok(indexMeta && indexMeta.title.includes('Notes: Working Log & Signals'));
  assert.match(renderSeoBlock('/notes', indexMeta), /href="https:\/\/www\.danmercede\.com\/notes"/);
  const indexJsonLd = renderRouteJsonLd('/notes', indexMeta);
  assert.match(indexJsonLd, /"@type":\s*"CollectionPage"/);
  assert.ok(!indexJsonLd.includes('https://www.danmercede.com/works#schema-collectionpage'));

  const sample = NOTES[0];
  const detailPath = `/notes/${sample.slug}`;
  const detail = noteMeta(sample.slug);
  assert.match(renderSeoBlock(detailPath, detail), new RegExp(`href="https://www\\.danmercede\\.com/notes/${sample.slug}"`));
  assert.equal(detail.ogType, 'article');
  const detailJsonLd = renderRouteJsonLd(detailPath, detail);
  assert.match(detailJsonLd, /"@type":\s*"BlogPosting"/);
  assert.ok(!detailJsonLd.includes('danmercede.online'));
});

test('notes RSS and Atom feeds use canonical /notes URLs and zero danmercede.online references', () => {
  const rss = renderNotesRss();
  const atom = renderNotesAtom();
  assert.match(rss, /<atom:link href="https:\/\/www\.danmercede\.com\/notes\/feed\.xml"/);
  assert.match(rss, /<link>https:\/\/www\.danmercede\.com\/notes\/20/);
  assert.ok(!rss.includes('danmercede.online'));
  assert.ok(!LONG_DASH_RE.test(rss));

  assert.match(atom, /<link href="https:\/\/www\.danmercede\.com\/notes\/atom\.xml"/);
  assert.match(atom, /https:\/\/www\.danmercede\.com\/notes\/20/);
  assert.ok(!atom.includes('danmercede.online'));
  assert.ok(!LONG_DASH_RE.test(atom));
});

test('vercel.json hardens CSP, headers, and GLB caching', () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const glbRule = config.headers.find((r: { source: string }) => r.source.includes('\\.glb'));
  assert.ok(glbRule, 'missing .glb caching header rule');
  const notesRule = config.headers.find(
    (r: { source: string }) => r.source.includes('notes') && r.source.includes('([^/]+)'),
  );
  assert.ok(notesRule, 'missing /notes/([^/]+) security headers rule');
  const csp = notesRule.headers.find((h: { key: string }) => h.key === 'Content-Security-Policy')?.value ?? '';
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
});

// Bundle-to-source fidelity: `compile:notes -- --check` must fail closed when the
// committed bundle differs from content/notes, and must never write in check mode.
// Runs the real script from a temp copy (ROOT is derived from the script location).
function makeNotesSandbox(): { dir: string; bundle: string; note: string; run: (args: string[]) => ReturnType<typeof spawnSync> } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'compile-notes-check-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.mkdirSync(path.join(dir, 'content', 'notes'), { recursive: true });
  fs.copyFileSync(path.join(root, 'scripts', 'compileNotes.mjs'), path.join(dir, 'scripts', 'compileNotes.mjs'));
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  const noteName = '2026-11-21-the-default-picked-the-gpu.md';
  const note = path.join(dir, 'content', 'notes', noteName);
  fs.copyFileSync(path.join(root, 'content', 'notes', noteName), note);
  const script = path.join(dir, 'scripts', 'compileNotes.mjs');
  const run = (args: string[]) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });
  return { dir, bundle: path.join(dir, 'constants.notes.generated.ts'), note, run };
}

test('compile:notes --check exits zero when the committed bundle matches the sources', () => {
  const sb = makeNotesSandbox();
  try {
    assert.equal(sb.run([]).status, 0, 'initial compile failed');
    const before = fs.readFileSync(sb.bundle, 'utf8');
    const res = sb.run(['--check']);
    assert.equal(res.status, 0, `--check failed on a fresh bundle: ${res.stderr}`);
    assert.equal(fs.readFileSync(sb.bundle, 'utf8'), before);
  } finally {
    fs.rmSync(sb.dir, { recursive: true, force: true });
  }
});

test('compile:notes --check exits non-zero and leaves the bundle untouched when it differs from the sources', () => {
  const sb = makeNotesSandbox();
  try {
    assert.equal(sb.run([]).status, 0, 'initial compile failed');
    // (a) hand-edited bundle
    const fresh = fs.readFileSync(sb.bundle, 'utf8');
    const tampered = fresh.replace(/"title": "([^"]*)"/, '"title": "$1 (edited)"');
    assert.notEqual(tampered, fresh);
    fs.writeFileSync(sb.bundle, tampered, 'utf8');
    const resA = sb.run(['--check']);
    assert.notEqual(resA.status, 0, 'hand-edited bundle passed --check');
    assert.equal(fs.readFileSync(sb.bundle, 'utf8'), tampered, '--check must not write the bundle');
    // (b) source edited without recompiling
    fs.writeFileSync(sb.bundle, fresh, 'utf8');
    const raw = fs.readFileSync(sb.note, 'utf8');
    fs.writeFileSync(sb.note, raw.replace(/^title: (.*)$/m, 'title: $1 edited'), 'utf8');
    assert.notEqual(fs.readFileSync(sb.note, 'utf8'), raw);
    const resB = sb.run(['--check']);
    assert.notEqual(resB.status, 0, 'unrecompiled note edit passed --check');
    // (c) missing bundle
    fs.rmSync(sb.bundle);
    assert.notEqual(sb.run(['--check']).status, 0, 'missing bundle passed --check');
    assert.ok(!fs.existsSync(sb.bundle), '--check must not create the bundle');
  } finally {
    fs.rmSync(sb.dir, { recursive: true, force: true });
  }
});

// Entry-point guard regressions. The guard must run main() whether the compiler is
// invoked through a checkout path containing a space or through a symlink, so a
// stale bundle fails --check instead of silently exiting 0. Each case asserts the
// drift diagnostic, not just the exit code: a startup failure (missing dependency,
// broken tsx invocation) also exits 1 and must not keep these tests green.
const NOTES_DRIFT_RE = /compileNotes: constants\.notes\.generated\.ts does not match content\/notes/;
const META_DRIFT_RE = /compileMetaIndex: committed meta index files are out of sync/;

function makeSpacedNotesCheckout(base: string): { spaced: string; script: string; bundle: string } {
  const spaced = path.join(base, 'checkout with space');
  fs.mkdirSync(path.join(spaced, 'scripts'), { recursive: true });
  fs.cpSync(path.join(base, 'content'), path.join(spaced, 'content'), { recursive: true });
  fs.copyFileSync(path.join(root, 'scripts', 'compileNotes.mjs'), path.join(spaced, 'scripts', 'compileNotes.mjs'));
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(spaced, 'node_modules'), 'dir');
  return {
    spaced,
    script: path.join(spaced, 'scripts', 'compileNotes.mjs'),
    bundle: path.join(spaced, 'constants.notes.generated.ts'),
  };
}

function makeMetaCheckout(base: string): { checkout: string; script: string; index: string } {
  const checkout = path.join(base, 'checkout with space');
  fs.mkdirSync(path.join(checkout, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(root, 'scripts', 'compileMetaIndex.ts'), path.join(checkout, 'scripts', 'compileMetaIndex.ts'));
  for (const f of [
    'constants.generated.ts',
    'constants.guides.generated.ts',
    'constants.notes.generated.ts',
    'constants.meta.generated.ts',
    'constants.notes.index.ts',
    'types.ts',
  ]) {
    fs.copyFileSync(path.join(root, f), path.join(checkout, f));
  }
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(checkout, 'node_modules'), 'dir');
  return {
    checkout,
    script: path.join(checkout, 'scripts', 'compileMetaIndex.ts'),
    index: path.join(checkout, 'constants.notes.index.ts'),
  };
}

const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const runNode = (args: string[], cwd: string) => spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });

test('compile:notes --check passes fresh and fails stale with its diagnostic when the checkout path contains a space', () => {
  const sb = makeNotesSandbox();
  try {
    const { spaced, script, bundle } = makeSpacedNotesCheckout(sb.dir);
    assert.equal(runNode([script], spaced).status, 0, 'compile under a spaced path failed');
    const fresh = runNode([script, '--check'], spaced);
    assert.equal(fresh.status, 0, `fresh bundle failed --check under a spaced path: ${fresh.stdout}${fresh.stderr}`);
    assert.match(fresh.stdout, /compileNotes: committed bundle matches 1 note\(s\)\./);
    fs.writeFileSync(bundle, '// stale\n', 'utf8');
    const stale = runNode([script, '--check'], spaced);
    assert.equal(stale.status, 1, `stale bundle passed --check under a spaced path: ${stale.stdout}${stale.stderr}`);
    assert.match(stale.stderr, NOTES_DRIFT_RE);
  } finally {
    fs.rmSync(sb.dir, { recursive: true, force: true });
  }
});

test('compile:meta --check passes fresh and fails stale with its diagnostic when the checkout path contains a space', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'compile-meta-check-'));
  try {
    const { checkout, script, index } = makeMetaCheckout(base);
    const fresh = runNode([tsxCli, script, '--check'], checkout);
    assert.equal(fresh.status, 0, `fresh index failed --check under a spaced path: ${fresh.stdout}${fresh.stderr}`);
    assert.match(fresh.stdout, /compileMetaIndex: committed meta indices match fresh compile\./);
    fs.writeFileSync(index, '// stale\n', 'utf8');
    const stale = runNode([tsxCli, script, '--check'], checkout);
    assert.equal(stale.status, 1, `stale index passed --check under a spaced path: ${stale.stdout}${stale.stderr}`);
    assert.match(stale.stderr, META_DRIFT_RE);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('compile:notes --check still fails a stale bundle when invoked through a symlinked entry path', () => {
  const sb = makeNotesSandbox();
  try {
    assert.equal(sb.run([]).status, 0, 'initial compile failed');
    const linkDir = path.join(sb.dir, 'linked');
    fs.mkdirSync(linkDir);
    const link = path.join(linkDir, 'compileNotes.mjs');
    fs.symlinkSync(path.join(sb.dir, 'scripts', 'compileNotes.mjs'), link);
    const fresh = runNode([link, '--check'], sb.dir);
    assert.equal(fresh.status, 0, `fresh bundle failed --check through a symlink: ${fresh.stdout}${fresh.stderr}`);
    assert.match(fresh.stdout, /compileNotes: committed bundle matches/);
    fs.writeFileSync(sb.bundle, '// stale\n', 'utf8');
    const stale = runNode([link, '--check'], sb.dir);
    assert.equal(stale.status, 1, `stale bundle passed --check through a symlink: ${stale.stdout}${stale.stderr}`);
    assert.match(stale.stderr, NOTES_DRIFT_RE);
  } finally {
    fs.rmSync(sb.dir, { recursive: true, force: true });
  }
});

test('compile:meta --check still fails a stale index when invoked through a symlinked entry path', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'compile-meta-link-'));
  try {
    const { checkout, script, index } = makeMetaCheckout(base);
    const linkDir = path.join(base, 'linked');
    fs.mkdirSync(linkDir);
    const link = path.join(linkDir, 'compileMetaIndex.ts');
    fs.symlinkSync(script, link);
    const fresh = runNode([tsxCli, link, '--check'], checkout);
    assert.equal(fresh.status, 0, `fresh index failed --check through a symlink: ${fresh.stdout}${fresh.stderr}`);
    assert.match(fresh.stdout, /compileMetaIndex: committed meta indices match fresh compile\./);
    fs.writeFileSync(index, '// stale\n', 'utf8');
    const stale = runNode([tsxCli, link, '--check'], checkout);
    assert.equal(stale.status, 1, `stale index passed --check through a symlink: ${stale.stdout}${stale.stderr}`);
    assert.match(stale.stderr, META_DRIFT_RE);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

// failclosed prints a report of one run and saves nothing, so the note does not call it a receipt.
test('the note "failclosed is public" calls what the gate prints a report', () => {
  const note = NOTES.find((n) => n.slug === '2026-06-09-failclosed-is-public')!;
  const sentence = 'The deterministic gate, the parser, the run report: all public.';
  assert.ok(note.whatChanged!.endsWith(sentence));
  assert.ok(note.externalContext!.whyItMatters!.startsWith(sentence));
  assert.match(note.externalContext!.plainTermsNote!, /; report means the printed result of one run: its status, verdicts and findings\.$/);
});
