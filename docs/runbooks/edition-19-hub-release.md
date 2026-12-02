---
verified: 2026-12-02
review_after: 2027-01-02
topics: [newsletter, hub-release, edition-19]
references:
  - data/hub-essay-admissions.json
  - scripts/hubEssayAdmissions.mjs
  - scripts/compileContent.ts
  - .github/workflows/substrate-sync.yml
  - .github/workflows/websub-ping.yml
  - docs/runbooks/newsletter-hub-sync.md
  - docs/runbooks/edition-18-hub-release.md
---

# Edition 19 Hub admission: eligible since November 30 at 07:05:44 PST, merge approval still required

Prepare **Did the Check Look at the Right Work?**, slug
`2026-11-23-did-the-check-look-at-the-right-work`. This is an admission-only
draft against main `d54ef67d`. The E19-only diff adds one admission and this
procedure/evidence, with no generated bundle or asset change. If main moves
before merge, re-probe, resolve routine base drift and observe all required
checks on the final head.

## Actual clock and frozen evidence

Public article:
<https://www.linkedin.com/pulse/did-check-look-right-work-dan-mercede-a2syc/>.
Newsletter 7477834312608866304, native article 7530468282378637312.

The article was scheduled once for Monday November 23 at 07:00 PST (15:00 UTC).
The substrate's Edition 19 scheduling closeout records the native Published
list and the live article read between 15:06 and 15:08 UTC that day, but not
the exact minute. The exact time comes from the public article's JSON-LD,
read signed out at 2026-12-02 01:22 UTC: `datePublished` and `dateModified`
are both **November 23 at 15:05:44 UTC / 07:05:44 PST**, consistent with the
scheduled slot and the closeout's observation window. Earliest admission is
exactly 168 elapsed hours later: **Monday November 30 at 15:05:44 UTC /
07:05:44 PST**.

The boundary had passed when this draft was prepared (preparation clock read
2026-12-02 01:24 UTC). Time eligibility is one condition, not the release. Keep
this PR draft and unmerged until required passing checks and exact operator
merge approval. A date, scheduled slot or green CI is not merge approval. This
draft grants no timer, future unattended merge, dispatch or publication
authority.

Protected substrate main `dd0d80e2` binds:

- Canonical SHA256: e6e836e803cd09a8c81c78ec938b1335adc82c039e49c074be57c7ddeff31292,
  unchanged since substrate main `1818486b`, where the scheduling closeout
  records it landed before assembly; that commit is an ancestor of this main.
- Cover SHA256: d2e84484460a7ca2e74d98b989e173b1ad752b4d2eb73ba58454992b57751bec.
- Approved block map SHA256 (32 blocks):
  fa68d909f56b56e71f6185bc54196a781ed117be95ba7dbcddedeeea70e90b38.

Preserve the sealed canonical, date and LinkedIn-only targets. Consumer admission
overrides only surface filtering. The cover stays source metadata, no inline art.
The native default cover-alt exception was specific to E19; no later edition
inherits it.

## Preparation and eligible release

Use the actual mapper and Markdown renderer to compare all 32 blocks, five H2s,
the fully bold closing question and zero anchors/inline images. E19 has no
literal identifier spans. Keep existing thoughts and diagrams. The preparation
parity result is recorded in
`docs/editorial/edition-19-hub-preparation-20261202.json`.

After exact admission-merge approval, merge normally. A merge to main triggers
the normal production deployment and the WebSub ping workflow, which notifies
an outside hub that the feeds changed. The admission alone adds no essay to the
committed bundle; the next substrate sync writes it.

Inspect real scheduled/running syncs and open content PRs first. The next
scheduled sync is Monday December 7 at 08:10 PST (16:10 UTC); it includes E19
only if this admission is already on main when that run resolves main. An
earlier release needs separate recovery-dispatch authority; do not create a
second run while one is queued/running. Review the separate strict-source
generated-content PR and obtain its exact merge approval; its merge also
deploys and pings WebSub. Preserve serialized runs, workflows, existing public
copy and assets.

Verify the normal Git-triggered deployment at the content merge SHA, no-store
public revision and actual reader: full initial/hydrated body, Latest releases
order, own canonical, sitemap, RSS/Atom and invalid-route 404. A data addition
or source sync success alone is not public release. The Hub has no
LinkedIn-native comment composer; preserve the published closing question,
report this channel limitation, and do not invent a form or change sealed copy.

## Local checks

Typecheck and the full declared suite passed: 791 tests, 0 failures.
Read-only mapping of substrate main preserves all 51 committed entries and adds
only E19, with zero fatal diagnostics; the THOUGHTS section generated from the
mapped corpus without E19 is byte-identical to the committed bundle, and the
committed 51-thought/23-diagram bundle remains unchanged. The actual public
renderer matches all 32 blocks/styles, five H2s and the fully bold closing
question, with zero anchors/images. Dash normalization leaves the body
unchanged. A deliberately altered copy of the block map made the same
comparison report the two altered blocks, so the check can fail. No canonical
or enforcement rule changed. Required hosted checks are still necessary on the
final head.

The read-only mapping skipped the compiler's asset copy and bundle write, so it
is not a strict compile. The hosted strict sync remains the only
generated-content writer and needs its own asset/diff review.

## Rollback

Before admission merge, withdraw this draft to hold release. After admission
merge, hold the separate content PR. Removing an admission alone cannot remove
an already committed essay; use the reviewed two-stage removal only with
explicit authority. Preserve source, publication evidence and prior attempts.
No runtime, new automation, credential, provider, deploy-control or lane-receipt
change here.
