import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CONTACT_EMAIL, RESOURCES, RESUME_PDF_PATH, proofGroupFor } from '../constants';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = path.join(root, 'docs/one-sheets/dan-mercede-resume.html');
const pdfPath = path.join(root, 'public/assets/Dan_Mercede_Resume.pdf');

const FORBIDDEN_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: 'US phone number PII', re: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/ },
  { label: 'personal Gmail PII', re: /[A-Za-z0-9._%+-]+@gmail\.com\b/i },
  { label: 'California postal ZIP PII', re: /\b(?:CA|California)\s+9[0-6]\d{3}\b/i },
  { label: 'US state and ZIP code', re: /\b(?:A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\s+\d{5}\b/ },
  { label: 'non-canonical $6M P&L', re: /\$6\s*M\b/i },
  { label: 'unverified 50+ direct reports', re: /\b50\+\s*(?:direct\s+reports|team|staff|employees)\b|\b50\+\b/i },
  { label: 'incorrect School of Business degree wording', re: /School\s+of\s+Business/i },
  { label: 'undelivered Day of Data citation', re: /Day\s+of\s+Data/i },
  {
    label: 'UiPath winner/prize/finale overclaim',
    re: /AgentHack[^.\n]{0,120}\b(?:winner|won\s+(?:first|1st|a\s+prize|the\s+prize|award)|presented\s+at\s+the\s+finale|live\s+finale\s+presenter)\b/i,
  },
  { label: 'wrong PyPI failclosed attribution', re: /pypi\.org\/project\/failclosed/i },
  // The place belongs to the General Manager job only: the bullet names it, not the heading.
  { label: 'place in the 24 Hour Fitness heading', re: /24 Hour Fitness \(/i },
  { label: 'direct Apple employment phrasing', re: /\b(?:at|for)\s+Apple\b/i },
  { label: 'direct Diageo employment phrasing', re: /field\s+sales\s+at\s+Diageo|\bat\s+Diageo\b/i },
  { label: 'wrong club city Carlsbad', re: /\bCarlsbad\b/i },
  // Give the dates of the earlier work, never a total.
  { label: 'total of years in sales and finance', re: /\bfifteen\s+years\b|\b15\+?\s+years\b|\byears\s+prior\b/i },
  { label: 'engineering-only role targets', re: /Forward-Deployed/i },
  // The service is an offer: "designed and offer", never "deliver", in any one sentence.
  {
    label: 'service described as delivered work',
    re: /\bdeliver(?:s|ed)?\b[^.!?]*\b(?:engagements?|Readiness\s+Scans?|implementation\s+sprints?)\b/i,
  },
  // A version number goes out of date with the next release; names and counts are enough.
  { label: 'package version number', re: /\bv?\d+\.\d+\.\d+\b/ },
  { label: 'Unicode long dash (U+2013/2014/2015)', re: /[\u2013\u2014\u2015]/ },
];

const REQUIRED_FACTS = [
  'Dan Mercede',
  CONTACT_EMAIL,
  '$3M+',
  "Queen's University",
  '24 Hour Fitness',
  'General Manager of the Escondido club',
  'Mosaic Sales Solutions',
  'Diageo',
  '2006-2009',
  '2011-2014',
  'EleutherAI/lm-evaluation-harness#3916',
  'truera/trulens#2536',
  'punkpeye/fastmcp#275',
  'Arize-ai/openinference#3238',
  'schemafit',
  'mcp-context-budget',
  'orion-handoff',
  'orion-browser-oss',
  'agent-demo-video',
  'failclosed',
  // Counted at the source on 2026-12-22: PyPI, npm, failclosed's CI run, the live sitemap.
  '7 Dan-owned registry packages',
  '6 PyPI packages',
  'more than 200 tests',
  '24 documented public engineering builds and 30+ technical guides',
  'NODES 2026',
  'OpsWorld 2027',
  'UiPath AgentHack 2026',
  '31 finalists from 203 judged submissions',
  'no finale presentation or prize',
];

function extractPdfTitle(pdfLatin1: string): string {
  const m = pdfLatin1.match(/\/Title\s*(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f]+>)/);
  assert.ok(m, 'expected a /Title entry in the PDF info dictionary');
  const raw = m[1];
  return raw.startsWith('<')
    ? Buffer.from(raw.slice(1, -1), 'hex').swap16().toString('utf16le').replace(/^\uFEFF/, '')
    : raw.slice(1, -1).replace(/\\(.)/g, '$1');
}

