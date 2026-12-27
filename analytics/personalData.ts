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
// The phone rule (master n1499): a run of seven or more digits, counted once the value
// is decoded and every character that is not a letter or a digit is removed, is a
// phone number. No keyword list and no date exemption: nothing is a date by its
// shape alone. The one declared date-only field is a published dated slug in a page
// path (gaConfig.redactPath); a date anywhere else is a digit run like any other.
const PHONE_DIGITS = /\d{7,}/;
// Past this length a value or path is refused before any normalization: no real
// address or campaign value is this long, and it bounds the work on hostile input.
export const MAX_CHECKED_LENGTH = 4096;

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

// Both checks run at every decode step: a reader of what is sent can decode it any
// number of times, so digits visible at one step count even when a later decode
// turns an escape into a letter (415-555-%5550 becomes 415-555-U50).
function hasAddress(value: string): boolean {
  // NFKC folds look-alikes such as a fullwidth or small at sign.
  return normalizeForDetection(value).includes('@');
}

// Separators are removed before and after normalization: NFKC turns some symbols
// into letters (the trade mark sign becomes TM), which would split a digit run.
const digitsAndLetters = (v: string): string => v.replace(INVISIBLE_IN_NUMBERS, '').replace(NOT_LETTER_OR_DIGIT, '');

export function looksLikePhone(value: string): boolean {
  if (value.length > MAX_CHECKED_LENGTH) return true;
  return PHONE_DIGITS.test(digitsAndLetters(normalizeForDetection(digitsAndLetters(value))));
}

export function carriesPersonalData(value: string): boolean {
  if (value.length > MAX_CHECKED_LENGTH) return true;
  let v = value;
  for (let step = 0; ; step += 1) {
    if (hasAddress(v) || looksLikePhone(v)) return true;
    if (!ESCAPE.test(v)) return false;
    // Still escaped at the decode limit: fail closed.
    if (step === DECODE_LIMIT) return true;
    let next: string;
    try { next = decodeURIComponent(v); } catch { return true; }
    if (next === v) return true;
    v = next;
  }
}

// The exact text that is sent, read for the phone check (master n1499, issue 298):
// every % (an escape or a stray percent sign) and every + (a space in a query value)
// is a separator, and every other character stays, an escape's hex digits included,
// because what is sent shows them (/415%555%0132, /%2255%220132).
export function emittedForCheck(sent: string): string {
  return sent.replace(/[%+]/g, ' ');
}

// Text such as a hostname or a hash, judged decoded at every step and as sent (% and +
// read as separators, so an escape cannot swallow the gap between digit groups).
export function textCarriesPersonalData(value: string): boolean {
  return carriesPersonalData(value) || looksLikePhone(emittedForCheck(value));
}
