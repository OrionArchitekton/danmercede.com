// Browser-safe proof case integrity, evidence classification, and CTA helpers.
// Keeps the canonical hash payload definition in lockstep with scripts/compileCases.mjs
// (verified by tests/proofCaseHashGate.test.ts) without importing Node built-ins.

export const PROOF_CASE_EVIDENCE_CLASSES = [
  'Internal AI operational outcome',
  'Demonstration / benchmark',
  'Commercial operations outcome',
  'External engineering engagement',
  'External client outcome',
] as const;

export type ProofCaseEvidenceClass = (typeof PROOF_CASE_EVIDENCE_CLASSES)[number];

export const PROOF_CASE_EVIDENCE_META: Record<
  ProofCaseEvidenceClass,
  { shortLabel: string; scopeNote: string }
> = {
  'Internal AI operational outcome': {
    shortLabel: 'Internal AI operational outcome',
    scopeNote:
      'Internal AI operational outcome: built and operated on my own systems, not an external client engagement.',
  },
  'Demonstration / benchmark': {
    shortLabel: 'Demonstration / benchmark',
    scopeNote:
      'Demonstration / benchmark: public build and reproducible benchmark, not an external client engagement.',
  },
  'Commercial operations outcome': {
    shortLabel: 'Commercial operations outcome',
    scopeNote:
      'Commercial operations outcome: measured operational result from an employer role, distinct from consulting client engagements.',
  },
  'External engineering engagement': {
    shortLabel: 'External engineering engagement',
    scopeNote:
      'External engineering engagement: shipped engineering contribution outside my own estate.',
  },
  'External client outcome': {
    shortLabel: 'External client outcome',
    scopeNote:
      'External client outcome: verified paying-client result with written owner approval.',
  },
};

export const PROOF_CASE_SHA256_RE = /^[0-9a-f]{64}$/;

export interface ProofCaseHashFields {
  title: string;
  slug: string;
  date: string;
  modified?: string;
  category: string;
  evidenceClass: ProofCaseEvidenceClass;
  description: string;
  lead: string;
  youtube?: string;
  image?: string;
  imageAlt?: string;
  sourceRepo?: string;
  sourceRepoLabel?: string;
  body: string;
}

// Canonical LF-normalized JSON payload over every visible and metadata case field,
// excluding `reviewed` and `reviewedSha256` so adding Dan's review stamp does not
// alter the digest. Must stay byte-identical to canonicalCasePayload in
// scripts/compileCases.mjs.
export function canonicalCaseHashPayload(entry: ProofCaseHashFields): string {
  return JSON.stringify([
    entry.title,
    entry.slug,
    entry.date,
    entry.modified ?? null,
    entry.category,
    entry.evidenceClass,
    entry.description,
    entry.lead,
    entry.youtube ?? null,
    entry.image ?? null,
    entry.imageAlt ?? null,
    entry.sourceRepo ?? null,
    entry.sourceRepoLabel ?? null,
    entry.body.replace(/\r\n/g, '\n'),
  ]);
}

// Pure-TypeScript FIPS 180-4 SHA-256 over UTF-8 bytes so canonical case digests
// work identically in Node, jsdom, SSR, and browsers (including non-secure contexts
// where `crypto.subtle` is absent) with zero runtime dependencies. Verified bit-for-bit
// against `node:crypto` in tests/proofCaseHashGate.test.ts.
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

export function sha256Utf8Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

export function computeCaseSha256(entry: ProofCaseHashFields): string {
  return sha256Utf8Hex(canonicalCaseHashPayload(entry));
}

export function isValidEvidenceClass(value: unknown): value is ProofCaseEvidenceClass {
  return (
    typeof value === 'string' &&
    (PROOF_CASE_EVIDENCE_CLASSES as readonly string[]).includes(value)
  );
}

export function isValidReviewSha256(value: unknown): value is string {
  return typeof value === 'string' && PROOF_CASE_SHA256_RE.test(value);
}

export function evidenceClassScopeNote(cls: ProofCaseEvidenceClass): string {
  return PROOF_CASE_EVIDENCE_META[cls].scopeNote;
}
