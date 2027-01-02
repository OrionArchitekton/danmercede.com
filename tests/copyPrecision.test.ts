import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CASE_STUDIES } from '../constants';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

/**
 * 2026-09-29 site audit, claim precision:
 * - 3D: describe which controls a reference pattern supports, never imply the
 *   mechanism itself makes a system compliant.
 * - Legal: distinguish site content from separately licensed open-source software.
 * - Scaffolding: remove the unused AI Studio API-key defines.
 */

// The library ships the skill, not the hook that would block a write.
test('the orion-skills page does not promise a lock', async () => {
  const { default: page } = await import('../data/orion-skills');
  const text = JSON.stringify(page);
  const words = 'Declares and self-audits write scope. A habit, not a lock: the blocking hook is not included. For infra';
  assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /blocks out-of-scope writes/i, 'nothing in the library blocks a write');
});

test('reference architectures never claim to enforce or guarantee compliance', () => {
  assert.ok(CASE_STUDIES.length > 0);
  for (const study of CASE_STUDIES) {
    const text = [study.description, ...study.enforcementPoints, ...study.commercialMapping].join('\n');
    assert.doesNotMatch(text, /compliance enforcement|compliance requirements|guarantee/i, `${study.slug}: compliance overclaim`);
    if (/SOC 2|SOX|HIPAA|FDA/.test(text)) {
      assert.match(study.description, /does not by itself/i, `${study.slug}: a regulation named must carry its scope limit`);
    }
  }
});

// The gateway sees network calls through three programs and files in three places. The page must
// say so, because everything else can still get an ALLOW.
test('the Fork Around & Find Out page names the limits of its measurement', async () => {
  const { default: page } = await import('../data/fork-around-find-out');
  const text = JSON.stringify(page);
  for (const words of [
    'It then measures the blast radius it can see: files created, modified, and deleted, network egress, and whether',
    'If the run returns no reading, the action is blocked. Known limit: it sees network calls only through curl, wget, and nc, and files only in the workspace, /etc, and /var/tmp. Anything else goes unseen and can still get an ALLOW, so do not use this prototype as your only protection.',
    'guessing intent. Without a Daytona key, the demo mode reads the command text instead.',
  ]) assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /exact blast radius|never guessed/i, 'the measurement is neither exact nor complete');
});

test('the legal notice separates site content from open-source licenses', () => {
  const app = read('App.tsx');
  const legal = app.slice(app.indexOf('const LegalPage'), app.indexOf('const PrivacyPage'));
  assert.match(legal, /licensed separately/i);
  assert.match(legal, /own repository/i);
  assert.doesNotMatch(legal, /All systems, methodologies/, 'the old blanket IP clause contradicted the MIT licenses');
});

// Without a key the tool returns the same sample verdict for every claim that has a source.
test('the algorithm.reviews page says what a run without a key shows', async () => {
  const { default: page } = await import('../data/algorithm-reviews');
  const text = JSON.stringify(page);
  const words = 'Without a key it only shows the flow: the verdict is a fixed sample, not a check. For a real check, copy .env.example to .env.local and add a model key.';
  assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /works keyless/i, 'a sample verdict is not a check');
});

test('the unused AI Studio API-key defines are gone', () => {
  assert.doesNotMatch(read('vite.config.ts'), /GEMINI_API_KEY|process\.env\.API_KEY/);
});

// Only the ledger is one sqlite file. Someone who saves nothing else loses the receipt
// originals, the invoice PDFs and the reports.
test('the localfiscal page says which files belong in a backup', async () => {
  const { default: page } = await import('../data/localfiscal');
  const text = JSON.stringify(page);
  for (const words of [
    'and produce signed reports: everything stays on your machine.',
    'Everything stays on your machine. Your ledger is one sqlite file; receipt originals, invoice PDFs and reports are separate files, so back up all of them. Optional local Ollama vision',
  ]) assert.ok(text.includes(words), `missing on the page: ${words}`);
  assert.doesNotMatch(text, /(everything|all)[^.]{0,40} in (a|your|one)[^.]{0,20} sqlite file/i, 'not everything is in the ledger file');
  // Optional vision sends the receipt image to the address the user enters; it can be another computer.
  assert.doesNotMatch(text, /(data never|nothing) leaves/i, 'no promise for the optional vision');
});
