import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

// This repo is PUBLIC. The brand-kit is vendored from the private
// orion-web-registry, whose copy carries a cross-brand denylist and the
// browser-isolation profile map. Those stay private: they would tie this
// brand to unrelated brands. The denylist below is stored only as SHA-256
// digests of lowercased phrases, so this guard never republishes the terms.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kitDir = path.join(root, 'brand-kit');

const PRIVATE_PHRASE_SHA256 = new Set([
  'c70f3efaa089376e6f76d0e8abfe567eb71a39890efbf282bd0c008d0a2a1b5f',
  '8d3d8d7d9d8f79f80b0f09e65e2d18a6805a1bb28541cc06f834d35b265bcab8',
  '7aeaa6e84de649e84d2c34a1201473b571d7148e13d1050caa33af5338db98b0',
  'ff9ca0e4bbfe0fa466c687ae30e13f200fb375ce9dae5deeef5f837bf4222e91',
  'cff496ee59cb0c05321fe58a35c0cd405114b7f1300fd05556a771dae30c54d9',
  'b2720e7e2b0e0b10275399f937f4e103c1a69b577d1fffc33c9b775032466357',
  'a57fe3235281844215ddf5b200f3fbc6427aeb2ae952f447f3a3299a10a16d14',
  'cc87ea19bbc06881d4c26f0bc968024a6e9ae700afa429895f04606cd943bb98'
]);

const PRIVATE_KEYS = new Set([
  'forbidden_cross_brand_terms',
  'browser_isolation',
  'profile_id',
  'forbid_shared_profile_with'
]);

const TEXT_EXT = new Set([
  '.ts', '.tsx', '.mts', '.js', '.mjs', '.cjs', '.json', '.md', '.yaml', '.yml',
  '.html', '.svg', '.txt', '.xml', '.css', '.py', '.toml'
]);

const MAX_NGRAM = 3;

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function privatePhraseHits(text: string): number {
  const tokens = (text.toLowerCase().match(/[a-z0-9][a-z0-9.+]*/g) ?? []).map((t) => t.replace(/\.+$/, ''));
  let hits = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    let phrase = '';
    for (let n = 0; n < MAX_NGRAM && i + n < tokens.length; n += 1) {
      phrase = n === 0 ? tokens[i] : `${phrase} ${tokens[i + n]}`;
      if (PRIVATE_PHRASE_SHA256.has(sha256(phrase))) hits += 1;
    }
  }
  return hits;
}

function collectKeys(node: unknown, out: string[]): void {
  if (Array.isArray(node)) {
    for (const item of node) collectKeys(item, out);
  } else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      out.push(key);
      collectKeys(value, out);
    }
  }
}

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

test('phrase guard detects a digest-listed phrase (self-check)', () => {
  // A synthetic phrase whose digest is NOT in the list must not match, and
  // the matcher must count every n-gram whose digest is listed.
  assert.equal(privatePhraseHits('governed production workflows'), 0);
  const probe = 'zz probe phrase';
  PRIVATE_PHRASE_SHA256.add(sha256(probe));
  try {
    assert.equal(privatePhraseHits('Intro. ZZ Probe Phrase. Outro'), 1);
  } finally {
    PRIVATE_PHRASE_SHA256.delete(sha256(probe));
  }
});

test('brand-kit YAML and JSON carry no private cross-brand or browser-profile keys', () => {
  for (const file of listFiles(kitDir)) {
    const ext = path.extname(file);
    if (!['.yaml', '.yml', '.json'].includes(ext)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    const doc = ext === '.json' ? JSON.parse(raw) : yaml.load(raw);
    const keys: string[] = [];
    collectKeys(doc, keys);
    const leaked = keys.filter((k) => PRIVATE_KEYS.has(k));
    assert.deepEqual(leaked, [], `private key(s) in public ${path.relative(root, file)}: ${leaked.join(', ')}`);
  }
});

test('no tracked text file contains a private cross-brand phrase', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter((rel) => rel && TEXT_EXT.has(path.extname(rel).toLowerCase()));
  assert.ok(tracked.length > 50, `expected the tracked tree, got ${tracked.length} files`);
  const offenders: string[] = [];
  for (const rel of tracked) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) continue;
    if (privatePhraseHits(fs.readFileSync(full, 'utf8')) > 0) offenders.push(rel);
  }
  assert.deepEqual(offenders, [], `private cross-brand phrase(s) found in: ${offenders.join(', ')}`);
});
