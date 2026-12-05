// One detector for personal data in a value bound for Google Analytics: a campaign
// tag in page_view and GA's automatic events (gaConfig.redactUrlForAnalytics), and
// a link label in cta_click (ctaClick). A value is checked at every decode step, so
// a percent-encoded or repeatedly encoded address or number is caught. A value still
// changing at the decode limit, or one that fails to decode, is treated as carrying
// personal data (fail closed). A stray % that is not an escape is ordinary text.

const DECODE_LIMIT = 6;
// A phone number: seven or more digits once spaces, dots, dashes, parentheses and a
// leading plus are removed (555-0100, (555) 010-0199, +1 555.010.0199).
const PHONE_SEPARATORS = /[\s.\-()+]/g;
const PHONE_DIGITS = /\d{7,}/;

function looksPersonal(value: string): boolean {
  // NFKC folds look-alikes such as a fullwidth at sign or fullwidth digits.
  const v = value.normalize('NFKC');
  return v.includes('@') || PHONE_DIGITS.test(v.replace(PHONE_SEPARATORS, ''));
}

export function carriesPersonalData(value: string): boolean {
  let v = value;
  for (let i = 0; i < DECODE_LIMIT; i += 1) {
    if (looksPersonal(v)) return true;
    if (!/%[0-9a-f]{2}/i.test(v)) return false;
    let next: string;
    try { next = decodeURIComponent(v); } catch { return true; }
    if (next === v) return false;
    v = next;
  }
  return true;
}
