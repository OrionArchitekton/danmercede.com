---
verified: 2026-12-21
review_after: 2027-01-21
topics: [newsletter, hub-release, edition-22]
references:
  - data/hub-essay-admissions.json
  - scripts/hubEssayAdmissions.mjs
  - scripts/compileContent.ts
  - .github/workflows/substrate-sync.yml
  - .github/workflows/websub-ping.yml
  - docs/runbooks/newsletter-hub-sync.md
---

# Edition 22 Hub admission: eligible from December 21 at 07:00:08 PST, merge approval required

Prepare **When Did Anyone Last Follow Your Runbook?**, slug
`2026-12-14-when-did-anyone-last-follow-your-runbook`. This is an admission-only
draft against main `adda834`. It adds one admission entry and this runbook,
with no generated bundle or asset change.

## Actual clock and frozen evidence

- Public article: <https://www.linkedin.com/pulse/when-did-anyone-last-follow-your-runbook-dan-mercede-gojxc/>

Edition 22 published on its schedule on Monday December 14, 2026. Signed-out
public JSON-LD records `datePublished` as `2026-12-14T15:00:08.000+00:00`
(**07:00:08 PST / 15:00:08 UTC**), read again on 2026-12-21. Earliest Hub
admission is exactly 168 elapsed hours later: **Monday December 21, 2026 at
07:00:08 PST / 15:00:08 UTC**. That time has passed.

Protected substrate `main` (`feed235`, Edition 22 from PR #142 and PR #143) binds:

- Canonical SHA256: `5cc8ad0b34241bb5e51e51a081e37b25e14c2e069af96c4da2f386cbf82a7dc6`
- Draft SHA256 (the attested draft): `f763dd23632eadf417af0500dc341837dc84601ede1396e6a28e752825cb8e43`
- The canonical body has 7 H2 headings and no Markdown links. The live article
  was checked block for block against the paste payload on 2026-12-14
  (34 of 34 blocks exact).

## Sync timing and release verification

Keep this PR **DRAFT and unmerged** until all required checks pass on the
final head and Dan gives exact merge approval. After merge, either wait for the
next scheduled `substrate-sync` run or obtain separate recovery-dispatch
authority for `substrate-sync.yml` after verifying no sync run is already queued
or running. Before merging the separate generated-content PR, run the frozen-content
check. Merge it only if all of these hold, and otherwise stop and leave it
unmerged:

1. `publishing/canonical/2026-12-14-when-did-anyone-last-follow-your-runbook.md`
   on substrate `main` still hashes to the canonical SHA256 above. The sync
   compiles substrate `main` as it is at run time, not `feed235`.
2. The generated PR changes only this edition's entries in
   `constants.generated.ts` and `constants.meta.generated.ts`, and no other
   essay.
3. The generated body for this slug equals the canonical body after
   normalization: 7 H2, 0 links, 0 long dashes, and no missing or added
   paragraph.

Passing checks on the generated PR are not enough on their own: they pass for
any essay that compiles, including changed or shortened text. Then verify the
live production deployment at
`https://www.danmercede.com/thoughts/2026-12-14-when-did-anyone-last-follow-your-runbook`
(canonical URL, RSS/Atom, sitemap, invalid-slug 404).

## Rollback

Before admission merge, close or keep this draft PR unmerged. After admission
merge, hold the separate generated-content PR.
