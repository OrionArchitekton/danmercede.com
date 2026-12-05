// One detector for personal data in a value bound for Google Analytics: a campaign
// tag or a path segment in page_view and GA's automatic events
// (gaConfig.redactUrlForAnalytics), and a link label in cta_click (ctaClick). A value
// is checked at every decode step, so a percent-encoded or repeatedly encoded
// address or number is caught. A value still changing at the decode limit, or one
// that fails to decode, is treated as carrying personal data (fail closed). A value
// that is clean once fully decoded is kept. A stray % that is not an escape is
// ordinary text.

const DECODE_LIMIT = 6;
const ESCAPE = /%[0-9a-f]{2}/i;
// Every Unicode dash or hyphen (dash punctuation, the minus sign, the soft hyphen)
// reads as an ASCII hyphen, and every decimal digit in any script as its ASCII digit.
const UNICODE_DASHES = /[\p{Pd}\u2212\u00AD]/gu;
// ASCII digits are left alone (the class is every decimal digit except 0-9), which
// keeps long inputs fast.
const UNICODE_DIGITS = /[^\P{Nd}0-9]/gu;
// A phone number: seven or more digits in a row once every character that is not a
// letter or a digit is removed. No list of separators: an underscore, comma, colon,
// zero-width space or middle dot between the groups is removed like a space or a
// hyphen. Letters stay, so a word still separates two numbers.
const NOT_LETTER_OR_DIGIT = /[^\p{L}\p{N}]/gu;
// Characters that count as letters or marks but read as nothing, or as a dash,
// between digit groups: modifier letters (the Japanese long-vowel mark U+30FC, which
// the halfwidth U+FF70 becomes under NFKC), combining marks, the invisible Hangul
// fillers, and U+4E00 (a common mis-conversion of the long-vowel mark). They are
// removed before any other check, so they never split a digit run.
const INVISIBLE_IN_NUMBERS = /[\p{Lm}\p{M}\u115F\u1160\u3164\uFFA0\u4E00]/gu;
const PHONE_DIGITS = /\d{7,}/;
// An ISO date is not a phone number: YYYY-MM-DD, YYYY_MM_DD, or YYYYMMDD set off from other
// digits. Only the date's own digits are exempt; any other digits still count. No
// lookbehind (Safari before 16.4 cannot parse it): the character before the date
// is matched and put back, and the date becomes a letter so it still splits runs.
const ISO_DATE = /(^|\D)(?:19|20)\d{2}([-_]?)(?:0[1-9]|1[0-2])\2(?:0[1-9]|[12]\d|3[01])(?!\d)/g;
// A plus, or a leading 00 or 011 international prefix, and a country code mark a
// phone number, so no date exemption applies (+45 20261205, 0045 20261205 and
// 011 45 20261205 are a Danish number, not a date). Country codes never start with 0.
// The gap after the prefix is bounded, so the check stays linear on long input.
const DIALING_PREFIX = /\+[^\p{L}\p{N}]{0,3}\d|(?:^|[^\p{L}\p{N}])(?:00|011)[^\p{L}\p{N}]{0,3}[1-9]/u;

function asciiDigit(ch: string): string {
  // Decimal digits sit in runs of ten in Unicode, zero first: step back to the zero.
  const cp = ch.codePointAt(0)!;
  let zero = cp;
  while (zero > cp - 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero -= 1;
  return String(cp - zero);
}

export function normalizeForDetection(value: string): string {
  return value.normalize('NFKC').replace(UNICODE_DASHES, '-').replace(UNICODE_DIGITS, asciiDigit);
}

// An email check runs at every decode step. The phone check runs on the fully decoded
// value only: a still-encoded stage holds the escapes' own hex digits (%2525...),
// not digits of the value.
function hasAddress(value: string): boolean {
  // NFKC folds look-alikes such as a fullwidth or small at sign.
  return normalizeForDetection(value).includes('@');
}

export function looksLikePhone(value: string): boolean {
  const v = normalizeForDetection(value).replace(INVISIBLE_IN_NUMBERS, '');
  const undated = DIALING_PREFIX.test(v) ? v : v.replace(ISO_DATE, '$1D');
  return PHONE_DIGITS.test(undated.replace(NOT_LETTER_OR_DIGIT, ''));
}

export function carriesPersonalData(value: string): boolean {
  let v = value;
  for (let step = 0; ; step += 1) {
    if (hasAddress(v)) return true;
    if (!ESCAPE.test(v)) return looksLikePhone(v);
    // Still escaped at the decode limit: fail closed.
    if (step === DECODE_LIMIT) return true;
    let next: string;
    try { next = decodeURIComponent(v); } catch { return true; }
    if (next === v) return true;
    v = next;
  }
}
