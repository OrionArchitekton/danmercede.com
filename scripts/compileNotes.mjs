// Compile content/notes/*.md (YAML frontmatter + optional markdown body)
// into a committed constants.notes.generated.ts bundle exporting NOTES: Note[].
// Run: node scripts/compileNotes.mjs [--check]
// --check: exit 1 if the committed bundle differs from a fresh compile; never writes.
import { promises as fs, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTES_DIR = path.join(ROOT, 'content', 'notes');
const OUT_FILE = path.join(ROOT, 'constants.notes.generated.ts');
const LONG_DASH_RE = /[\u2013\u2014\u2015]/;

function splitFrontmatter(raw, filename) {
  const clean = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const m = clean.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${filename}: missing or malformed frontmatter`);
  return { fm: m[1], body: m[2].trim() };
}

function asString(value) {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

export async function compileNotes(dir = NOTES_DIR) {
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md')).sort();
  const seen = new Set();
  const notes = [];

  for (const file of files) {
    const raw = await fs.readFile(path.join(dir, file), 'utf8');
    if (LONG_DASH_RE.test(raw)) {
      throw new Error(`${file}: contains banned Unicode long dash (U+2013/2014/2015)`);
    }
    const { fm, body } = splitFrontmatter(raw, file);
    const meta = (yaml.load(fm) ?? {});
    const slug = asString(meta.slug || file.replace(/\.md$/, ''));
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`${file}: invalid slug ${JSON.stringify(slug)}`);
    }
    if (seen.has(slug)) {
      throw new Error(`${file}: duplicate note slug "${slug}"`);
    }
    seen.add(slug);

    const title = asString(meta.title);
    const date = asString(meta.date);
    if (!title || !date) {
      throw new Error(`${file}: note requires title and date`);
    }

    const firstParagraph = body
      .split(/\r?\n\r?\n/)
      .map((p) => p.replace(/^#+\s*/, '').trim())
      .find((p) => p.length > 0 && !p.startsWith('```') && !p.startsWith('![')) || '';
    const claim =
      asString(meta.claim) ||
      asString(meta.content) ||
      asString(meta.implication) ||
      asString(meta.whatBroke) ||
      asString(meta.whatChanged) ||
      asString(meta.externalContext?.whyItMatters) ||
      firstParagraph ||
      title;
    const type = asString(meta.type) || 'working-note';
    const context = asString(meta.context) || 'systems';
    const tags = Array.isArray(meta.tags) ? meta.tags.map((t) => asString(t)).filter(Boolean) : [];

    const note = {
      title,
      slug,
      date,
      type,
      context,
      tags,
      claim,
      ...(meta.implication ? { implication: asString(meta.implication) } : {}),
      ...(meta.status ? { status: asString(meta.status) } : {}),
      ...(meta.whatBroke ? { whatBroke: asString(meta.whatBroke) } : {}),
      ...(meta.whatChanged ? { whatChanged: asString(meta.whatChanged) } : {}),
      ...(meta.hypothesis ? { hypothesis: asString(meta.hypothesis) } : {}),
      ...(meta.constraint ? { constraint: asString(meta.constraint) } : {}),
      ...(meta.result ? { result: asString(meta.result) } : {}),
      ...(meta.resultDetails ? { resultDetails: asString(meta.resultDetails) } : {}),
      ...(meta.nextStep ? { nextStep: asString(meta.nextStep) } : {}),
      ...(meta.openQuestion ? { openQuestion: asString(meta.openQuestion) } : {}),
      ...(meta.archiveNotice ? { archiveNotice: asString(meta.archiveNotice) } : {}),
      ...(meta.externalContext && typeof meta.externalContext === 'object'
        ? {
            externalContext: {
              ...(meta.externalContext.whyItMatters ? { whyItMatters: asString(meta.externalContext.whyItMatters) } : {}),
              ...(meta.externalContext.plainTermsNote ? { plainTermsNote: asString(meta.externalContext.plainTermsNote) } : {}),
              ...(meta.externalContext.guideUrl ? { guideUrl: asString(meta.externalContext.guideUrl) } : {}),
              ...(meta.externalContext.guideLabel ? { guideLabel: asString(meta.externalContext.guideLabel) } : {}),
            },
          }
        : {}),
      ...(meta.image && typeof meta.image === 'object' && meta.image.src
        ? {
            image: {
              src: asString(meta.image.src),
              alt: asString(meta.image.alt || title),
              ...(meta.image.caption ? { caption: asString(meta.image.caption) } : {}),
            },
          }
        : {}),
      body: body || asString(meta.content),
    };
    notes.push(note);
  }

  notes.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return notes;
}

export function renderNotesBundle(notes) {
  const header =
    '// GENERATED FILE (do not edit by hand).\n' +
    '// Source: content/notes/*.md (absorbed working notes).\n' +
    '// Regenerated by scripts/compileNotes.mjs: node scripts/compileNotes.mjs\n\n' +
    "import type { Note } from './types';\n\n" +
    'export const NOTES: Note[] = ';
  return `${header}${JSON.stringify(notes, null, 2)};\n`;
}

async function main() {
  const notes = await compileNotes();
  const out = renderNotesBundle(notes);
  if (process.argv.includes('--check')) {
    const committed = await fs.readFile(OUT_FILE, 'utf8').catch(() => '');
    if (committed !== out) {
      console.error(
        'compileNotes: constants.notes.generated.ts does not match content/notes; run `npm run compile:notes` and commit.',
      );
      process.exit(1);
    }
    console.log(`compileNotes: committed bundle matches ${notes.length} note(s).`);
    return;
  }
  await fs.writeFile(OUT_FILE, out, 'utf8');
  console.log(`compileNotes: wrote ${notes.length} note(s) -> ${path.relative(ROOT, OUT_FILE)}`);
}

// Run main() only when this file is the process entry. Compare real paths: Node loads
// the entry module from its resolved path, so a symlinked invocation path (or one that
// URL-encodes differently, such as a checkout path with a space) must still match.
// A mismatch here would skip main() and exit 0, silently passing --check in CI.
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
