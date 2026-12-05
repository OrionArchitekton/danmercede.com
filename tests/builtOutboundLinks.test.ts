import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carriesPersonalData } from '../analytics/personalData';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = path.join(root, 'build');

/**
 * Reads the BUILT output (runs after `npm run build`, with test:built).
 *
 * Issue 283, PR 286 cycle 2: GA's automatic outbound-click event sends the clicked
 * link's address as link_url, and page code has no hook to rewrite that parameter.
 * Every link on the site is authored here, so the guarantee is made where the links
 * are made: no web link in any built page carries a path segment or query value
 * that the shared personal-data detector flags. mailto: links name the site's own
 * published contact address, not a visitor's, and are not web links.
 */

function htmlFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return htmlFiles(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

const decodeEntities = (v: string) => v.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

test('no web link in any built page carries a value the personal-data detector flags', () => {
  assert.ok(fs.existsSync(buildDir), 'build/ is missing: run npm run build first');
  const pages = htmlFiles(buildDir);
  assert.ok(pages.length > 200, `expected the per-route pages, found ${pages.length}`);
  let links = 0;
  const flagged: string[] = [];
  for (const page of pages) {
    const html = fs.readFileSync(page, 'utf8');
    for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)) {
      const href = decodeEntities(m[1]);
      let url: URL;
      try { url = new URL(href, 'https://www.danmercede.com/'); } catch { continue; }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
      links += 1;
      const parts = [...url.pathname.split('/').filter(Boolean), ...[...url.searchParams.values()]];
      for (const part of parts) {
        if (carriesPersonalData(part)) flagged.push(`${path.relative(buildDir, page)}: ${href} (${part})`);
      }
    }
  }
  assert.ok(links > 1000, `expected the site's links, found ${links}`);
  assert.deepEqual([...new Set(flagged)], [], 'links that would send a personal-looking value to GA as link_url');
});
