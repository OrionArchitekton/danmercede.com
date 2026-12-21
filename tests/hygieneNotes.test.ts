import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { NOTES } from '../constants.notes.generated';
import { NOINDEX_ROBOTS, ROUTE_META, renderSeoBlock, routeMetaFor } from '../seoMeta';
import { CorpusProvider } from '../corpusContext';
import { NoteDetailView, dedupeWhyItMatters } from '../components/NotesViews';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const norm = (s: string) => s.trim().replace(/\s+/g, ' ');

test('/notes index emits noindex, follow via route meta while preserving canonical', () => {
  const meta = routeMetaFor('/notes');
  assert.ok(meta);
  assert.equal(ROUTE_META['/notes'].robots, NOINDEX_ROBOTS);
  assert.equal(meta.robots, NOINDEX_ROBOTS);
  const block = renderSeoBlock('/notes', meta);
  assert.match(block, /<meta name="robots" content="noindex, follow" \/>/);
  assert.match(block, /<link rel="canonical" href="https:\/\/www\.danmercede\.com\/notes" \/>/);
});

test('Control Plan typo is fixed to Control Plane across notes sources and compiled bundle', () => {
  const dir = path.join(root, 'content', 'notes');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.doesNotMatch(raw, /\bControl Plan\b/i, `Control Plan typo still present in content/notes/${file}`);
  }
  const target = NOTES.find((n) => n.slug === '2026-03-03-governed-memory-as-infrastructure-in-a');
  assert.ok(target, '2026-03-03 note slug must stay intact');
  assert.equal(target.title, 'Governed Memory as Infrastructure in the Control Plane');
  assert.doesNotMatch(JSON.stringify(target), /\bControl Plan\b/i);
  assert.match(target.body, /Control Plane/);
});

test('NoteDetailView deduplicates repeated Operational implication and Why it matters boilerplate', () => {
  const auditedSlugs = [
    '2026-03-03-governed-memory-as-infrastructure-in-a',
    '2026-02-14-runtime-governance-proving-authority',
    '2026-02-14-runtime-governance-short-essay-enforce',
  ];

  for (const slug of auditedSlugs) {
    const note = NOTES.find((n) => n.slug === slug);
    assert.ok(note, `missing note ${slug}`);
    assert.equal(dedupeWhyItMatters(note), null, `${slug} whyItMatters is pure duplicate and should be omitted`);

    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: [`/notes/${slug}`] },
        React.createElement(CorpusProvider, {
          initial: { notes: NOTES },
          children: React.createElement(NoteDetailView, { slug, note }),
        }),
      ),
    );
    assert.ok(html.includes('Operational implication'), `${slug}: keeps Operational implication`);
    assert.ok(!html.includes('Why it matters'), `${slug}: omits duplicate Why it matters section`);
    const implicationOccurrences = html.split(note.implication!).length - 1;
    assert.equal(implicationOccurrences, 1, `${slug}: implication sentence must appear only once`);
  }

  for (const note of NOTES) {
    const deduped = dedupeWhyItMatters(note);
    if (!deduped) continue;
    if (note.implication) {
      assert.ok(
        !norm(deduped).includes(norm(note.implication)),
        `${note.slug}: deduped whyItMatters still repeats implication`,
      );
    }
    if (note.claim) {
      assert.ok(
        !norm(deduped).includes(norm(note.claim)),
        `${note.slug}: deduped whyItMatters still repeats claim`,
      );
    }
  }

  // Positive control: unique Why it matters text is preserved.
  const distinct = NOTES.find((n) => n.externalContext?.whyItMatters && dedupeWhyItMatters(n));
  assert.ok(distinct, 'expected at least one note with distinct whyItMatters');
  const distinctHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: [`/notes/${distinct.slug}`] },
      React.createElement(CorpusProvider, {
        initial: { notes: NOTES },
        children: React.createElement(NoteDetailView, { slug: distinct.slug, note: distinct }),
      }),
    ),
  );
  assert.ok(distinctHtml.includes('Why it matters'), 'distinct Why it matters section must still render');
});
