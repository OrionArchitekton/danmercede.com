import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { carriesPersonalData } from '../analytics/personalData';
import { redactUrlForAnalytics } from '../analytics/gaConfig';
import { ctaClickParams } from '../analytics/ctaClick';
import { normalizePath } from '../hydration';
import { ROUTE_META } from '../seoMeta';
import { GUIDES_META, THOUGHTS_META } from '../constants.meta.generated';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

// Issue 283 redesign (supersedes PR 286, see its park note). The phone check no
// longer lists separators: every character that is not a letter or a digit is
// removed, then a run of seven or more digits is a phone number. Master n1499 dropped
// the ISO-date exemption and the telephone keyword list (see the design pass below).

const SEPARATORS = ['_', ',', ':', ';', '~', '​', '·', '*', '#', '|', '•', '　', ' ', '/', '\\', '='];
const SITE_UTM_VALUES = ['danmercede.com', 'hub_cta', 'ecosystem', 'readiness_scan', 'connect_composer', 'track_b_bridge',
  'claude_code_controls_grok_bot', 'technical-guides-2026-11', 'technical-guides', 'ed11', 'fcn_ed11', 'fcn_ed14', 'linkedin',
  'newsletter', 'failclosed', 'agent-demo-video', 'codex-rule-ledger'];

// Slice 1: the detector.
test('carriesPersonalData finds a phone number whatever separates its digit groups', () => {
  for (const sep of SEPARATORS) {
    const v = `415${sep}555${sep}0132`;
    assert.equal(carriesPersonalData(v), true, JSON.stringify(v));
    assert.equal(carriesPersonalData(encodeURIComponent(v)), true, `encoded ${JSON.stringify(v)}`);
  }
  for (const v of ['call_415_555_0132', 'Call 415_555_0132', 'tel:+1.415.555.0132', '+45_20261205', 'call_0045_20261205', '011~45~20261205']) {
    assert.equal(carriesPersonalData(v), true, v);
  }
  for (const v of [...SITE_UTM_VALUES, 'q4-2026', 'Contact Dan', '415a555b0132']) {
    assert.equal(carriesPersonalData(v), false, v);
  }
  // Master n1499: a date outside the declared date-only field is a run of 8 digits.
  for (const v of ['launch_20261205', 'ed-2026-12-05_v2', 'weekly-2026-12-05']) assert.equal(carriesPersonalData(v), true, v);
});

// Slice 2: the whole decoded path is checked once (segments joined, empty segments
// skipped); if it carries a phone number, every digit-bearing segment is redacted.
test('redactUrlForAnalytics redacts every digit-bearing segment when the whole path carries a phone number', () => {
  const cases: Array<[string, string]> = [
    ['/415//555//0132', '/_redacted//_redacted//_redacted'],
    ['/call-415-555/0132', '/_redacted/_redacted'],
    ['/415/x/555/0132', '/_redacted/x/_redacted/_redacted'],
    ['/works/proctor/415_555/0132/', '/works/proctor/_redacted/_redacted/'],
  ];
  for (const [input, expected] of cases) {
    const out = redactUrlForAnalytics(`https://www.danmercede.com${input}`);
    assert.equal(out, `https://www.danmercede.com${expected}`, input);
    assert.doesNotMatch(out.replace('https://www.danmercede.com', ''), /\d/, `no digits left visible in ${input}`);
  }
  for (const p of ['/works/proctor/demo/12', '/notes/2026-12-04-write-down-the-no', '/guides/2026/a-guide/12']) {
    assert.equal(redactUrlForAnalytics(p), p, p);
  }
});

// Slice 3: utm values stay (issue 282) unless they look like a phone number or an
// email address.
test('redactUrlForAnalytics drops a phone-like or email-like utm value and keeps the rest unchanged', () => {
  const dropped = ['415_555_0132', 'call_415_555_0132', ...[',', ':', ';', '~', '​', '·'].map((s) => `415${s}555${s}0132`),
    'alex@example.com', 'alex%40example.com', 'alex%2540example.com', '0045 20261205', '011 45 20261205'];
  for (const v of dropped) {
    const href = `/?utm_source=li&utm_term=${v.includes('%') ? v : encodeURIComponent(v)}`;
    assert.equal(redactUrlForAnalytics(href), '/?utm_source=li', v);
  }
  for (const v of SITE_UTM_VALUES) {
    const q = new URLSearchParams({ utm_campaign: v }).toString();
    assert.equal(redactUrlForAnalytics(`/connect?${q}`), `/connect?${q}`, v);
  }
});