function countPdfPages(pdfLatin1: string): number {
  const pageMatches = pdfLatin1.match(/\/Type\s*\/Page\b(?!s)/g) ?? [];
  return pageMatches.length;
}

function extractPdfTextIfAvailable(): string | null {
  const res = spawnSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8' });
  if (res.error || res.status !== 0) return null;
  return res.stdout;
}

test('Dan_Mercede_Resume.pdf is registered in RESOURCES and served cleanly', () => {
  assert.equal(RESUME_PDF_PATH, '/assets/Dan_Mercede_Resume.pdf');
  const resource = RESOURCES.find((r) => r.filePath === RESUME_PDF_PATH);
  assert.ok(resource, 'RESOURCES must include Dan_Mercede_Resume.pdf');
  assert.equal(resource.fileName, 'Dan_Mercede_Resume.pdf');
  assert.equal(resource.gated, false);
  assert.equal(proofGroupFor(resource), 'commercial');
  assert.ok(fs.existsSync(htmlPath), 'resume HTML source must exist');
  assert.ok(fs.existsSync(pdfPath), 'rendered resume PDF must exist');
});

// Headline of 2026-12-22. The summary starts with the operator work; engineering is the evidence below it.
test('the resume leads with the operator headline and the operator work', () => {
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(
    html.includes('<div class="role-line">Operator &amp; Systems Builder | AI Adoption, Implementation &amp; Business Operations</div>'),
    'the headline is the current one',
  );
  const summary = html.slice(html.indexOf('<h2>Summary</h2>'), html.indexOf('</section>', html.indexOf('<h2>Summary</h2>')));
  const operator = summary.indexOf('General Manager at 24 Hour Fitness');
  const engineering = summary.indexOf('engineering');
  assert.ok(operator > 0 && operator < engineering, 'the summary names the operator work before the engineering');
  const headings = [...html.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1]);
  assert.deepEqual(
    headings.slice(0, 3),
    ['Summary', 'Experience', 'Verified Open-Source Contributions &amp; Published Packages'],
    'experience comes before the open-source evidence',
  );
  const pdfText = extractPdfTextIfAvailable();
  if (pdfText !== null) {
    assert.match(
      pdfText.replace(/\s+/g, ' '),
      /Operator & Systems Builder \| AI Adoption, Implementation & Business Operations/i,
      'the PDF carries the headline',
    );
  }
});

test('Dan_Mercede_Resume.pdf is a valid 1-page PDF with clean metadata title', () => {
  const buf = fs.readFileSync(pdfPath);
  assert.equal(buf.subarray(0, 5).toString('ascii'), '%PDF-', 'file must have valid PDF header');
  const latin1 = buf.toString('latin1');
  assert.equal(extractPdfTitle(latin1), 'Dan Mercede, Resume');
  assert.equal(countPdfPages(latin1), 1, 'public candidate resume PDF must stay exactly 1 page');

  const info = spawnSync('pdfinfo', [pdfPath], { encoding: 'utf8' });
  if (!info.error && info.status === 0) {
    assert.match(info.stdout, /^Pages:\s+1$/m, 'pdfinfo must report exactly 1 page');
    assert.match(info.stdout, /^Page size:\s+612\s+x\s+792\s+pts/m, 'pdfinfo must report US Letter size');
  }
});

test('resume HTML source and rendered PDF text carry all verified facts and zero PII or banned claims', () => {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const htmlText = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&eacute;/g, 'e')
    .replace(/&middot;/g, ' ')
    .replace(/\s+/g, ' ');

  const surfaces: Array<[string, string]> = [['resume HTML source', htmlText]];
  const pdfText = extractPdfTextIfAvailable();
  if (pdfText !== null) {
    assert.ok(pdfText.trim().length > 500, 'pdftotext must extract ATS-readable resume text');
    surfaces.push(['rendered PDF text (pdftotext)', pdfText.replace(/\s+/g, ' ')]);
  }

  for (const [label, text] of surfaces) {
    for (const fact of REQUIRED_FACTS) {
      assert.ok(text.includes(fact), `${label} is missing verified fact: ${fact}`);
    }
    for (const { label: rule, re } of FORBIDDEN_PATTERNS) {
      assert.doesNotMatch(text, re, `${label} violated fail-closed rule (${rule})`);
    }
  }
});
