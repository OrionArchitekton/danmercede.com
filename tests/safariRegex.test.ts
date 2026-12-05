import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitLeadParagraphs } from '../components/NotesViews';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

// PR 286 cycle 3 (HIGH): Safari before 16.4 cannot parse regex lookbehind, and a
// module that builds one at load time stops every script after it. The analytics
// modules load before React mounts, so they and the page code they ship with use
// none. tests/builtNoLookbehind.test.ts checks the built bundle as a whole.
test('analytics and notes page code use no regex lookbehind', () => {
  const files = [...readdirSync(path.join(root, 'analytics')).filter((f) => f.endsWith('.ts')).map((f) => `analytics/${f}`),
    'components/Analytics.tsx', 'components/NotesViews.tsx'];
  for (const rel of files) {
    assert.doesNotMatch(read(rel), /\(\?<[=!]/, rel);
  }
});

test('splitLeadParagraphs still splits a long paragraph at sentence ends, keeping the punctuation', () => {
  const sentence = (n: number, end: string) => `${Array.from({ length: 30 }, (_, i) => `w${n}${i}`).join(' ')}${end}`;
  const para = [sentence(1, '.'), sentence(2, '!'), sentence(3, '?'), sentence(4, '.')].join(' ');
  const out = splitLeadParagraphs(para, 85);
  assert.equal(out.length, 2);
  // Sentences of 30 words against a cap of 85: the first two, then the last two.
  assert.ok(out[0].endsWith('!') && out[1].endsWith('.'), JSON.stringify(out.map((p) => p.slice(-3))));
  assert.equal(out.join(' '), para);
  assert.deepEqual(splitLeadParagraphs('Short one. Two.'), ['Short one. Two.']);
});