// The parts are sent as one address, so they are read together too, as the referrer check
// does it. The path is clean on its own by then; the tags that hold the other digits go.
test('redactUrlForAnalytics recognises a phone number split over the path and the campaign tags', () => {
  const cases: Array<[string, string]> = [
    ['/speaking/555?utm_source=010&utm_campaign=0199', '/speaking/555'],
    ['/speaking/555-010?utm_source=0199&utm_medium=linkedin', '/speaking/555-010?utm_medium=linkedin'],
    ['/speaking?utm_source=555-010&utm_campaign=0199', '/speaking'],
    ['/speaking?utm_source=555&utm_medium=010&utm_campaign=0199&utm_term=talk', '/speaking?utm_term=talk'],
    // Digits of another script, and digits behind an escape, are digits.
    [`/speaking/555-010?utm_source=${encodeURIComponent('\u0660\u0661\u0669\u0669')}`, '/speaking/555-010'],
    ['/speaking/555-010?utm_source=%2530199', '/speaking/555-010'],
  ];
  for (const [href, expected] of cases) {
    assert.equal(redactUrlForAnalytics(href), expected, href);
    assert.equal(redactUrlForAnalytics(`https://www.danmercede.com${href}`), `https://www.danmercede.com${expected}`, href);
    assert.equal(redactUrlForAnalytics(expected), expected, `${expected} stays as it is`);
  }
  // A word between the digits still separates two numbers, as in the referrer check.
  assert.equal(redactUrlForAnalytics('/speaking/555-010?utm_source=linkedin&utm_term=0199'), '/speaking/555-010?utm_source=linkedin&utm_term=0199');
});

test('the joined check leaves the links this site uses unchanged', () => {
  const slug = THOUGHTS_META[0].slug;
  const paths = [...Object.keys(ROUTE_META), '/workshops/opsworld-2027', `/thoughts/${slug}`, ...GUIDES_META.map((x) => `/guides/${x.slug}`)];
  const tags = [
    ...SITE_UTM_VALUES.map((v) => new URLSearchParams({ utm_source: 'linkedin', utm_medium: 'social', utm_campaign: v }).toString()),
    new URLSearchParams({ utm_source: 'linkedin', utm_campaign: 'ed28', utm_content: slug }).toString(),
  ];
  for (const p of paths) for (const q of tags) assert.equal(redactUrlForAnalytics(`${p}?${q}`), `${p}?${q}`);
});

// Slice 4: cta_click labels use the same detector.
test('cta_click drops a label that carries a phone number with any separator', () => {
  const label = (l: string) => ctaClickParams({ href: '/connect', label: l, location: 'nav', pageHref: 'https://www.danmercede.com/' })!.cta_label;
  for (const l of ['Call 415_555_0132', 'Call 415,555,0132', 'Call 415·555·0132', 'Call 0045 20261205']) {
    assert.equal(label(l), 'connect', l);
  }
  assert.equal(label('Contact Dan'), 'Contact Dan');
  // Master n1499: a label is not a date-only field.
  assert.equal(label('Speaking 2026-12-05'), 'connect');
});

// Slice 5: hydration_error's page_path goes through the same redactor.
test('hydration_error sends a redacted page_path', () => {
  const src = read('index.tsx');
  assert.match(src, /import \{[^}]*\bredactUrlForAnalytics\b[^}]*\} from '\.\/analytics\/gaConfig'/);
  assert.match(src, /'hydration_error', \{ page_path: redactUrlForAnalytics\(normalizePath\(window\.location\.pathname\)\) \}/);
  assert.equal(redactUrlForAnalytics(normalizePath('/415/555/0132/')), '/_redacted/_redacted/_redacted');
  assert.equal(redactUrlForAnalytics(normalizePath('/alex%40example.com')), '/_redacted');
});

// Slice 6: regression guards.
test('every static route and its sitemap path come through the redactor unchanged', () => {
  const paths = Object.keys(ROUTE_META);
  assert.ok(paths.length > 10);
  for (const p of paths) assert.equal(redactUrlForAnalytics(`https://www.danmercede.com${p}`), `https://www.danmercede.com${p}`, p);
  const xml = read('public/sitemap.xml');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 10);
  for (const loc of locs) assert.equal(redactUrlForAnalytics(loc), loc, loc);
});

