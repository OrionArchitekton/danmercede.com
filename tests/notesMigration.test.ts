import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOTES } from '../constants.notes.generated';
import { NOTES_SEO } from '../constants.meta.generated';
import { NOTES_META } from '../constants.notes.index';
import { noteMeta, renderRouteJsonLd, renderSeoBlock, routeMetaFor } from '../seoMeta';
import { renderNotesAtom, renderNotesRss } from '../scripts/renderFeed';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LONG_DASH_RE = /[\u2013\u2014\u2015]/;

test('all 145 working notes compiled cleanly with valid slugs, dates, claims, and zero long dashes', () => {
  assert.equal(NOTES.length, 145);
  assert.equal(NOTES_META.length, 145);
  assert.equal(NOTES_SEO.length, 145);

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

test('notes markdown directory contains 145 source notes with zero long dashes', () => {
  const dir = path.join(root, 'content', 'notes');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  assert.equal(files.length, 145);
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
