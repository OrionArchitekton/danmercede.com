import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const RETIRED_PUBLIC_PATHS = [
  'dan-mercede-founder-working-portrait.png',
  'dan-mercede-executive-authority.png',
  'dan-mercede-executive-authority.webp',
  'dan-mercede-executive-outdoor.png',
  'dan-mercede-founder-working-portait.webp',
  'header-icon - replyby.png',
  'ats-logo.png',
  'Path-of-Light-Transparant.png',
  'dan-mercede-executive-relaxed.png',
  'dan-mercede-founder-working-landscape.png',
  'dan-mercede-founder-headshot-sm.png',
  'dan-mercede-founder-headshot-sm.webp',
  'dan-mercede-founder-headshot-xs.png',
  'dan-mercede-founder-social-portrait.png',
  'dan-mercede-founder-social-landscape.png',
  'dan-mercede-founder-social.webp',
];

function walkFiles(relDir: string, exts: Set<string>): string[] {
  const dir = path.join(root, relDir);
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.join(relDir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(rel, exts));
    } else if (exts.has(path.extname(entry.name).toLowerCase())) {
      out.push(rel);
    }
  }
  return out.sort();
}

function siteTextFiles(): string[] {
  const exts = new Set(['.ts', '.tsx', '.html', '.md', '.txt', '.yaml', '.yml', '.json']);
  const singles = ['App.tsx', 'constants.ts', 'constants.guides.generated.ts', 'seoMeta.ts', 'index.html', 'entry-server.tsx'];
  const dirs = ['components', 'content', 'brand-kit', 'docs/one-sheets'];
  const files = new Set<string>(singles.filter((f) => fs.existsSync(path.join(root, f))));
  for (const d of dirs) {
    for (const f of walkFiles(d, exts)) files.add(f);
  }
  for (const f of ['public/robots.txt', 'public/llms.txt', 'public/sitemap.xml']) {
    if (fs.existsSync(path.join(root, f))) files.add(f);
  }
  return [...files].sort();
}

test('retired PII/outdoor/misspelled portraits, cross-brand logos, and legacy portrait bloat are absent from public/ and build/', () => {
  const presentPublic = RETIRED_PUBLIC_PATHS.filter((rel) => fs.existsSync(path.join(root, 'public', rel)));
  assert.deepEqual(presentPublic, [], `retired assets still in public/: ${presentPublic.join(', ')}`);

  const buildDir = path.join(root, 'build');
  if (fs.existsSync(buildDir)) {
    const presentBuild = RETIRED_PUBLIC_PATHS.filter((rel) => fs.existsSync(path.join(buildDir, rel)));
    assert.deepEqual(presentBuild, [], `retired assets still in build/ (would serve 200 instead of 404): ${presentBuild.join(', ')}`);
  }
});

test('P&L parity ($3M+ everywhere, zero $6M) and Tier-3/4 cross-brand firewall hold across site sources', () => {
  const sixMillion = /\$6\s*M\b/i;
  const crossBrandLeak = /replychatai\.com|ReplyChatAI|\bReplyBy\b|orionaimedia\.com|Orion AI Media|apexaitrading\.com|Apex Trading Systems|Apex AI Trading|pathoflifehub\.com|Path of Life Hub|engram\.orionbot\.online|danmercede\.hashnode\.dev/i;
  const aiSharePct = /(?:ai[- ]?search|llm[- ]?(?:search|visibility|share)|answer[- ]?engine|citation|share[- ]?of[- ]?model)[^.\n]{0,50}\b\d+(?:\.\d+)?%\s*(?:share|of|on|in|for|across|chatgpt|perplexity|claude|gemini|grok|citation|visibility|responses?|queries)?|\b\d+(?:\.\d+)?%[^.\n]{0,40}(?:ai[- ]?search|citation\s+share|share[- ]?of[- ]?model|on\s+(?:ChatGPT|Perplexity|Claude|Gemini|Grok)\b)/i;
  const shawnLucas = /\b(?:Shawn|Lucas)\b/i;
  // A state and a ZIP code: the site gives a name and an email address, no postal address.
  const usPostalZip = /\bCalifornia\s+9[0-6]\d{3}\b|\b(?:A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\s+\d{5}\b/;
  const tailscaleHostIp = /\b100\.(?!64\.0\.0\b)(?!127\.255\.255\b)(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/;

  const sixHits: string[] = [];
  const leakHits: string[] = [];
  const aiShareHits: string[] = [];
  const shawnLucasHits: string[] = [];
  const postalHits: string[] = [];
  const tailscaleHits: string[] = [];

  for (const rel of siteTextFiles()) {
    const raw = fs.readFileSync(path.join(root, rel), 'utf8');
    const logicalLines = rel.endsWith('.generated.ts') ? raw.split(/\\n|\r?\n/) : [raw];
    if (sixMillion.test(raw)) sixHits.push(rel);
    if (crossBrandLeak.test(raw)) leakHits.push(rel);
    if (logicalLines.some((line) => aiSharePct.test(line))) aiShareHits.push(rel);
    if (shawnLucas.test(raw)) shawnLucasHits.push(rel);
    if (tailscaleHostIp.test(raw)) tailscaleHits.push(rel);
  }

  for (const rel of [...siteTextFiles(), 'speakingData.ts', 'workshopData.ts', 'analytics/newsletterConfig.ts']) {
    if (usPostalZip.test(fs.readFileSync(path.join(root, rel), 'utf8'))) postalHits.push(rel);
  }

  assert.deepEqual(sixHits, [], `$6M P&L claim found in: ${sixHits.join(', ')}`);
  const altThreeMillionHits: string[] = [];
  for (const rel of ['App.tsx', 'constants.ts', 'speakingData.ts', 'seoMeta.ts']) {
    if (fs.existsSync(path.join(root, rel))) {
      const raw = fs.readFileSync(path.join(root, rel), 'utf8');
      if (/\(>\$3M|\$3M\/yr\b|\bmore than \$3\s*M\b/i.test(raw)) altThreeMillionHits.push(rel);
    }
  }
  assert.deepEqual(altThreeMillionHits, [], `Non-canonical $3M+ phrasing found in: ${altThreeMillionHits.join(', ')}`);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'data', 'engram.ts'), 'utf8'), /has been shut down/i);
  for (const liveDemoSlug of ['reprise', 'standing-questions', 'fork-around-find-out']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(root, 'data', `${liveDemoSlug}.ts`), 'utf8'),
      /no hosted instance|no public (?:live query|hosted sandbox)/i,
      `${liveDemoSlug} must agree with PROOF_EVIDENCE live demo claim`,
    );
  }
  assert.deepEqual(leakHits, [], `Tier-3/4 or dead-URL leak found in: ${leakHits.join(', ')}`);
  assert.deepEqual(aiShareHits, [], `Unverified AI-search share % found in: ${aiShareHits.join(', ')}`);
  assert.deepEqual(shawnLucasHits, [], `Shawn/Lucas reference found in: ${shawnLucasHits.join(', ')}`);
  assert.deepEqual(postalHits, [], `US postal address found in: ${postalHits.join(', ')}`);
  assert.deepEqual(tailscaleHits, [], `Raw Tailscale 100.x host IP found in: ${tailscaleHits.join(', ')}`);
});