test('a 200k-character adversarial input is handled in under 250 ms', () => {
  const inputs = ['1-'.repeat(100_000), '%25'.repeat(66_666) + '41', 'a1'.repeat(100_000), '+'.repeat(200_000), '0'.repeat(200_000),
    '​1'.repeat(100_000), '2026-12-05'.repeat(20_000), '00'.repeat(100_000)];
  // Fastest of three runs: a busy machine can stall one run, but super-linear
  // matching is slow on every run.
  for (const v of inputs) {
    let ms = Infinity;
    for (let run = 0; run < 3 && ms >= 250; run += 1) {
      const t0 = performance.now();
      carriesPersonalData(v);
      redactUrlForAnalytics(`/?utm_term=${encodeURIComponent(v)}`);
      redactUrlForAnalytics(`/${v.slice(0, 100_000)}/${v.slice(100_000)}`);
      ms = Math.min(ms, performance.now() - t0);
    }
    assert.ok(ms < 250, `${JSON.stringify(v.slice(0, 12))}... took ${ms.toFixed(1)} ms`);
  }
});

// Cycle 2 review (PR 294 at 93bfd35).
const label = (l: string) => ctaClickParams({ href: '/connect', label: l, location: 'nav', pageHref: 'https://www.danmercede.com/' })!.cta_label;

// Item 1: modifier letters (the Japanese long-vowel mark U+30FC and its halfwidth form
// U+FF70), combining marks, the invisible Hangul fillers and U+4E00 between digit
// groups do not hide a phone number.
test('a long-vowel mark, combining mark, Hangul filler or U+4E00 between digit groups is still a phone number', () => {
  const inputs = ['090ー1234ー5678', '０９０ー１２３４ー５６７８',
    '+81ー90ー1234ー5678', '090一1234一5678', '090ｰ1234ｰ5678', '415́555́0132',
    '415ㅤ555ㅤ0132', '415ﾠ555ﾠ0132', '415ᅟ555ᅠ0132'];
  for (const v of inputs) {
    assert.equal(carriesPersonalData(v), true, `detector ${JSON.stringify(v)}`);
    assert.equal(redactUrlForAnalytics(`/?utm_source=li&utm_term=${encodeURIComponent(v)}`), '/?utm_source=li', `utm ${JSON.stringify(v)}`);
    assert.equal(redactUrlForAnalytics(`/x/${v}`), '/x/_redacted', `path ${JSON.stringify(v)}`);
    assert.equal(label(`Call ${v}`), 'connect', `label ${JSON.stringify(v)}`);
  }
  for (const v of ['ニュースレター', 'ニュース_2026']) {
    assert.equal(carriesPersonalData(v), false, v);
  }
});

// Item 2: the check also runs on the exact string that is sent, with % read as a
// separator, so an escape cannot swallow the separator between digit groups.
test('a percent escape that swallows a separator does not hide a phone number in what is sent', () => {
  assert.equal(redactUrlForAnalytics('/415%555%0132'), '/_redacted');
  assert.equal(redactUrlForAnalytics('https://www.danmercede.com/a/415%555%0132'), 'https://www.danmercede.com/a/_redacted');
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_term=415%25555%250132'), '/?utm_source=li');
  for (const href of ['/?utm_content=caf%C3%A9', '/notes/2026-12-04-write-down-the-no']) {
    assert.equal(redactUrlForAnalytics(href), href, href);
  }
  // Master n1499: a campaign value is not a date-only field.
  assert.equal(redactUrlForAnalytics('/?utm_campaign=launch+20261205'), '/');
});

// Item 3 (cycle 2): an underscore-separated date was exempt. Master n1499: no date is
// exempt by shape, so with or without a dialing prefix it is a run of 8 digits.
test('an ISO date with underscores is a run of digits like any other (n1499)', () => {
  for (const v of ['newsletter_2026_12_05', '2026_12_05']) {
    assert.equal(carriesPersonalData(v), true, v);
    assert.equal(redactUrlForAnalytics(`/connect?utm_campaign=${v}`), '/connect', v);
    assert.equal(redactUrlForAnalytics(`/notes/${v}`), '/notes/_redacted', v);
  }
  for (const v of ['+45_2026_12_05', '0045_2026_12_05', '011_45_2026_12_05']) assert.equal(carriesPersonalData(v), true, v);
});

// Item 4: an address the URL parser rejects is sent as a placeholder, never raw, and
// never throws into the Analytics subtree.
test('an unparseable address becomes a redacted placeholder without throwing', () => {
  for (const href of ['//[x', 'http://[x', 'https://exa mple.com:99999/415-555-0132']) {
    assert.doesNotThrow(() => redactUrlForAnalytics(href), href);
    assert.equal(redactUrlForAnalytics(href), '/_redacted', href);
  }
});

