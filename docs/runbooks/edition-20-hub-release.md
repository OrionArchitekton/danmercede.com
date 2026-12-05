---
verified: 2026-12-04
review_after: 2027-01-04
topics: [newsletter, hub-release, edition-20]
references:
  - data/hub-essay-admissions.json
  - scripts/hubEssayAdmissions.mjs
  - scripts/compileContent.ts
  - .github/workflows/substrate-sync.yml
  - .github/workflows/websub-ping.yml
  - docs/runbooks/newsletter-hub-sync.md
  - docs/runbooks/edition-19-hub-release.md
---

# Edition 20 Hub admission: eligible from December 8 at 13:26:48 PST, merge approval still required

Prepare **Does Your Approval Have an End Date?**, slug
`2026-12-01-does-your-approval-have-an-end-date`. This is an admission-only
draft against main `06d3110`. The E20-only diff adds one admission and this
procedure/evidence, with no generated bundle or asset change. If main moves
before merge, re-probe, resolve routine base drift and observe all required
checks on the final head.

## Actual clock and frozen evidence

Public article:
<https://www.linkedin.com/pulse/does-your-approval-have-end-date-dan-mercede-ii6tc/>.
Native article 7533641974420123648.

The Monday November 30 slot was missed. Edition 20 was published once, on
Tuesday December 1. The substrate's Edition 20 publication closeout
records the Publish click at 21:26:46 UTC and publication at **13:26:48 PST /
21:26:48 UTC**. The public article's JSON-LD, read signed out at 2026-12-04
05:25 UTC, agrees: `datePublished` and `dateModified` are both
`2026-12-01T21:26:48.000+00:00`. Earliest admission is exactly 168 elapsed
hours later: **Tuesday December 8 at 21:26:48 UTC / 13:26:48 PST**.

The boundary had NOT passed when this draft was prepared (preparation clock
read 2026-12-04 05:28 UTC). Do not merge before it. Time eligibility is one
condition, not the release. Keep this PR draft and unmerged until the boundary
has passed, required checks pass and Dan gives exact operator merge approval.
A date, scheduled slot or green CI is not merge approval. This draft grants no
timer, future unattended merge, dispatch or publication authority.

Protected substrate main `f5901998` binds:

- Canonical SHA256: 5071313010caec06b0bcd04d55ad0f4310b0dda28672e4873b0084df9310fe86,
  unchanged since substrate commit `46502ce0` (PR 134), which promoted the
  corrected draft `f8af82a7` and marked the November 30 text superseded; that
  commit is an ancestor of this main.
- Cover SHA256: 6c79ebc11c78345755d5da621308b669723138fc4d94e0445efa398af3aadc77.
- Approved block map SHA256 (33 blocks, the corrected December 1 map):
  d4bb4c63dbfac507b50013d592e813976fc5981adc6b996e9723e572c93abc7f.

Admit only the December 1 slug. The November 30 canonical
`2026-11-30-does-your-approval-have-an-end-date` has `status: "superseded"`
and `superseded_by` pointing at the December 1 slug; it is not admitted, and
the mapper skips it. The only body change between them is "this month" to "in
November".

Preserve the sealed canonical, date and LinkedIn-only targets. The canonical
date is 2026-12-01 12:00 PST, so the Hub shows December 1; the 168-hour clock
uses the actual publication time above, not that field. Consumer admission
overrides only surface filtering. The cover stays source metadata, no inline
art. Dan's approval of the native default cover alt was specific to E20; no
later edition inherits it.

## Preparation and eligible release

Use the actual mapper and Markdown renderer to compare all 33 blocks, five H2s,
the literal identifier `x_config_invalid`, the fully bold closing question and
zero anchors/inline images. The sealed source writes the identifier as one code
span, so the Hub renders it in code font while the native article shows plain
text (the E15 `flock` precedent); a native font limitation does not authorize
changing the source or the Hub body. Keep existing thoughts and diagrams. The
preparation parity result is recorded in
`docs/editorial/edition-20-hub-preparation-20261204.json`.

After the boundary and exact admission-merge approval, merge normally. A merge
to main triggers the normal production deployment and the WebSub ping workflow,
which notifies an outside hub that the feeds changed. The admission alone adds
no essay to the committed bundle; the next substrate sync writes it.

Inspect real scheduled/running syncs and open content PRs first. The scheduled
sync on Monday December 7 at 08:10 PST runs before the boundary, so this
admission must not be on main by then. The first scheduled sync after the
boundary is Monday December 14 at 08:10 PST (16:10 UTC); it includes E20 only
if this admission is on main when that run resolves main. An earlier release
after the boundary needs separate recovery-dispatch authority; do not create a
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

Read-only mapping of substrate main preserves all 52 committed entries on main
`06d3110` and adds only E20, with zero fatal diagnostics; the November 30 slug
is skipped. The THOUGHTS section generated from the mapped corpus without E20
is byte-identical to the committed bundle, and the committed
52-thought/23-diagram bundle remains unchanged. The actual public renderer
matches all 33 blocks/styles, five H2s, the one literal identifier and the
fully bold closing question, with zero anchors/images; the corrected phrase is
present and the superseded phrase absent. Dash normalization leaves the body
unchanged. A deliberately altered copy of the block map made the same
comparison report exactly the two altered blocks, so the check can fail. No
canonical or enforcement rule changed. Typecheck passed; the full declared
suite passed 830 tests with 0 failures, and the build plus built-output tests
passed 34 of 34. Required hosted checks are still necessary on the final head.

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
