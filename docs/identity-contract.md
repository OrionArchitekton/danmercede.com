# Identity Contract: One Hub, Redirect-Only Satellites (O7)

**Status:** active · **Owner:** danmercede.com (hub) · **Added:** 2026-06-17 · **Rewritten:** 2026-12-22

## Purpose

For answer engines and search to resolve one authoritative Dan Mercede, the
identity graph must converge on exactly one canonical `Person` node. This
contract is the durable guardrail for that.

Until December 2026 the footprint was a hub and four satellite sites, and this
document described how each satellite had to link back. The satellites now only
redirect to the hub and serve no page of their own, so those obligations are
gone. What is left is the hub, and the rule that a redirect is never cited as
evidence of identity.

## The canonical Person

- **Authority:** `danmercede.com` (the hub) is the sole entity authority.
- **Canonical id:** `https://www.danmercede.com/#person` (exported as
  `PERSON_ID` from `seoMeta.ts`).
- The hub declares **exactly one** `Person` node.
- **Canonical name and job title:** `Dan Mercede`, `Operator and systems
  builder`.

## Hub obligations

The hub MUST:

1. Keep `PERSON_ID` anchored to the `www` host
   (`https://www.danmercede.com/#person`).
2. Keep `Person.sameAs` to external profiles and pages that carry their own
   content about Dan. The required set is in `tests/identityCanonical.test.ts`.
3. Keep redirected satellite domains and same-origin paths **out** of
   `Person.sameAs`. A redirect proves nothing about identity.
4. Keep shared Person identity focused on the operator role; do not position Dan
   through holding-company or platform names in `worksFor` or affiliations.
   Venture descriptions remain on the Ecosystem page.
5. Reference the canonical `#person` from every per-route `ProfilePage` /
   `Article` / `CollectionPage` node (`mainEntity` / `author` / `creator`),
   never introduce a second Person. The `/works` `CollectionPage` and its nested
   `SoftwareSourceCode` items backref `#person` by `@id` (`creator`); they add no
   Person node.

## Satellite domains

A satellite domain MUST only redirect to the hub. If one ever serves its own
pages again, it must not emit a local `Person` node: that forks the entity
graph, and it was already reverted once (commits `cf2e6f9` / `71ae5b2`). It may
point to `https://www.danmercede.com/#person` as the `mainEntity` of a
`ProfilePage`.

No page, profile or README may present a satellite domain as a source for Dan's
identity.

## Enforcement

- `tests/identityCanonical.test.ts` asserts that the hub declares exactly one
  `Person`, that it is `#person` on the `www` host, that `sameAs` covers the
  external profiles and excludes all four satellites, and that per-route
  `ProfilePage` nodes reference the canonical `#person`.
- `tests/phase0cAuthority.test.ts` asserts that `index.html` does not mention
  three of the four satellites at all (`danmercede.online` is not in that list).
- Nothing in this repo checks that the satellite domains still redirect.

## Change protocol

Editing the canonical identity (renaming `#person`, moving the host, or changing
what `sameAs` must include or exclude) is a contract change: update this doc and
`tests/identityCanonical.test.ts` in the same PR.