// Cycle 3 review (PR 294 at 49920e4).
const keptUtm = (href: string, key: string) => new URL(redactUrlForAnalytics(href), 'https://www.danmercede.com').searchParams.get(key);

// Item 1 (cycle 3): an escape for punctuation, a space or a non-ASCII byte lost its hex
// digits in the sent form. Issue 298 showed that hides digit groups (%2255%220132 is
// sent showing 2255220132). Master n1499: every % is a separator and every digit in
// what is sent stays, so a short number next to such an escape is now dropped too
// (fail closed). Values without that shape are kept as before.
test('escapes in what is sent keep their hex digits (n1499, issue 298)', () => {
  for (const raw of ['Spring+Sale+(2026)', '%272026%27', 'issue%2312345', '$10000', '%D0%BC%D0%B0%D1%80%D1%82_2026']) {
    assert.equal(keptUtm(`/connect?utm_campaign=${raw}`, 'utm_campaign'), null, raw);
  }
  const kept: Array<[string, string]> = [['Spring+Sale+2026', 'Spring Sale 2026'], ['caf%C3%A9+cr%C3%A8me', 'café crème'],
    ['%D0%BC%D0%B0%D1%80%D1%82', 'март'], ['issue%23123', 'issue#123']];
  for (const [raw, decoded] of kept) assert.equal(keptUtm(`/connect?utm_campaign=${raw}`, 'utm_campaign'), decoded, raw);
  assert.equal(redactUrlForAnalytics('/release%202026%2012'), '/_redacted');
  assert.equal(redactUrlForAnalytics('/release%202026'), '/release%202026');
  assert.equal(redactUrlForAnalytics('/415%555%0132'), '/_redacted');
  assert.equal(redactUrlForAnalytics('/?utm_source=li&utm_term=415%25555%250132'), '/?utm_source=li');
});

// Item 2: a date is exempt only when the nearest letter or digit on each side
// (separators skipped) is a letter or the start or end of the value.
test('a date next to other digits is not exempt from the phone check', () => {
  assert.equal(redactUrlForAnalytics('/06-20261205'), '/_redacted');
  assert.equal(redactUrlForAnalytics('/call/0151-19901205'), '/call/_redacted');
  for (const raw of ['06-20261205', '0151+20261205', '%2B45+20261205', '415-555-2026-12-05']) {
    assert.equal(redactUrlForAnalytics(`/?utm_source=li&utm_term=${raw}`), '/?utm_source=li', raw);
  }
  assert.equal(carriesPersonalData('415-555-2026-12-05'), true);
  for (const raw of SITE_UTM_VALUES) assert.equal(keptUtm(`/connect?utm_campaign=${raw}`, 'utm_campaign'), raw, raw);
  // Master n1499: these were exempt dates; a campaign value is not a date-only field.
  for (const raw of ['newsletter_2026_12_05', 'weekly-2026-12-05', 'launch+20261205']) {
    assert.equal(keptUtm(`/connect?utm_campaign=${raw}`, 'utm_campaign'), null, raw);
  }
});

// Item 3: past a length cap a value or path is refused before any normalization.
test('an over-long path or value is redacted before normalization, quickly', () => {
  const href = `/${'ﷺ'.repeat(200_000)}`;
  let ms = Infinity;
  let out = '';
  for (let run = 0; run < 3 && ms >= 250; run += 1) {
    const t0 = performance.now();
    out = redactUrlForAnalytics(href);
    ms = Math.min(ms, performance.now() - t0);
  }
  assert.equal(out, '/_redacted');
  assert.ok(ms < 250, `took ${ms.toFixed(1)} ms`);
  assert.equal(carriesPersonalData('a'.repeat(5000)), true);
  assert.equal(carriesPersonalData('ﷺ'.repeat(200_000)), true);
});

