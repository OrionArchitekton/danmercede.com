import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { redactUrlForAnalytics } from '../analytics/gaConfig';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = path.join(root, 'build');

// Issue 283 redesign, regression guard on the BUILT output (runs with test:built):
// the analytics redactor must leave every page the site publishes, and every
// campaign tag the site itself puts on its links, exactly as it is.

function htmlFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return htmlFiles(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

test('every URL in the built sitemap comes through the redactor unchanged', () => {
  const xml = fs.readFileSync(path.join(buildDir, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 200, `expected every published page, found ${locs.length}`);
  const changed = locs.filter((loc) => redactUrlForAnalytics(loc) !== loc);
  assert.deepEqual(changed, []);
});

test("the site's own utm values come through the redactor unchanged", () => {
  const seen = new Set<string>();
  for (const page of htmlFiles(buildDir)) {
    for (const m of fs.readFileSync(page, 'utf8').matchAll(/href="([^"]*utm_[^"]*)"/g)) seen.add(m[1].replace(/&amp;/g, '&'));
  }
  assert.ok(seen.size > 3, `expected the site's tagged links, found ${seen.size}`);
  for (const href of seen) {
    const url = new URL(href, 'https://www.danmercede.com/');
    const utm = [...url.searchParams].filter(([k]) => k.startsWith('utm_'));
    const kept = [...new URL(redactUrlForAnalytics(url.href)).searchParams].filter(([k]) => k.startsWith('utm_'));
    assert.deepEqual(kept, utm, href);
  }
});
