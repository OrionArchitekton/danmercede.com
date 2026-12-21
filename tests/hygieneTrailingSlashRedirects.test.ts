import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTE_META, SITE_ORIGIN, renderSeoBlock } from '../seoMeta';
import { collectRoutes } from '../scripts/injectRouteMeta';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

type VercelRedirect = {
  source: string;
  destination: string;
  permanent?: boolean;
  statusCode?: number;
  has?: unknown[];
  missing?: unknown[];
};

const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
  trailingSlash?: boolean;
  redirects: VercelRedirect[];
};

// Minimal Vercel path-only redirect simulator for unconditional rules (no host/header/query `has`).
function matchPathRedirect(redirects: VercelRedirect[], requestPath: string): { destination: string; statusCode?: number; permanent?: boolean } | null {
  for (const rule of redirects) {
    if (rule.has || rule.missing) continue;
    const paramNames: string[] = [];
    const regexStr = rule.source.replace(/:([A-Za-z0-9_]+)/g, (_, name: string) => {
      paramNames.push(name);
      return '([^/]+)';
    });
    const m = new RegExp(`^${regexStr}$`).exec(requestPath);
    if (!m) continue;
    let destination = rule.destination;
    paramNames.forEach((name, idx) => {
      destination = destination.replace(`:${name}`, m[idx + 1]);
    });
    return { destination, statusCode: rule.statusCode, permanent: rule.permanent };
  }
  return null;
}

test('vercel.json normalizes trailing slashes with 301s consistent with every route canonical and without loops', () => {
  assert.equal(
    config.trailingSlash,
    undefined,
    'do not set top-level trailingSlash (would loop /works/<slug>/ canonicals)',
  );

  for (const rule of config.redirects) {
    assert.ok(
      !(rule.permanent !== undefined && rule.statusCode !== undefined),
      `redirect ${rule.source} must not set both permanent and statusCode`,
    );
  }

  // Root stays unredirected.
  assert.equal(matchPathRedirect(config.redirects, '/'), null, 'root / must not redirect');

  const routes = collectRoutes();
  assert.ok(routes.length > 200, 'expected full route set');

  for (const { path: routePath, meta } of routes) {
    const seo = renderSeoBlock(routePath, meta);
    const canonicalMatch = seo.match(/<link rel="canonical" href="([^"]+)" \/>/);
    // An unlisted page (PR 314, e.g. /roles) claims no canonical on purpose; its
    // own path is the one the trailing-slash rule must normalize to.
    if (meta.noindex) assert.equal(canonicalMatch, null, `unlisted ${routePath} must not claim a canonical`);
    else assert.ok(canonicalMatch, `missing canonical for ${routePath}`);
    const canonicalPath = canonicalMatch ? new URL(canonicalMatch[1]).pathname : routePath;
    if (canonicalMatch) assert.equal(canonicalMatch[1], `${SITE_ORIGIN}${canonicalPath}`);

    // The canonical path itself must NEVER trigger a path redirect (no loops).
    assert.equal(
      matchPathRedirect(config.redirects, canonicalPath),
      null,
      `canonical path ${canonicalPath} must not redirect`,
    );

    if (canonicalPath.endsWith('/')) {
      // /works/<slug>/ canonicals redirect from the no-slash variant.
      const noSlash = canonicalPath.slice(0, -1);
      const hit = matchPathRedirect(config.redirects, noSlash);
      assert.ok(hit, `${noSlash} must redirect to ${canonicalPath}`);
      assert.equal(hit.destination, canonicalPath);
      assert.ok(hit.permanent === true || hit.statusCode === 301 || hit.statusCode === 308);
    } else {
      // Every no-slash canonical route redirects its trailing-slash variant with HTTP 301.
      const withSlash = `${canonicalPath}/`;
      const hit = matchPathRedirect(config.redirects, withSlash);
      assert.ok(hit, `${withSlash} must 301-redirect to ${canonicalPath}`);
      assert.equal(hit.destination, canonicalPath, `${withSlash} should redirect to ${canonicalPath}`);
      assert.equal(hit.statusCode, 301, `${withSlash} must use explicit statusCode 301`);
    }
  }

  // Explicit check of the static hub routes named in the audit (#15).
  for (const route of Object.keys(ROUTE_META).filter((p) => p !== '/')) {
    const hit = matchPathRedirect(config.redirects, `${route}/`);
    assert.deepEqual(hit, { destination: route, statusCode: 301, permanent: undefined });
  }
});
