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

export async function computeCaseSha256(entry: ProofCaseHashFields): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalCaseHashPayload(entry));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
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