// Master n1498: a date in an explicit telephone context is a phone number. Master
// n1499 dropped the keyword list: these stay caught by the digit-run rule alone.
test('a date in an explicit telephone context is a phone number', () => {
  for (const v of ['tel:20261205', 'TEL:20261205', 'callto:20261205', 'sms:20261205', 'Sms:2026-12-05', 'Call 20261205',
    'PHONE 2026-12-05', 'text 20261205', 'Telephone: 2026_12_05']) {
    assert.equal(carriesPersonalData(v), true, v);
    assert.equal(carriesPersonalData(encodeURIComponent(v)), true, `encoded ${v}`);
  }
  for (const raw of ['tel:20261205', 'tel%3A20261205', 'tel%253A20261205', 'TEL%3a20261205', 'callto%3A20261205', 'sms%3A20261205']) {
    assert.equal(redactUrlForAnalytics(`/?utm_source=li&utm_term=${raw}`), '/?utm_source=li', `utm ${raw}`);
  }
  for (const p of ['/tel:20261205', '/tel%3A20261205', '/x/callto:20261205', '/sms:20261205']) {
    assert.equal(redactUrlForAnalytics(p).replace(/\/x\//, '/'), '/_redacted', `path ${p}`);
  }
  for (const l of ['Call 20261205', 'PHONE 2026-12-05', 'Text 20261205', 'Tel: 2026-12-05', 'call tel:20261205']) {
    assert.equal(label(l), 'connect', `label ${l}`);
  }
  // Master n1499: without a telephone context these were exempt dates; no field they
  // sit in is declared date-only, so they are dropped too.
  for (const v of ['launch-2026-12-05', 'call-20261205', 'call_2026_12_05', 'weekly 20261205', 'hotel:20261205', 'textbook-2026-12-05']) {
    assert.equal(carriesPersonalData(v), true, v);
    assert.equal(keptUtm(`/connect?utm_campaign=${encodeURIComponent(v)}`, 'utm_campaign'), null, `utm ${v}`);
  }
  assert.equal(redactUrlForAnalytics('/notes/call-20261205'), '/notes/_redacted');
  assert.equal(label('Speaking 2026-12-05'), 'connect');
});

// Design pass (master n1499). One rule: a run of seven or more digits, counted once
// the value is decoded and every character that is not a letter or a digit is
// removed, is a phone number. No keyword list and no date exemption by shape: the
// only exception is the declared date-only field (the leading YYYY-MM-DD of a
// published /thoughts, /notes or /diagrams slug in a page path).
const n1499Utm = (v: string) => redactUrlForAnalytics(`/connect?utm_source=li&utm_term=${encodeURIComponent(v)}`);
const n1499Path = (v: string) => redactUrlForAnalytics(`/x/${encodeURIComponent(v)}`);

test('n1499: a date-shaped number is redacted whatever word, symbol or emoji comes before it', () => {
  const leaked = ['Tlf. 20261205', 'Tlf: 20261205', 'Mobil 20261205', 'Mobile: 20261205', 'Tel. 20261205', 'TEL. 20261205',
    'Tel.: 2026-12-05', 'Tel.20261205', 'Questions? Call 20261205', 'please call 20261205', 'ring me 20261205', 'Ring 20261205',
    'WhatsApp 20261205', 'Ph. 20261205', 'Fax: 20261205', 'Contact 20261205', 'Téléphone: 20261205',
    '☎ 20261205', '\u{1F4DE} 20261205', '\u{1F4DE}20261205', 'Call20261205', 'Call-20261205', '"Call" 20261205',
    'xtel:20261205', 't​el:20261205', 'tél:20261205', 'te­l:20261205', 'Tel​ 20261205',
    '20261205 ext 12', '20261205x12', 'a20261205b', '2026_12_05', '20261205'];
  for (const v of leaked) {
    assert.equal(carriesPersonalData(v), true, `detector ${JSON.stringify(v)}`);
    assert.equal(n1499Utm(v), '/connect?utm_source=li', `utm ${JSON.stringify(v)}`);
    assert.equal(n1499Path(v), '/x/_redacted', `path ${JSON.stringify(v)}`);
    assert.equal(label(v), 'connect', `label ${JSON.stringify(v)}`);
  }
});

// Issue 298: in what is sent, every % is a separator and every digit stays, the hex
// digits of an escape included, so an escape for punctuation cannot carry digit
// groups of a number past the check (%2255%220132 is sent showing 2255220132).
test('n1499 / issue 298: punctuation escapes do not hide phone digits in a label, path or utm value', () => {
  const escapes = ['%20', '%21', '%22', '%23', '%24', '%26', '%27', '%28', '%29', '%40', '%60'];
  for (const a of escapes) {
    for (const b of escapes) {
      const sent = `${a}55${b}0132`;
      // A campaign value is sent re-encoded, where a space is a +, not %20.
      if (a !== '%20' && b !== '%20') {
        assert.equal(redactUrlForAnalytics(`/connect?utm_source=li&utm_term=${sent}`), '/connect?utm_source=li', `utm ${sent}`);
      }
      assert.equal(redactUrlForAnalytics(`/x/${sent}`), '/x/_redacted', `path ${sent}`);
      assert.equal(label(`Call ${sent}`), 'connect', `label ${sent}`);
    }
  }
  // Clean controls named in issue 298.
  for (const l of ['Read the 2026 guide', '100% of the work', 'Top 10%', 'Contact Dan']) assert.equal(label(l), l, l);
});

test('n1499: the declared date-only field is the date of a published dated slug, nothing else', () => {
  // Every published dated page keeps its path (the sitemap guard covers all of them).
  for (const p of ['/notes/2026-12-04-write-down-the-no', '/thoughts/2026-11-23-did-the-check-look-at-the-right-work/',
    '/diagrams/2026-04-07-the-equation-of-liability']) {
    assert.equal(redactUrlForAnalytics(p), p, p);
  }
  // A dated slug that is not published, or a published one under another section, is
  // a date in a field that is not declared date-only.
  for (const [p, out] of [['/notes/2026-12-05-field-note', '/notes/_redacted'], ['/thoughts/20261205', '/thoughts/_redacted'],
    ['/x/2026-11-23-did-the-check-look-at-the-right-work', '/x/_redacted'],
    ['/guides/2026-12-04-write-down-the-no', '/guides/_redacted'],
    ['/notes/2026-12-04-write-down-the-no/415-555-0132', '/notes/2026-12-04-write-down-the-no/_redacted'],
    ['/notes/2026-12-04-write-down-the-no/0132', '/notes/2026-12-04-write-down-the-no/0132']] as const) {
    assert.equal(redactUrlForAnalytics(p), out, p);
  }
  // The exception never reaches a campaign value or a label.
  assert.equal(n1499Utm('2026-12-04-write-down-the-no'), '/connect?utm_source=li');
  assert.equal(label('2026-12-04-write-down-the-no'), 'connect');
});

// Design pass cycle 3 review (a6138a9).
// Item 1: a symbol that NFKC turns into letters (the trade mark sign becomes TM) does
// not split a digit run: separators are removed before and after normalization.
test('n1499 cycle 3: a symbol that normalizes to letters does not hide a phone number', () => {
  for (const v of ['415™555™0132', '415℠555℠0132', '415℡555℡0132']) {
    assert.equal(carriesPersonalData(v), true, `detector ${JSON.stringify(v)}`);
    assert.equal(n1499Utm(v), '/connect?utm_source=li', `utm ${JSON.stringify(v)}`);
    assert.equal(n1499Path(v), '/x/_redacted', `path ${JSON.stringify(v)}`);
    assert.equal(label(`Call ${v}`), 'connect', `label ${JSON.stringify(v)}`);
  }
});

// Item 2: the phone check runs at every decode step, so an escape that a later
// decode turns into a letter cannot consume a digit group (415%2D555%2D%255550 is
// 415-555-%5550 after one decode and 415-555-U50 after two).
test('n1499 cycle 3: digits visible at any decode step are checked', () => {
  for (const v of ['415%2D555%2E%2555', '415%2D555%2D%255550']) {
    assert.equal(carriesPersonalData(v), true, `detector ${v}`);
    assert.equal(redactUrlForAnalytics(`/x/${v}`), '/x/_redacted', `path ${v}`);
    assert.equal(redactUrlForAnalytics(`/connect?utm_source=li&utm_term=${encodeURIComponent(v)}`), '/connect?utm_source=li', `utm ${v}`);
    assert.equal(label(v), 'connect', `label ${v}`);
  }
});

// Item 3: share links tag utm_content with the article slug (guideJourney.taggedShareUrl).
// A utm_content equal to a published dated slug is the second declared date-only field;
// any other dated campaign value is still dropped.
test('n1499 cycle 3: a share link keeps a published dated slug as utm_content', async () => {
  const { taggedShareUrl } = await import('../analytics/guideJourney');
  for (const p of ['/notes/2026-12-04-write-down-the-no', '/thoughts/2026-11-23-did-the-check-look-at-the-right-work',
    '/diagrams/2026-04-07-the-equation-of-liability']) {
    for (const source of ['linkedin', 'x'] as const) {
      const shared = taggedShareUrl(p, source);
      assert.equal(redactUrlForAnalytics(shared), shared, shared);
    }
  }
  assert.equal(redactUrlForAnalytics('/?utm_content=2026-12-05-field-note'), '/');
  assert.equal(redactUrlForAnalytics('/?utm_term=2026-12-04-write-down-the-no'), '/');
});
