---
verified: 2026-06-17
review_after: 2026-09-17
topics: [works, open-source, ship, danmercede.com, gist, json-ld, identity]
references:
  - constants.ts
  - types.ts
  - seoMeta.ts
  - scripts/injectRouteMeta.ts
  - tests/worksJsonLd.test.ts
  - public/sitemap.xml
---

# Update-on-ship: the Works page

## TL;DR

Whenever a new public work ships (a repo, a tool, a package), update the
canonical **Works** page on this hub (`danmercede.com/works`) in the same
session. Optionally publish a **supporting gist**. The change is one reviewed
PR; **merge + Vercel deploy is a human gate**: this procedure gets the PR
green and reviewed, it does not deploy.

This is a manual operator procedure, not automation. There is no second page to
update: the working log on `danmercede.online` was retired on 2026-12-05, and
that address now redirects to this site.

## Identity rail (every commit)

- Local git identity **`Dan Mercede <dan@danmercede.com>`**, set in each fresh
  worktree before the first commit. The global default is the Orion Apex Capital
  email. It must **never** enter brand history.
- Commits made with Claude Code end with the trailer
  `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- Fresh worktree from current `main` under `~/.worktrees`;
  open a PR (never push `main`); one `git push` per command; never force-push.

## The Works page (this repo)

1. Append one entry to `WORKS` in `constants.ts` (static `Work[]`, like
   `VENTURES`/`CASE_STUDIES`): `title`, `description`, `category`, `repo`
   (GitHub URL, which drives the JSON-LD `codeRepository`), optional `link`/`gist`/
   `license`/`date`, and a unique `slug`. The `date` feeds JSON-LD `datePublished`
   only; cards do not display it.
1b. Place the new `slug` in `WORKS_PRIORITY` (same file) at the position its importance
   earns, not simply at the end. The page renders in that order, and `npm test` fails
   until every work is listed there exactly once.
2. No route/JSON-LD change is needed for an additional work: the `/works`
   `CollectionPage` in `seoMeta.ts` (`renderRouteJsonLd`) maps over `WORKS`
   automatically, emitting one `SoftwareSourceCode` per entry, each
   `creator → #person`. **Never add a `Person` node.** (If the page itself is
   new, both `seoMeta.ts` edits are required, the `RouteMeta.schemaType` union
   *and* the `renderRouteJsonLd` branch, or the route injects only a
   BreadcrumbList: a silent no-op that still builds green.)
3. Add the route's `<loc>` to `public/sitemap.xml` only if it is a new route
   (the `sitemapParity` test enforces ROUTE_META ↔ sitemap parity).
4. Verify locally: `npm test` (the identity + `worksJsonLd` tests must pass) and
   `npm run build`; confirm the `CollectionPage` node is present in
   `build/works/index.html` and that exactly **one** `Person` (the canonical
   `#person`) appears.

## Supporting gist (optional)

- Pick a first-party snippet (e.g. one published `SKILL.md`). **Manually scrub
  it**: gists bypass the gitleaks gate, and a "secret" gist is unlisted, not
  access-controlled. Create **public**: `gh gist create <file> --public --desc …`.
- Wire the gist URL into the matching `WORKS` entry's `gist` field.

## Review + merge gate

- Open one PR per change (base `main`). These are real-source brand PRs: **run
  the post-push review pipeline** per the estate CLAUDE.md (it has caught an
  identity-contract violation before). Do not skip it.
- Required checks: `build`, `gitleaks`, `required-checks-fail-closed`,
  `substrate-verify`.
- **Merge to `main` + the Vercel deploy is the human gate.** Terminal state of an
  automated run is *PR ready + green + reviewed*, never a forced merge, never
  "the site is live."

## Rollback

- Revert the PR (or `git revert <sha>` on `main` + redeploy).
