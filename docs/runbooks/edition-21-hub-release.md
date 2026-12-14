---
verified: 2026-12-07
review_after: 2027-01-07
topics: [newsletter, hub-release, edition-21]
references:
  - data/hub-essay-admissions.json
  - scripts/hubEssayAdmissions.mjs
  - scripts/compileContent.ts
  - .github/workflows/substrate-sync.yml
  - .github/workflows/websub-ping.yml
  - docs/runbooks/newsletter-hub-sync.md
---

# Edition 21 Hub admission: eligible from December 14 at 11:13:39 PST, merge approval required

Prepare **When You Shorten Your AI's Instructions, What Falls Out?**, slug
`2026-12-07-when-you-shorten-your-ais-instructions-what-falls-out`. This is an
admission-only draft against main `7f3992f`. It adds one admission entry and
this runbook, with no generated bundle or asset change. Edition 20's separate
draft admission (PR #277, eligible December 8 at 13:26:48 PST) merges first;
rebase/resolve `data/hub-essay-admissions.json` cleanly after PR #277 lands and
observe all required checks on the final head before merging.

## Actual clock and frozen evidence

- Public article: <https://www.linkedin.com/pulse/when-you-shorten-your-ais-instructions-what-falls-out-dan-mercede-vxjoc/>
- Built-in feed post: <https://www.linkedin.com/feed/update/urn:li:ugcPost:7535783600580091904/>
- Native article ID: `7535782251565850624`

Edition 21 published via attended same-day recovery on Monday December 7, 2026.
Publish was clicked once at `2026-12-07T19:13:37Z`. Signed-out public JSON-LD
records `datePublished` as `2026-12-07T19:13:39.000+00:00` (**11:13:39 PST /
19:13:39 UTC**). Earliest Hub admission is exactly 168 elapsed hours later:
**Monday December 14, 2026 at 11:13:39 PST / 19:13:39 UTC**.

Keep this PR **DRAFT and unmerged** until after **2026-12-14 19:13:39 UTC**,
all required checks pass on the rebased head (after PR #277), and Dan gives
exact merge approval.

Protected substrate `main` (`d942b9a`, PR #136 + PR #137) binds:

- Canonical SHA256: `04f3dd5b6014033ee58bb0521d742159deff745139879c5fba5cb71cc804ab06`
- Draft SHA256: `0ca63055375027e1c9948eb4b54a0af8b2bc1f6195ed74150909a41282dc110a`
- Normalized body SHA256: `4ad4a1c7e02ccefc43230263d4eac674e962ad7694ea5ca2b360b6ea9b9e5ece`
- Cover SHA256: `b9e32f01e7b97851dbcf85c77dee7425ab0cdf8cb71111a79cf290abd33130fe`
- Approved block map SHA256 (32 blocks, 5 H2, 1 bold closing question, 0 links):
  `242f3667f4979ef2172c7eb8cac5eb48676d1d330cdd45cd2a0e9a3c51328875`

## Sync timing and release verification

Monday December 14's scheduled `substrate-sync` cron at 08:10 PST runs before
the 11:13:39 PST boundary, so this admission MUST NOT be on `main` at 08:10 PST.
After the boundary passes and Dan approves merge, merge this PR normally, then
either wait for the next scheduled sync or obtain separate recovery-dispatch
authority for `substrate-sync.yml` after verifying no sync run is already queued
or running. Review and merge the separate generated-content PR, then verify the
live production deployment at `https://www.danmercede.com/thoughts/2026-12-07-when-you-shorten-your-ais-instructions-what-falls-out`
(32 blocks, 5 H2, 0 links, canonical URL, RSS/Atom, sitemap, invalid-slug 404).

## Rollback

Before admission merge, close or keep this draft PR unmerged. After admission
merge, hold the separate generated-content PR.
