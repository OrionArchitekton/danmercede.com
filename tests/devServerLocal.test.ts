import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// A Vite development server that is open to the network can hand out files of
// the computer it runs on (CVE-2026-140097, fixed in 6.4.6). The built site is
// not affected. To see a page on a phone, build it and serve the built files.
const read = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('the development server listens on this computer only', () => {
  const dev: string = JSON.parse(read('package.json')).scripts.dev;
  assert.match(dev, /^vite\b/);
  assert.doesNotMatch(dev, /--host/);

  const server = /\n\s*server: \{([^}]*)\}/.exec(read('vite.config.ts'));
  assert.ok(server, 'vite.config.ts has a server block');
  assert.match(server[1], /host: '127\.0\.0\.1'/);
  assert.doesNotMatch(server[1], /allowedHosts/);
});

test('the installed Vite has the fix for CVE-2026-140097', () => {
  const packages: Record<string, { version?: string }> = JSON.parse(read('package-lock.json')).packages;
  const versions = Object.entries(packages)
    .filter(([name]) => /(^|\/)node_modules\/vite$/.test(name))
    .map(([, entry]) => entry.version ?? '');
  assert.ok(versions.length > 0, 'Vite is in the lock file');
  for (const version of versions) {
    const [major, minor, patch] = version.split('.').map(Number);
    assert.ok(major === 6 && (minor > 4 || (minor === 4 && patch >= 6)), `vite ${version}`);
  }
});
