// Long dashes (U+2013, U+2014, U+2015) are banned on every public surface. A
// page <title> or meta tag is the most visible place one can hide: search
// results, link previews and social cards quote it verbatim, and the old /proof
// title shipped one ("Dan Mercede <U+2014> Systems Architect of the Governed AI
// Operating System") that search caches kept quoting long after it changed.
// This guard covers every baked route's head block and route JSON-LD, plus the
// index.html template. tests/builtOutput.test.ts applies the same check to the
// built pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ROUTE_META, renderSeoBlock, routeJsonLdText } from '../seoMeta';
import { collectRoutes } from '../scripts/injectRouteMeta';
import { headLongDashes, jsonLongDashes } from './headLongDashes';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dash = (cp: number) => String.fromCodePoint(cp);

test('the head scanner flags a long dash in a title, a meta content, or as an entity (positive control)', () => {
  assert.deepEqual(headLongDashes(`<title>Dan Mercede ${dash(0x2014)} Proof</title>`).length, 1);
  assert.deepEqual(headLongDashes(`<meta name="description" content="a ${dash(0x2013)} b" />`).length, 1);
  assert.deepEqual(headLongDashes(`<meta property="og:title" content="a ${dash(0x2015)} b" />`).length, 1);
  assert.deepEqual(headLongDashes('<meta name="twitter:title" content="a &mdash; b" />').length, 1);
  assert.deepEqual(headLongDashes('<title>a &#8211; b</title>').length, 1);
  assert.deepEqual(headLongDashes('<meta content="a &#x2015; b" property="og:description">').length, 1);
  assert.deepEqual(jsonLongDashes(`{"headline":"a \\u2014 b"}`).length, 1);
  assert.deepEqual(jsonLongDashes(`{"headline":"a ${dash(0x2013)} b"}`).length, 1);
});

test('the head scanner passes plain hyphens and dash-free heads (negative control)', () => {
  assert.deepEqual(headLongDashes('<title>Proof: Evidence - Approach | Dan Mercede</title><meta name="description" content="2015-2020" />'), []);
  assert.deepEqual(jsonLongDashes('{"name":"Dan Mercede","jobTitle":"Operator and systems builder"}'), []);
});

test('every baked route head block and route JSON-LD carries zero long dashes', () => {
  const routes = [{ path: '/', meta: ROUTE_META['/'] }, ...collectRoutes()];
  assert.ok(routes.length > 20, `expected the full route set, got ${routes.length}`);
  const problems: string[] = [];
  for (const { path: routePath, meta } of routes) {
    for (const p of headLongDashes(renderSeoBlock(routePath, meta))) problems.push(`${routePath} head: ${p}`);
    for (const p of jsonLongDashes(routeJsonLdText(routePath, meta))) problems.push(`${routePath} JSON-LD: ${p}`);
  }
  assert.deepEqual(problems, [], `long dashes in page titles or meta:\n  ${problems.join('\n  ')}`);
});

test('the /proof title carries current positioning and no retired title', () => {
  const title = ROUTE_META['/proof'].title ?? '';
  assert.ok(title.length > 0 && title.length <= 60, `/proof title is ${title.length} chars`);
  assert.doesNotMatch(title, /Systems Architect|Governed AI Operating System|Founder/i);
});

test('the index.html template head carries zero long dashes', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.deepEqual([...headLongDashes(head), ...jsonLongDashes(head)], []);
});
