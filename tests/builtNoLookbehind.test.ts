import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = path.join(root, 'build');

// PR 286 cycle 3 (HIGH): Safari before 16.4 throws on regex lookbehind, so no built
// JavaScript may contain one (a literal, or a RegExp built from a string). Reads
// build/, so it runs with test:built after `npm run build`.
function jsFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return jsFiles(p);
    return e.name.endsWith('.js') ? [p] : [];
  });
}

test('no built JavaScript contains regex lookbehind', () => {
  assert.ok(fs.existsSync(buildDir), 'build/ is missing: run npm run build first');
  const files = jsFiles(buildDir);
  assert.ok(files.length > 10, `expected the built chunks, found ${files.length}`);
  const hits = files.filter((f) => /\(\?<[=!]/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(buildDir, f));
  assert.deepEqual(hits, []);
});
