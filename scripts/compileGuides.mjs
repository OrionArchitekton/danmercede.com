// Compile content/guides/*.md (frontmatter + markdown body) into a committed
// constants.guides.generated.ts bundle exporting GUIDES: Guide[].
//
// Why a generator (vs hand-writing the array in constants.ts like WORKS): a guide
// body is multi-thousand-word markdown full of backticks and ${...} sequences,
// which cannot live as a clean TS literal. JSON.stringify embeds it safely as a
// double-quoted string (no template-literal interpolation, no escaping hazards),
// exactly as constants.generated.ts stores THOUGHTS bodies.
//
// This is STATIC, in-repo content — NOT the substrate-sourced /thoughts rail. No
// substrate, no substrate-verify gate. To regenerate after editing a guide:
//     node scripts/compileGuides.mjs
// A test (tests/guidesBundle.test.ts) asserts the committed bundle matches a fresh
// compile, so an edit to the .md that forgets to regenerate fails CI.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'guides');
const OUT_FILE = path.join(ROOT, 'constants.guides.generated.ts');

const FRONTMATTER_KEYS = ['title', 'slug', 'date', 'category', 'description', 'lead'];
// `reviewed` is strict too: a second (or empty) line would otherwise silently replace
// or erase a real review date.
const STRICT_OPTIONAL_KEYS = ['youtube', 'modified', 'image', 'image_alt', 'automated', 'reviewed'];
const GUIDE_IMAGE_PATH = /^\/assets\/guides\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:webp|png|jpe?g)$/;

export function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Optional guide video (specs/guide-video-embed-spec.md): `youtube: <id>`, the
// 11-character YouTube video id. Kept in step with YOUTUBE_ID_PATTERN in
// components/GuideVideo.tsx; tests/guideVideo.test.ts feeds both the same ids.
export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

