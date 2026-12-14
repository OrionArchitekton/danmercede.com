// Punycode (RFC 3492) label decoding for the Cloudflare beacon's host check (issue 300).
//
// The URL parser writes a hostname that holds non-ASCII characters as Punycode
// (xn--...), so digits written in another script reach the detector as letters. The
// browser has no API that turns them back, so this file decodes them. Strict by
// design: any label that does not decode cleanly, or that decodes to plain ASCII
// (a real Punycode label always holds a non-ASCII character), is null, and the
// caller refuses the host (fail closed).

const BASE = 36;
const TMIN = 1;
const TMAX = 26;
const SKEW = 38;
const DAMP = 700;
const INITIAL_BIAS = 72;
const INITIAL_N = 128;
const MAX_INT = 0x7fffffff;
const MAX_CODE_POINT = 0x10ffff;
// A DNS label is at most 63 characters; anything longer is refused before decoding.
const MAX_LABEL_LENGTH = 63;
const ACE_PREFIX = /^xn--/i;

function digitValue(code: number): number {
  if (code >= 0x30 && code <= 0x39) return code - 22; // 0-9 => 26-35
  if (code >= 0x41 && code <= 0x5a) return code - 0x41; // A-Z => 0-25
  if (code >= 0x61 && code <= 0x7a) return code - 0x61; // a-z => 0-25
  return -1;
}

function adapt(delta: number, numPoints: number, firstTime: boolean): number {
  let d = firstTime ? Math.floor(delta / DAMP) : delta >> 1;
  d += Math.floor(d / numPoints);
  let k = 0;
  while (d > ((BASE - TMIN) * TMAX) >> 1) {
    d = Math.floor(d / (BASE - TMIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - TMIN + 1) * d) / (d + SKEW));
}

// The Punycode part of a label (after xn--) decoded to text, or null when it does not
// decode.
export function decodePunycode(input: string): string | null {
  if (input.length === 0 || input.length > MAX_LABEL_LENGTH) return null;
  const output: number[] = [];
  const delimiter = input.lastIndexOf('-');
  for (let j = 0; j < Math.max(delimiter, 0); j += 1) {
    const code = input.charCodeAt(j);
    if (code >= 0x80) return null;
    output.push(code);
  }
  let n = INITIAL_N;
  let i = 0;
  let bias = INITIAL_BIAS;
  for (let index = delimiter > 0 ? delimiter + 1 : 0; index < input.length;) {
    const oldi = i;
    let w = 1;
    for (let k = BASE; ; k += BASE) {
      if (index >= input.length) return null;
      const digit = digitValue(input.charCodeAt(index));
      index += 1;
      if (digit < 0 || digit > Math.floor((MAX_INT - i) / w)) return null;
      i += digit * w;
      const t = k <= bias ? TMIN : (k >= bias + TMAX ? TMAX : k - bias);
      if (digit < t) break;
      if (w > Math.floor(MAX_INT / (BASE - t))) return null;
      w *= BASE - t;
    }
    const length = output.length + 1;
    bias = adapt(i - oldi, length, oldi === 0);
    if (Math.floor(i / length) > MAX_INT - n) return null;
    n += Math.floor(i / length);
    i %= length;
    if (n > MAX_CODE_POINT || (n >= 0xd800 && n <= 0xdfff)) return null;
    output.splice(i, 0, n);
    i += 1;
  }
  return String.fromCodePoint(...output);
}

// A hostname with every xn-- label decoded; other labels are kept as written. Null
// when any xn-- label does not decode, or decodes to nothing but ASCII.
export function hostnameAsUnicode(hostname: string): string | null {
  const labels = hostname.split('.');
  const out: string[] = [];
  for (const label of labels) {
    if (!ACE_PREFIX.test(label)) {
      out.push(label);
      continue;
    }
    const decoded = decodePunycode(label.slice(4));
    if (decoded === null || !/[^\x00-\x7f]/.test(decoded)) return null;
    out.push(decoded);
  }
  return out.join('.');
}
