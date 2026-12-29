---
verified: 2026-12-28
review_after: 2027-01-28
topics: [newsletter, hub-release, edition-23]
references:
  - data/hub-essay-admissions.json
  - scripts/hubEssayAdmissions.mjs
  - scripts/compileContent.ts
  - .github/workflows/substrate-sync.yml
  - .github/workflows/websub-ping.yml
  - docs/runbooks/newsletter-hub-sync.md
---

# Edition 23 Hub admission: eligible from December 28 at 11:29:19 PST, merge approval required

Prepare **Did Anyone Check the Audit Before You Fixed It?**, slug
`2026-12-21-did-anyone-check-the-audit-before-you-fixed-it`. This is an
admission-only draft against main `66fde5c`. It adds one admission entry and
this runbook, with no generated bundle or asset change.

## Actual clock and frozen evidence

- Public article: <https://www.linkedin.com/pulse/did-anyone-check-audit-before-you-fixed-dan-mercede-mgadc>

Edition 23 was published by hand on Monday December 21, 2026, later than the
usual 07:00. Signed-out public JSON-LD records `datePublished` as
`2026-12-21T19:29:19.000+00:00` (**11:29:19 PST / 19:29:19 UTC**), read again on
2026-12-28. Earliest Hub admission is exactly 168 elapsed hours later: **Monday
December 28, 2026 at 11:29:19 PST / 19:29:19 UTC**. That time has passed.

Protected substrate `main` (`a7cef85`, Edition 23 from PR #145 and PR #146) binds:

- Canonical SHA256: `06605ee3f4b6797ba6bf5572c373ee2358374d0613fa0c7fdad386fbcae6ffaf`
- Draft SHA256 (the attested draft): `27bb448ed6cce6c5c39148ca520697fffd0c3b21315c239b990704cb5f50203e`
- The canonical body has 6 H2 headings and no Markdown links. The live article
  was checked block for block against the approved payload on 2026-12-28
  (34 of 34 blocks equal, title, caption and cover equal).

## Sync timing and release verification

Keep this PR **DRAFT and unmerged** until all required checks pass on the
final head and Dan gives exact merge approval. After the merge, wait for the
next scheduled `substrate-sync` run, Monday January 4, 2027 at 08:10 PST. A
manual dispatch is not needed and would require separate authority. Before
merging the separate generated-content PR, run the frozen-content check. Merge
it only if all of these hold, and otherwise stop and leave it unmerged:

1. `publishing/canonical/2026-12-21-did-anyone-check-the-audit-before-you-fixed-it.md`
   on substrate `main` still hashes to the canonical SHA256 above. The sync
   compiles substrate `main` as it is at run time, not `a7cef85`.
2. The generated PR adds only the editions admitted since the last sync to
   `constants.generated.ts` and `constants.meta.generated.ts`, and changes no
   other essay.
3. The generated body for this slug equals the canonical body after
   normalization: 6 H2, 0 links, 0 long dashes, and no missing or added
   paragraph.

Passing checks on the generated PR are not enough on their own: they pass for
any essay that compiles, including changed or shortened text. Then verify the
live production deployment at
`https://www.danmercede.com/thoughts/2026-12-21-did-anyone-check-the-audit-before-you-fixed-it`
(canonical URL, RSS/Atom, sitemap, invalid-slug 404).

## Rollback

Before admission merge, close or keep this draft PR unmerged. After admission
merge, hold the separate generated-content PR.
