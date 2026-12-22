import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ABOUT_BIO, CONTACT_INTENTS } from '../constants';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

/**
 * 2026-09-29 site audit, front door: /about becomes a factual operating
 * biography (the audit found the Neo4j speaker page explained Dan's background
 * better than his own site), and /connect names the reasons to get in touch
 * instead of routing every visitor toward one commercial path.
 *
 * Both pages are rendered from constants that are also baked into the no-JS
 * prerender, so crawlers and visitors read the same text.
 */

const bioText = () =>
  [ABOUT_BIO.lead, ...ABOUT_BIO.sections.flatMap((s) => [s.heading, ...s.paragraphs])].join('\n');

test('the About biography states operating history, current work, and external recognition', () => {
  assert.ok(ABOUT_BIO.sections.length >= 3, 'expected background, current work, and recognition sections');
  const text = bioText();
  assert.match(text, /General Manager/, 'the operating role must be stated, not implied');
  assert.match(text, /P&L/, 'the P&L scope is the fact the audit asked for');
  for (const s of ABOUT_BIO.sections) {
    assert.ok(s.heading.trim() && s.paragraphs.every((p) => p.trim()), `section "${s.heading}" has empty copy`);
  }
  assert.ok(ABOUT_BIO.recognition.length >= 2, 'expected at least two externally verifiable credentials');
  for (const r of ABOUT_BIO.recognition) {
    assert.match(r.href, /^https:\/\//, `${r.label}: recognition must link its source`);
    assert.doesNotMatch(r.href, /danmercede\.com/, `${r.label}: recognition must link an external source, not this site`);
  }
});

// 2026-09-29 re-audit: three biography facts disagreed with Dan's own records.
// Dan settled them: the club was in Escondido; Apple was represented through
// Mosaic Sales Solutions, not an employer; the studio contract ended in July 2026.
// The About page and the speaker one-sheet must carry the settled version.
test('biography facts match the record Dan settled on 2026-09-29', () => {
  const sheet = read('docs/one-sheets/speaking-one-sheet.html');
  for (const [surface, text] of [['About', bioText()], ['one-sheet', sheet]] as const) {
    assert.doesNotMatch(text, /Carlsbad/, `${surface}: the club was in Escondido`);
    assert.doesNotMatch(text, /\bat Apple\b/, `${surface}: Apple was represented through Mosaic Sales Solutions, not an employer`);
    assert.doesNotMatch(text, /\bfor Apple\b/, `${surface}: 'for Apple' in a work history still reads as employment`);
    assert.doesNotMatch(text, /\b(?:work|works) as a contract architect\b/, `${surface}: the studio contract ended in July 2026`);
  }
  const bio = bioText();
  assert.match(bio, /At 24 Hour Fitness from 2021 to 2025, I moved up from sales to General Manager of the Escondido club/);
  assert.match(bio, /Apple as a field sales rep with Mosaic Sales Solutions/);
  assert.match(bio, /From April to July 2026 I also worked as a contract architect/);
  assert.match(sheet, /representing Apple as a field sales rep with Mosaic Sales Solutions/);
});

// 2026-12-22 correction: Dan was at 24 Hour Fitness from 2021 to 2025 and moved up from
// sales to General Manager during that time. No public source may give those years, or
// "four years", as his time as General Manager.
test('no public source gives the whole 24 Hour Fitness period as time as General Manager', () => {
  const GM = '(?:[Gg]eneral [Mm]anage(?:r|ment)|GM)\\b';
  const YEARS = '\\b(?:[Ff]our|4)[ -](?:years?|yrs?)\\b';
  const RANGE = '\\b2021 ?(?:to|-|through|until) ?2025\\b';
  // "Beside": within 80 characters, in the same sentence.
  const beside = (time: string) => new RegExp(`${time}[^.!?]{0,80}?\\b${GM}|\\b${GM}[^.!?]{0,80}?${time}`);
  const wrongClaim = (raw: string): string | undefined => {
    const text = raw.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
    // The rise itself may stand next to the range: "from sales to General Manager".
    const withoutRise = text.replace(/\bsales to general manager\b/gi, 'RISE');
    return (text.match(beside(YEARS)) ?? withoutRise.match(beside(RANGE)))?.[0];
  };

  // Positive controls: the sentences the site carried before the correction.
  for (const old of [
    'From 2021 to 2025 I was General Manager at 24 Hour Fitness',
    'General Manager at 24 Hour Fitness in Escondido (2021-2025) with full',
    'Drawing on 4 years as a $3M+ P&L general manager, he builds',
    '$3M+ annual P&L GM (4 yrs)',
    'Combines four years of full $3M+ annual P&amp;L general management and',
    '<span>General Manager</span>, <span>24 Hour Fitness (Escondido, CA)</span></div>\n<div>2021 - 2025</div>',
  ]) {
    assert.ok(wrongClaim(old), `the check must catch: ${old}`);
  }
  assert.equal(wrongClaim('At 24 Hour Fitness from 2021 to 2025, I moved up from sales to General Manager of the club.'), undefined);

  const walk = (rel: string): string[] => {
    const abs = path.join(root, rel);
    if (!fs.statSync(abs).isDirectory()) return [rel];
    return fs.readdirSync(abs).flatMap((name) => walk(path.join(rel, name)));
  };
  const sources = [
    ...fs.readdirSync(root).filter((name) => /\.(?:tsx?|html)$/.test(name)),
    ...['components', 'content', 'data', 'docs/one-sheets', 'public'].flatMap(walk),
  ].filter((rel) => /\.(?:tsx?|html|md|txt|xml|json)$/.test(rel));
  for (const known of ['App.tsx', 'constants.ts', 'speakingData.ts', 'workshopData.ts', 'docs/one-sheets/dan-mercede-resume.html']) {
    assert.ok(sources.includes(known), `expected the scan to include ${known}`);
  }
  const problems = sources.flatMap((rel) => {
    const hit = wrongClaim(read(rel));
    return hit ? [`${rel}: ${hit}`] : [];
  });
  // The two PDFs, where pdftotext is installed. Elsewhere publicDownloads.test.ts pins
  // each PDF to the HTML checked above.
  for (const pdf of ['Dan_Mercede_Resume.pdf', 'Speaking_One_Sheet.pdf']) {
    const res = spawnSync('pdftotext', [path.join(root, 'public/assets', pdf), '-'], { encoding: 'utf8' });
    if (res.error || res.status !== 0) continue;
    const hit = wrongClaim(res.stdout);
    if (hit) problems.push(`${pdf}: ${hit}`);
  }
  // The awards, title by title, as Dan's record has them. The "above target" streak had no source.
  const AWARDS = 'Sales Manager of the Year in 2022 and 2023, and General Manager of the Year in 2024';
  assert.ok(bioText().includes(AWARDS), 'About: the awards must name each title with its years');
  assert.ok(read('docs/one-sheets/dan-mercede-resume.html').includes(AWARDS), 'resume: the awards must name each title with its years');
  for (const rel of sources) {
    if (/\babove target\b|\bSales and GM of the Year\b/i.test(read(rel))) problems.push(`${rel}: unsourced streak or merged awards`);
  }
  assert.deepEqual(problems, []);
});

test('AboutPage renders ABOUT_BIO and drops the retired founder caption', () => {
  const app = read('App.tsx');
  const page = app.slice(app.indexOf('const AboutPage'), app.indexOf('const EcosystemPage'));
  assert.match(page, /ABOUT_BIO\.sections\.map\(/);
  assert.match(page, /ABOUT_BIO\.recognition\.map\(/);
  assert.doesNotMatch(app, /Founder of Cosmocrat/);
});

test('/connect names every reason to reach out, and each one has a working route', () => {
  const ids = CONTACT_INTENTS.map((i) => i.id).sort();
  assert.deepEqual(ids, ['collaboration', 'employment', 'implementation', 'speaking']);
  for (const intent of CONTACT_INTENTS) {
    if ('subject' in intent && intent.subject) {
      assert.ok(!('href' in intent && intent.href), `${intent.id}: an email intent must not also carry an href`);
    } else {
      assert.match((intent as { href?: string }).href ?? '', /^https:\/\//, `${intent.id}: needs a subject or an https href`);
    }
  }
});

test('ConnectPage renders CONTACT_INTENTS and the theatrical copy is gone everywhere', () => {
  const app = read('App.tsx');
  const page = app.slice(app.indexOf('const ConnectPage'), app.indexOf('const LegalPage'));
  assert.match(page, /CONTACT_INTENTS\.map\(/);
  for (const rel of ['App.tsx', 'seoMeta.ts', 'constants.ts']) {
    assert.doesNotMatch(read(rel), /Initiate Protocol/i, `${rel} still carries "Initiate Protocol"`);
  }
});

test('the new front-door copy follows the house voice', () => {
  const copy = [bioText(), ...ABOUT_BIO.recognition.map((r) => r.label), ...CONTACT_INTENTS.flatMap((i) => [i.label, i.detail])].join('\n');
  assert.doesNotMatch(copy, /[\u2013\u2014\u2015]/, 'no long dashes in public copy');
  for (const banned of [/passionate/i, /synergy/i, /responsible AI/i, /vibe[- ]?cod/i, /Daniel Mercede/]) {
    assert.doesNotMatch(copy, banned, `banned voice term ${banned}`);
  }
});

test('ConnectPage builds its links with the shared contactHref', () => {
  const app = read('App.tsx');
  const page = app.slice(app.indexOf('const ConnectPage'), app.indexOf('const LegalPage'));
  assert.match(page, /contactHref\(intent\)/, 'ConnectPage must build its links with contactHref');
});