// Parse the leading --- frontmatter --- block. Values may be double-quoted (the
// quotes are stripped); the title legitimately contains a colon, so we split on
// the FIRST colon only. Exported so scripts/compileCases.mjs (the /proof/cases
// surface) applies the same strict frontmatter contract instead of a copy.
export function parse(raw, file, options = {}) {
  const extraOptionalKeys = options.extraOptionalKeys ?? [];
  const rejectEmptyOptionalKeys = new Set(options.rejectEmptyOptionalKeys ?? []);
  const strictOptionalKeys = [...STRICT_OPTIONAL_KEYS, ...extraOptionalKeys];
  const clean = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw; // strip a UTF-8 BOM (some Windows editors add one)
  const m = clean.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing or malformed frontmatter`);
  const [, fm, body] = m;
  const meta = {};
  const optionalCounts = new Map();
  let rawAutomated;
  for (const line of fm.split(/\r?\n/)) {
    // `youtube :`, an indented `youtube:` or `YouTube:` would otherwise be skipped
    // or stored under another key, shipping the guide with no player. Fail loud.
    for (const key of strictOptionalKeys) {
      if (new RegExp(`^\\s*${key}\\s*:`, 'i').test(line) && !line.startsWith(`${key}:`)) {
        throw new Error(`${file}: frontmatter line ${JSON.stringify(line)} must be written exactly as "${key}: <value>"`);
      }
    }
    const mm = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!mm) continue;
    let [, key, value] = mm;
    // The automated marker is validated as written, before quote stripping, so a
    // quoted "true" cannot pass as the literal.
    if (key === 'automated') rawAutomated = value.trim();
    value = value.trim();
    // Strip matching surrounding quotes (double or single).
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    if (strictOptionalKeys.includes(key)) {
      optionalCounts.set(key, (optionalCounts.get(key) ?? 0) + 1);
      if (rejectEmptyOptionalKeys.has(key) && !value) {
        throw new Error(`${file}: frontmatter "${key}" cannot be empty`);
      }
    }
    meta[key] = value;
  }
  // A later line overwrites an earlier one, so a repeated `youtube:` would hide a
  // malformed first value behind a valid second one. Refuse any repeat.
  for (const [key, count] of optionalCounts) {
    if (count > 1) throw new Error(`${file}: frontmatter "${key}" appears ${count} times; keep exactly one line`);
  }
  for (const k of FRONTMATTER_KEYS) {
    if (!meta[k]) throw new Error(`${file}: frontmatter missing required key "${k}"`);
  }
  // Present-but-invalid fails the compile (fail loud): a silently dropped video is
  // worse than a red build. An absent key is fine and changes nothing.
  if ('youtube' in meta && !YOUTUBE_ID.test(meta.youtube)) {
    throw new Error(
      `${file}: frontmatter "youtube" must be the 11-character YouTube video id ` +
        `(the v= value of the watch URL: letters, digits, - and _), got ${JSON.stringify(meta.youtube)}`,
    );
  }
  // `automated: true` marks a guide from the automated guides pipeline that no human
  // reread. The only accepted value is the literal true; anything else fails loud.
  if ('automated' in meta && rawAutomated !== 'true') {
    throw new Error(`${file}: frontmatter "automated" must be exactly "automated: true", got ${JSON.stringify(rawAutomated)}`);
  }
  // The two stamps are mutually exclusive: a guide is either human-reread (`reviewed`)
  // or automated, never both. Any `reviewed` key, even empty, beside `automated` fails
  // loud so the page can never hide a real reread date behind the automated label.
  if ('automated' in meta && 'reviewed' in meta) {
    throw new Error(`${file}: frontmatter has both "automated" and "reviewed"; a guide carries exactly one stamp`);
  }
  // A review means a reread, not a content change. Only an explicit, real
  // modified date may advance sitemap lastmod and Article.dateModified.
  if ('modified' in meta && (!isCalendarDate(meta.modified) || !isCalendarDate(meta.date) || meta.modified < meta.date)) {
    throw new Error(`${file}: frontmatter "modified" must be a real YYYY-MM-DD on or after the publish date`);
  }
  if ('image' in meta || 'image_alt' in meta) {
    if (!GUIDE_IMAGE_PATH.test(meta.image ?? '') || !meta.image_alt?.trim()) {
      throw new Error(`${file}: frontmatter "image" must be a local raster path under /assets/guides/ with a non-empty "image_alt"; both fields are required together`);
    }
  }
  const extras = {};
  for (const key of extraOptionalKeys) {
    if (key in meta) extras[key] = meta[key];
  }
  return {
    title: meta.title,
    slug: meta.slug,
    date: meta.date,
    ...(meta.modified ? { modified: meta.modified } : {}),
    // Optional review stamp (last full reread). Emitted only when present, so the
    // bundle carries no empty key; tests/guidesPrecision.test.ts requires it on every
    // published guide and checks it is a real day on or after `date`.
    ...(meta.reviewed ? { reviewed: meta.reviewed } : {}),
    // Optional automated marker (no human reread). Emitted only when present, as a
    // boolean; tests/guidesPrecision.test.ts requires exactly one of reviewed or
    // automated on every published guide.
    ...(meta.automated === 'true' ? { automated: true } : {}),
    // Optional guide video id. Emitted only when present, so a guide without a
    // video keeps a byte-identical bundle entry.
    ...(meta.youtube ? { youtube: meta.youtube } : {}),
    ...(meta.image ? { image: meta.image, imageAlt: meta.image_alt } : {}),
    category: meta.category,
    description: meta.description,
    lead: meta.lead,
    body: body.trim(),
    ...extras,
  };
}

export async function compileGuides(dir = CONTENT_DIR) {
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md')).sort();
  const guides = [];
  for (const f of files) {
    const raw = await fs.readFile(path.join(dir, f), 'utf8');
    guides.push(parse(raw, f));
  }
  // Newest first, stable by slug for ties (deterministic output).
  guides.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return guides;
}

export function renderBundle(guides) {
  const header =
    '// GENERATED FILE (do not edit by hand).\n' +
    '// Source: content/guides/*.md (frontmatter + markdown body).\n' +
    '// Regenerated by scripts/compileGuides.mjs:  node scripts/compileGuides.mjs\n' +
    '// Static, in-repo content (NOT substrate-sourced). See AGENTS.md.\n\n' +
    "import type { Guide } from './types';\n\n" +
    'export const GUIDES: Guide[] = ';
  // JSON.stringify => double-quoted, fully-escaped strings: backticks stay literal
  // and ${...} cannot interpolate in a double-quoted TS string. Valid TS as-is.
  return `${header}${JSON.stringify(guides, null, 2)};\n`;
}

async function main() {
  const guides = await compileGuides();
  await fs.writeFile(OUT_FILE, renderBundle(guides), 'utf8');
  console.log(`compileGuides: wrote ${guides.length} guide(s) -> ${path.relative(ROOT, OUT_FILE)}`);
  for (const g of guides) console.log(`  - ${g.slug} (${g.body.length} body chars)`);
}

// Run as CLI; stay importable for the drift test.
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
