import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  renderCoreMetaIndexBundle,
  renderNotesIndexBundle,
} from '../scripts/compileMetaIndex';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('committed constants.meta.generated.ts and constants.notes.index.ts match fresh compileMetaIndex output byte-for-byte', () => {
  const freshMeta = renderCoreMetaIndexBundle();
  const committedMeta = fs.readFileSync(path.join(root, 'constants.meta.generated.ts'), 'utf8');
  assert.equal(
    committedMeta,
    freshMeta,
    'constants.meta.generated.ts is stale; run `npm run compile:meta` and commit the result.',
  );

  const freshNotesIndex = renderNotesIndexBundle();
  const committedNotesIndex = fs.readFileSync(path.join(root, 'constants.notes.index.ts'), 'utf8');
  assert.equal(
    committedNotesIndex,
    freshNotesIndex,
    'constants.notes.index.ts is stale; run `npm run compile:meta` and commit the result.',
  );
});

test('substrate-sync workflow and hub release allowlist cover constants.meta.generated.ts', () => {
  const syncWorkflow = fs.readFileSync(
    path.join(root, '.github', 'workflows', 'substrate-sync.yml'),
    'utf8',
  );
  assert.match(syncWorkflow, /npm run compile:meta/);
  assert.match(syncWorkflow, /constants\.meta\.generated\.ts/);

  const hubRelease = fs.readFileSync(
    path.join(root, 'scripts', 'newsletterHubRelease.ts'),
    'utf8',
  );
  assert.match(hubRelease, /constants\.meta\.generated\.ts/);
});
