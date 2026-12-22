import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { WORKS } from '../constants';
import { showcase } from '../data/schemafit';

// `pip install schemafit` still gives 0.5.1. While that is so, the guide and the project
// page warn about it before a reader can copy the command, and again beside it. The
// pull request that announces the next release changes this file together with the text.
const guide = fs.readFileSync(new URL('../content/guides/why-llm-schemas-get-rejected.md', import.meta.url), 'utf8');
const [, front, body] = guide.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)!;
const WARNING =
  '**Using schemafit 0.5.1?** Avoid `schemafit repair` for Anthropic. It can remove supported constraints. For OpenAI, Mistral, and Cohere, check that a known valid answer still passes after repair. Version 0.6.0 is under review and not released.';

test('the guide opens with the correction and the version warning, then the story and the first example', () => {
  const at = (text: string) => {
    const i = body.indexOf(text);
    assert.ok(i >= 0, `the guide has: ${text.slice(0, 60)}`);
    return i;
  };
  const order = [at('**Corrected December 22, 2026.**'), at(WARNING), at('I built [schemafit]'), at('"channel_id"'), at('## 3. How I checked the 50')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'correction, warning, story, first example, method');
  assert.ok(body.slice(0, at('"channel_id"')).includes('The check does not call the provider.'), 'the example is introduced as a check without a provider');
  assert.match(front, /^modified: 2026-12-22$/m, 'the page date is the day of the correction');
  assert.ok(body.includes('The README and the June files there still show the old claim. They change with PR 12.'), 'the guide says what the linked repo still shows');
});

test('the same warning stands beside the install command', () => {
  const install = body.indexOf('pip install schemafit');
  const section = body.slice(install, body.indexOf('\n## ', install));
  assert.ok(section.includes(WARNING), 'the warning is in the section of the install command');
  const block = showcase.quickstart.blocks.find((b) => b.command === 'pip install schemafit');
  assert.match(block?.note ?? '', /0\.5\.1/, 'the project page names the version beside the command');
  assert.match(block?.note ?? '', /repair.*Anthropic/, 'and warns about repair for Anthropic');
});

test('a static result is never called a rejection, and nothing offers 0.6.0 for installation', () => {
  assert.doesNotMatch(front.replace(/^slug: .*$/m, '') + body, /\brejected\b/i, 'the guide does not say "rejected"');
  for (const text of [guide, JSON.stringify(showcase)]) {
    for (const m of text.matchAll(/0\.6\.0[^.]*\./g)) assert.match(m[0], /under review/, `0.6.0 is named as under review: ${m[0]}`);
    assert.doesNotMatch(text, /schemafit(==|>=)0\.6|--upgrade schemafit/, 'no install command for 0.6.0');
  }
});

test('each text about --live-verify says what a run without a key is, and does not read every 400 as a schema error', () => {
  const texts = [
    WORKS.find((w) => w.slug === 'schemafit')!.description,
    showcase.description,
    ...showcase.differentiators.points.map((p) => p.body),
  ].filter((t) => /live-verify/.test(t));
  assert.equal(texts.length, 4, 'the places that name it');
  for (const text of texts) {
    assert.match(text, /[Ww]ithout (a|an API) key[^.]*simulation[^.]*\.|[Ww]ith your API key/, text.slice(0, 80));
    assert.doesNotMatch(text, /can confirm|if a (real )?provider refuses/, text.slice(0, 80));
  }
  assert.match(texts.join(' '), /A 400 can have other causes/, 'a 400 is not always the schema');
  assert.match(texts.join(' '), /A success is not proof either: in 0\.5\.1 the Anthropic request does not use strict mode\./, 'a success is not proof');
  assert.equal(texts.filter((t) => /confirms nothing/.test(t)).length, 4, 'a simulation confirms nothing');
});
