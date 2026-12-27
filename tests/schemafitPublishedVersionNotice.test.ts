import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { WORKS } from '../constants';
import { showcase } from '../data/schemafit';

// `pip install schemafit` gives 0.6.0, which has the corrected rules. Anyone on 0.5.1
// or older has the old rules and a repair that can break a schema, and pip keeps that
// version until it is told to upgrade. So the guide and the project page name the update
// before a reader can copy the command, and again beside it.
const guide = fs.readFileSync(new URL('../content/guides/why-llm-schemas-get-rejected.md', import.meta.url), 'utf8');
const [, front, body] = guide.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)!;
const UPDATE =
  '**Using schemafit 0.5.1 or older?** Update with `pip install --upgrade schemafit`. The old versions have the old rules, and their `repair` can remove constraints that Anthropic supports or leave a schema that nothing fits.';
const RELEASE = 'https://github.com/OrionArchitekton/schemafit/releases/tag/v0.6.0';

test('the guide opens with the correction and the update line, then the story and the first example', () => {
  const at = (text: string) => {
    const i = body.indexOf(text);
    assert.ok(i >= 0, `the guide has: ${text.slice(0, 60)}`);
    return i;
  };
  const order = [at('**Corrected December 22, 2026.**'), at(RELEASE), at(UPDATE), at('I built [schemafit]'), at('"channel_id"'), at('## 3. How I checked the 50')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'correction, version, update line, story, first example, method');
  assert.ok(body.slice(0, at('"channel_id"')).includes('The check does not call the provider.'), 'the example is introduced as a check without a provider');
  assert.match(front, /^modified: 2026-12-23$/m, 'the page date is the day of the release');
  assert.equal(guide.split(RELEASE).length - 1, 1, 'the release is linked once');
  assert.ok(body.includes('The corrected breakdown is there, too. The June file keeps the old claim, with a note above it.'), 'the guide says what the linked repo shows');
});

test('the install command names its version, the update and the check after a repair', () => {
  const install = body.indexOf('pip install schemafit');
  const section = body.slice(install, body.indexOf('\n## ', install));
  assert.ok(section.includes('This installs 0.6.0, which has the corrected rules.'), 'the version is beside the command');
  assert.ok(section.includes('read every change it lists, and check that a known valid answer still passes'), 'repair still needs a check');
  assert.ok(section.includes(UPDATE), 'the update line is in the section of the install command');
  const block = showcase.quickstart.blocks.find((b) => b.command === 'pip install schemafit');
  assert.match(block?.note ?? '', /^Installs 0\.6\.0\..*0\.5\.1 or older: pip install --upgrade schemafit$/, 'the project page says the same beside the command');
  assert.match(showcase.notice ?? '', /^Using 0\.5\.1 or older\? Update with pip install --upgrade schemafit\./, 'the notice starts with the update');
  assert.match(showcase.notice ?? '', /read every change, and check that a known valid answer still passes\.$/, 'and ends with the check');
});

test('a static result is never called a rejection, and no text treats 0.6.0 as unreleased', () => {
  assert.doesNotMatch(front.replace(/^slug: .*$/m, '') + body, /\brejected\b/i, 'the guide does not say "rejected"');
  for (const [name, text] of [['guide', guide], ['project page', JSON.stringify(showcase)]]) {
    assert.doesNotMatch(text, /under review|in review|not released|the published version, 0\.5/i, `${name}: 0.6.0 is released`);
  }
  assert.doesNotMatch(guide, /pull\/12|\bPR 12\b/, 'the guide points to the release, not to the pull request');
});

test('the example output is what 0.6.0 prints', () => {
  assert.match(showcase.demo!.intro, /The output is what version 0\.6\.0 prints\./);
  const refs = showcase.demo!.lines.map((l) => l.text).filter((t) => t.trim().startsWith('ref: '));
  assert.deepEqual(
    refs.map((t) => t.trim()),
    Array(2).fill('ref: https://developers.openai.com/api/docs/guides/structured-outputs#supported-schemas'),
    'both findings show the source link of 0.6.0',
  );
});

test('each text about --live-verify says what a run without a key is, and does not read every 400 as a schema error', () => {
  const texts = [
    WORKS.find((w) => w.slug === 'schemafit')!.description,
    showcase.description,
    ...showcase.differentiators.points.map((p) => p.body),
  ].filter((t) => /live-verify/.test(t));
  assert.equal(texts.length, 4, 'the places that name it');
  for (const text of texts) {
    assert.match(text, /[Ww]ithout a key, it sends nothing and confirms nothing\.|without a key it sends nothing and confirms nothing\./, text.slice(0, 80));
    assert.doesNotMatch(text, /simulation|can confirm/, text.slice(0, 80));
  }
  const all = texts.join(' ');
  assert.match(all, /a 400 counts as a refusal only if the answer names the schema/, 'a 400 is not always the schema');
  assert.match(all, /A success is not proof either/, 'a success is not proof');
  assert.match(all, /tested with simulated answers only, not with a real call to a provider/, 'the page says how it was tested');
});

test('the page links the notes of the release it describes, and gives --live-verify no wrong first version', () => {
  const urls = [showcase.cta.secondaryUrl, ...showcase.links.map((l) => l.url)].filter((u) => u?.includes('/releases/tag/'));
  assert.deepEqual(urls, [RELEASE, RELEASE], 'the button and the link list lead to the current release');
  assert.equal(showcase.cta.secondaryLabel, 'Read the v0.6.0 release notes');
  // --live-verify came with 0.2.0.
  const description = WORKS.find((w) => w.slug === 'schemafit')!.description;
  assert.doesNotMatch(JSON.stringify(showcase) + description, /Version 0\.\d adds/, 'no version is named as the first one');
});
