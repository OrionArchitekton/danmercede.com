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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

// Issue 283 redesign (supersedes PR 286, see its park note). The phone check no
// longer lists separators: every character that is not a letter or a digit is
// removed, then a run of seven or more digits is a phone number. The ISO-date
// exemption stays, and a +, 00 or 011 dialing prefix removes it.

const SEPARATORS = ['_', ',', ':', ';', '~', '​', '·', '*', '#', '|', '•', '　', ' ', '/', '\\', '='];
const SITE_UTM_VALUES = ['danmercede.com', 'hub_cta', 'ecosystem', 'readiness_scan', 'connect_composer', 'track_b_bridge',
  'claude_code_controls_grok_bot', 'technical-guides-2026-11', 'technical-guides', 'ed11', 'fcn_ed11', 'fcn_ed14', 'linkedin',
  'newsletter', 'failclosed', 'agent-demo-video', 'codex-rule-ledger', 'weekly-2026-12-05'];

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
  for (const v of [...SITE_UTM_VALUES, 'launch_20261205', 'ed-2026-12-05_v2', 'q4-2026', 'Contact Dan', '415a555b0132']) {
    assert.equal(carriesPersonalData(v), false, v);
  }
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

// Slice 4: cta_click labels use the same detector.
test('cta_click drops a label that carries a phone number with any separator', () => {
  const label = (l: string) => ctaClickParams({ href: '/connect', label: l, location: 'nav', pageHref: 'https://www.danmercede.com/' })!.cta_label;
  for (const l of ['Call 415_555_0132', 'Call 415,555,0132', 'Call 415·555·0132', 'Call 0045 20261205']) {
    assert.equal(label(l), 'connect', l);
  }
  assert.equal(label('Contact Dan'), 'Contact Dan');
  assert.equal(label('Speaking 2026-12-05'), 'Speaking 2026-12-05');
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
  for (const href of ['/?utm_campaign=launch+20261205', '/?utm_content=caf%C3%A9', '/notes/2026-12-04-write-down-the-no']) {
    assert.equal(redactUrlForAnalytics(href), href, href);
  }
});

// Item 3: an underscore may separate the parts of an ISO date; a dialing prefix
// still removes the exemption.
test('an ISO date with underscores is not a phone number unless a dialing prefix comes first', () => {
  for (const v of ['newsletter_2026_12_05', '2026_12_05']) {
    assert.equal(carriesPersonalData(v), false, v);
    assert.equal(redactUrlForAnalytics(`/connect?utm_campaign=${v}`), `/connect?utm_campaign=${v}`, v);
    assert.equal(redactUrlForAnalytics(`/notes/${v}`), `/notes/${v}`, v);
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

// Item 1: in the sent form, an escape for punctuation, a space or a non-ASCII byte is
// a separator and loses its hex digits; only an escape for a letter, digit or control
// character keeps them.
test('escapes for punctuation, spaces and non-ASCII bytes do not make digits in what is sent', () => {
  const values: Array<[string, string]> = [['Spring+Sale+(2026)', 'Spring Sale (2026)'], ['%272026%27', "'2026'"],
    ['issue%2312345', 'issue#12345'], ['$10000', '$10000'], ['%D0%BC%D0%B0%D1%80%D1%82_2026', 'март_2026']];
  for (const [raw, decoded] of values) assert.equal(keptUtm(`/connect?utm_campaign=${raw}`, 'utm_campaign'), decoded, raw);
  assert.equal(redactUrlForAnalytics('/release%202026%2012'), '/release%202026%2012');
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
  for (const raw of ['newsletter_2026_12_05', 'weekly-2026-12-05', 'launch+20261205', ...SITE_UTM_VALUES]) {
    assert.equal(keptUtm(`/connect?utm_campaign=${raw}`, 'utm_campaign'), raw.replace(/\+/g, ' '), raw);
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

// Master n1498: an explicit telephone context removes the date exemption. A tel:,
// callto: or sms: scheme, or a label starting with Call, Tel, Phone or Text, checked
// case-insensitively once the value is decoded. A slug without a scheme keeps it.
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
  // Date controls without a telephone context keep the exemption.
  for (const v of ['launch-2026-12-05', 'call-20261205', 'call_2026_12_05', 'weekly 20261205', 'hotel:20261205', 'textbook-2026-12-05']) {
    assert.equal(carriesPersonalData(v), false, v);
    assert.equal(keptUtm(`/connect?utm_campaign=${encodeURIComponent(v)}`, 'utm_campaign'), v, `utm ${v}`);
  }
  assert.equal(redactUrlForAnalytics('/notes/call-20261205'), '/notes/call-20261205');
  assert.equal(label('Speaking 2026-12-05'), 'Speaking 2026-12-05');
});
