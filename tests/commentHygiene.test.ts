import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// This repository is public. A comment says what the code does and why; who decided it,
// and in which internal message, belongs in the private work records.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE = /\.(ts|tsx|mjs|js|css|html)$/;
const FOLDERS = ['.', 'analytics', 'components', 'components/monograph', 'data', 'docs/one-sheets', 'scripts', 'tests', 'tokens'];
const REMARKS = [
  /TODO\(Dan/,
  /\(Dan\)/,
  /\bDan(?:'s)?,? \(?(?:n\d|20\d\d-)/,
  /\bDan(?:'s)? (?:decision|decided|settled|confirms|confirmed|sets|approved|reads each)\b/,
  /\bowner decision\b/i,
];

test('no comment in the public code says who decided something', () => {
  const files = FOLDERS.flatMap((dir) =>
    fs.readdirSync(path.join(root, dir), { withFileTypes: true })
      .filter((e) => e.isFile() && CODE.test(e.name) && !e.name.includes('.generated.'))
      .map((e) => path.join(dir, e.name)));
  assert.ok(files.length > 150, `expected the code files, found ${files.length}`);
  const found = files.flatMap((file) =>
    fs.readFileSync(path.join(root, file), 'utf8').split('\n')
      .flatMap((line, i) => (REMARKS.some((r) => r.test(line)) ? [`${file}:${i + 1}: ${line.trim()}`] : [])));
  assert.deepEqual(found, []);
});
