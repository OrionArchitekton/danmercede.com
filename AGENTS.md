# danmercede.com — Agent Guide

## Role

`danmercede.com` is the canonical personal-authority hub for Dan Mercede. It is
a Vite + React 19 SPA. It does NOT author content; it CONSUMES substrate
canonicals via a compile step that produces `constants.generated.ts`.

Repo identity:

- **Repo name:** `OrionArchitekton/danmercede.com` (GitHub) — unchanged across
  the Spec 5 PR-A rename
- **Local home:** `personal-brand/dan-mercede/danmercede-com/` (renamed from
  `web/` on 2026-06-08; see `orion-estate-audit/estate_home_registry.yaml` row
  `personal-brand-dan-mercede-web`)
- **Deploy target:** Vercel project `danmercede-com`

## Content Surfaces — `/works` vs `/thoughts`

These two surfaces have separate, non-overlapping jobs — keep them that way.

- **`/thoughts` = the writing.** The full essay corpus (every `/thoughts/<slug>`
  page), presented as a lane-grouped operating journal (`THOUGHT_LANES`, a hub-side
  curation orthogonal to the substrate category badge). The substrate **category
  filter is preserved**: the default `All lanes` view shows the lane grouping, and
  selecting a category (Architecture / Enforcement / Doctrine) switches to a flat
  filtered grid. A subtle routing line points strategy/implementation visitors to OIA
  (it routes, it does not sell). Substrate-sourced (`THOUGHTS`).
  This is the sole home of the essays; `/works` must never re-create the library.
- **`/works` = the building.** Open-source artifacts (`WORKS`) plus a **hard-capped
  (3–5) curated pointer** to flagship essays — `FEATURED_ESSAY_SLUGS` resolved by
  `featuredEssays()` (fail-loud: throws on any slug absent from `THOUGHTS`, so a
  typo can never ship a dangling link). `/works` carries NO essay bodies and NO
  second filter/library; it links out to `/thoughts/<slug>` and to the full
  archive. The 3–5 cap is **code-enforced** (`tests/worksHub.test.ts` asserts
  `3 ≤ FEATURED_ESSAY_SLUGS.length ≤ 5`) — it is the guardrail that stops `/works`
  drifting into a second `/thoughts`. To change the featured set, edit
  `FEATURED_ESSAY_SLUGS` in `constants.ts` (stay within the cap).
- **One render.** Every crawl-relevant element on `/works` (the availability line,
  the featured deep-links, the outbound rail) ships in the build-time page render
  inside `#root`, so no-JS answer engines read the same markup visitors see.
  `tests/builtPageRender.test.ts` binds the featured set to `featuredEssays()` and
  the pilot, availability, and outbound links to `WORKS_HUB`. There is no separate
  crawler copy.

## Guides surface (`/guides`)

A third content surface for **long-form technical guides** (code/diagram-heavy
tutorials), dev-lane — distinct from `/thoughts` (terse substrate doctrine) and
`/works` (link-out index). STATIC + in-repo, **NOT** substrate-sourced.

- **Source of truth:** `content/guides/<slug>.md` (frontmatter: `title`, `slug`,
  `date`, `reviewed` or `automated`, `category`, `description`, `lead`, then the
  markdown body).
  `reviewed` (YYYY-MM-DD) is the day of the last full reread for accuracy, shown as
  "Reviewed <date>" beside the publish date; set it to `date` on a new guide and move
  it forward only after rereading the whole guide. It is a reread stamp, never a
  "last tested" claim. A guide from the automated guides pipeline (brand-publish
  `guides_weekly`) carries `automated: true` INSTEAD, because no human rereads it; the
  page then shows "Written and checked by my software factory" with no date claim
  (`guideStamp.ts`). The compiler accepts only the literal `automated: true`, once.
  A human reread of an automated guide replaces `automated: true` with `reviewed`.
  `tests/guidesPrecision.test.ts` requires exactly one of `reviewed` or
  `automated: true` on every guide (never both, never neither) and also rejects an
  unqualified "exactly once" delivery claim.
- **Compile:** `npm run compile:guides` (`scripts/compileGuides.mjs`) regenerates
  the COMMITTED `constants.guides.generated.ts` (`GUIDES: Guide[]`, body embedded as
  a JSON-safe string so backticks/`${}` survive). **Edit the `.md`, then regenerate
  and commit** — `tests/guidesBundle.test.ts` fails CI if the committed bundle is
  stale relative to its `.md` source.
- **Render:** `components/Markdown.tsx` — a dep-free Markdown renderer (no markdown
  library, consistent with the lean / externalized-React build). `GuideDetailPage`
  renders the body, in the browser and in the build-time page render.
- **Index lenses:** the `/guides` index theme filters are hub-side curation:
  `GUIDE_LENSES` in `constants.ts`, explicit slug membership per lens (mirrors
  `FEATURED_ESSAY_SLUGS`; never keyword inference). `tests/guidesLenses.test.ts`
  guards slug validity; unlensed guides stay reachable via the All lens + search.
- **Routes:** `/guides` (index, a static `ROUTE_META` route) + `/guides/:slug`
  (per-guide, derived from `GUIDES` via `guidePaths()`/`guideMeta()`); baked by
  `injectRouteMeta.ts` with `Article` JSON-LD + sitemap entries (mirrors `thoughts`).
- **Figures:** responsive WebP (1536w + 768w) under `public/assets/guides/<topic>/`,
  embedded as `![alt](src "caption")`; re-optimize via `npm run optimize:images`.
- Guides are PUBLIC: teach generalized patterns only, never estate-specific
  hostnames, IPs, tunnel/account IDs, secret names, or node names.

## Proof cases surface (`/proof/cases`)

Real, sourced case narratives (a talk, a hackathon finalist, a hackathon build).
STATIC + in-repo, NOT substrate-sourced. Not `/case-studies`, which holds
illustrative reference architectures that must say they are not client work.

- **Source of truth:** `content/cases/<slug>.md`, the guides frontmatter contract
  (`scripts/compileGuides.mjs` `parse`) plus required `evidence_class` (strict allowlist
  in `data/proofCases.ts`, e.g. `Internal AI operational outcome` or
  `Demonstration / benchmark`), optional `source_repo`/`source_repo_label`, and
  hash-bound review integrity (`reviewed: YYYY-MM-DD` paired with
  `reviewed_sha256: <64-hex>` matching the canonical LF-normalized JSON SHA-256 of
  every visible and metadata field). File name equals slug. `automated: true`,
  half-stamps, and malformed hashes are refused at compile time. The build step
  (prebuild) compiles unreviewed or hash-drifted cases only on an explicit
  non-production signal (Vercel preview, GitHub Actions, or
  `PROOF_CASES_INCLUDE_DRAFTS=1` locally); production and any unknown environment
  publish hash-verified reviewed cases only (`publishableCases`). Run
  `npm run compile:cases -- --print-hashes` to read exact digests for stamping. A
  local `npm run build` without that variable rewrites the bundle without drafts:
  rerun `npm run compile:cases` before committing. `date` is the event date, never
  emitted as `datePublished` or sitemap `lastmod`.
- **Compile:** `npm run compile:cases` (`scripts/compileCases.mjs --all`, `--check`
  to verify, `--print-hashes` for stamping) regenerates the COMMITTED
  `constants.cases.generated.ts` (`PROOF_CASES`). Both CI (`compile:cases -- --check`)
  and `tests/proofCases.test.ts` fail when the bundle is stale; `tests/proofCaseHashGate.test.ts`
  pins tamper detection.
- **Routes:** `/proof` lists every case in `#cases` right after the evidence;
  `/proof/cases/:slug` renders the body (`ProofCasePage`), baked by
  `injectRouteMeta.ts` via `proofCasePaths()`/`proofCaseMeta()` with Article JSON-LD
  and generated sitemap entries. `vercel.json` carries the detail-route security
  headers for `/proof/cases/([^/]+)`.
- **Guards:** no long dashes, no unqualified "exactly once", no outcome-shaped
  figures (`tests/caseStudyHonesty.test.ts`), GitHub links only to repositories in
  the public `WORKS` catalog, and every internal link resolves to a published page.

## Substrate-Consumer Contract

This repo consumes substrate canonicals via `scripts/compileContent.ts`. The
contract is intentionally narrow.

### What the consumer reads

Substrate canonicals live in
`dan-mercede-substrate/publishing/canonical/*.md`. A canonical is admitted as
a danmercede.com `Thought` only when ALL of the following hold:

| Substrate frontmatter field | Required value |
|---|---|
| `surface_targets` | array including `"danmercede.com"`, or an essay `slug` explicitly admitted by `HUB_ESSAY_ALLOWLIST` |
| `status` | `"canonical"` |
| `type` | `"essay-long"` |
| `slug` | non-empty string |
| `title` | non-empty string |
| `date` | one of: date-only `YYYY-MM-DD` (rendered as that literal calendar day); a strict ISO 8601 instant **with explicit timezone** (`Z` / `±HH:MM` / `±HHMM`, e.g. `2026-05-20T07:00:00-07:00`, rendered as the PT-local day); or a `Date` object. Offset-less datetimes (`2026-05-20T14:30:00`) and engine-dependent shapes (`May 20 2026`) are REJECTED as fatal — they parse in the process timezone and would render differently per runner. Impossible calendar fields (`2026-02-30…`) are fatal, not normalized. |
| `claim` | non-empty string |

Canonicals that fail any filter are silently skipped (logged, not fatal).
Substrate canonicals are operator-authored and trusted — no forbidden-content
scan runs on substrate-admitted entries.

The existing essay allowlist is the hub-side admission route for approved
day-seven newsletter releases. It overrides only the surface-target filter;
status, type, required fields and date validation still apply. Sealed canonical
frontmatter stays unchanged. An admission PR is followed by a separate reviewed
content-sync PR, as described in
[`docs/runbooks/edition-14-hub-release.md`](docs/runbooks/edition-14-hub-release.md).

### How substrate fields map to `Thought`

The `Thought` type lives in `types.ts`. Round-2 R1 (full essay-body corpus bake)
widened it from the original 4 fields to carry the slug and full essay body, so
per-thought pages (`/thoughts/<slug>`) bake the full corpus, not just the preview:

```ts
interface Thought {
  title: string;
  preview: string;
  date: string;
  category: string;
  slug: string;   // round-2 R2: drives /thoughts/<slug> routing + sitemap
  body: string;   // round-2 R1: full essay body (substrate markdown content)
}
```

| Thought field | Substrate source |
|---|---|
| `title` | `title` (verbatim) |
| `preview` | `claim` (the substrate's thesis statement) |
| `date` | `date`, formatted as `YYYY-MM-DD` in `America/Los_Angeles` |
| `category` | derived from `layer` via `LAYER_TO_CATEGORY` (default: `"Doctrine"`) |
| `slug` | `slug` (verbatim) — the per-thought route + sitemap key |
| `body` | the canonical markdown body below the frontmatter (`parsed.content.trim()`), blank-line-separated paragraphs |

Adding new layer values: extend `LAYER_TO_CATEGORY` in
`scripts/compileContent.ts`. The default is intentionally lenient — an
unmapped layer renders under `"Doctrine"` rather than crashing or hiding.

### Substrate root resolution

`scripts/compileContent.ts:resolveSubstratePath()`:

1. If `SUBSTRATE_PATH` env is set AND points to an existing directory, use it.
2. Else if `../dan-mercede-substrate` exists relative to this repo, use it.
3. Else return `null` (consumer treats as unreachable).

## Fail-Mode Asymmetry

The compile script has two modes with deliberately asymmetric postures.

### Consumer mode (default — Vercel prebuild)

**FAIL-OPEN.** If substrate is unreachable OR yields 0 matches, the script
logs the condition and exits 0 WITHOUT overwriting `constants.generated.ts`.
The site continues to render whatever was last committed.

Triggered by `npm run compile` (also wired into `prebuild`). The Vercel build
runs `npm run build`, which triggers prebuild → compile. The untrusted CI
lane (`ci.yml`) takes the identical path: no substrate is present there, so
compile SKIPs and the committed bundle is served.

### Sync workflow mode (`--strict`)

**FAIL-LOUD.** If substrate is unreachable OR yields 0 matches, the script
exits 1. The sync workflow halts; no PR is opened.

Triggered by `.github/workflows/substrate-sync.yml`, weekly cron +
workflow_dispatch. Strict mode is the only path that should mutate the
committed `constants.generated.ts` on `main` — and even then, only via a
human-reviewed PR.

### Why the asymmetry

- Substrate goes down → site must stay up → consumer fail-open is correct.
- Sync workflow sees 0 matches → would silently strip all entries from the
  committed bundle → strict halt is correct.

The committed `constants.generated.ts` is the durable source of truth that
Vercel serves; the workflow regenerates it only when substrate confirms a
non-empty match set.

### Compile-status marker (`.compile-status`)

`scripts/compileContent.ts:main()` writes a single-token marker to
`.compile-status` at project root after `decideOutput` returns:

- `WROTE`   — compile produced a fresh bundle from substrate matches
- `SKIPPED` — compile preserved the committed bundle (substrate unreachable,
              0 matches under default mode, or a fatal diagnostic fired)

(`fail` actions exit 1 before the marker is written; no subsequent CI step
runs in that case.)

The trusted verification lane reads the marker to pick its truth source
(see "CI trust split" below):

- `WROTE`   → truth = the freshly substrate-compiled bundle; the PR's
              committed bundle must match it byte-for-byte.
- `SKIPPED` → truth = the base branch's committed bundle; the PR must not
              have mutated the file (refuses hand-edits during the
              zero-match seed period — only the substrate-sync workflow
              is the legitimate mutator).

The marker is gitignored. The trusted-lane workflow
(`.github/workflows/substrate-verify.yml`) is the only intended consumer;
the filename is exported as `COMPILE_STATUS_FILENAME` from
`scripts/compileContent.ts` and a test locks the value so a rename here
can't silently desync the workflow.

### CI trust split (Finding B hardening, 2026-06-09)

CI is split into two lanes so that PR-controlled code can never read
private substrate content or the substrate credential:

**Untrusted lane — `.github/workflows/ci.yml` (`pull_request` + `push`):**
runs PR-controlled code (npm lifecycle scripts, tests, vite config) and
therefore carries NO secrets and never checks out substrate. Build uses
`npm run build` (prebuild → fail-open compile → SKIPPED → committed
bundle), which is exactly the Vercel production path.

**Trusted lane — `.github/workflows/substrate-verify.yml`
(`pull_request_target`):** holds `SUBSTRATE_READ_TOKEN` and therefore
NEVER executes PR-controlled code:

- The workflow definition itself comes from the base branch
  (`pull_request_target` semantics) — a PR cannot rewrite it to leak
  secrets.
- The checkout is pinned to the PR's base commit; the compiler that runs
  is the base branch's compiler.
- The PR's `constants.generated.ts` is extracted as DATA: the workflow
  first runs `git fetch --no-tags origin "refs/pull/N/head"` (required —
  `actions/checkout` only fetches the base commit, not the PR ref), then
  `git show FETCH_HEAD:constants.generated.ts`. No PR script, test,
  config, or dependency manifest is evaluated.
- `npm ci` (base lockfile) runs before the substrate checkout, so
  dependency install scripts never coexist with substrate content.
- The substrate PAT is confined to its checkout step with
  `persist-credentials: false`.

Verification is a single decision table: truth = compiled bundle when the
marker says `WROTE`, else the base branch's bundle; the PR bundle must
equal truth. If the base branch has no `constants.generated.ts` at all,
the bootstrap admit passes the PR (one-time, self-disabling — after the
file exists on `main`, the admit cannot re-fire; the only re-arm path is
a deletion-from-main PR, which is itself review-worthy).

**Compiler-change caveat:** the trusted lane runs the BASE compiler. A PR
that changes the compiler's output shape must NOT regenerate the bundle in
the same PR (verification would compare against old-compiler truth and
fail). Sequence instead: merge the compiler change with the bundle
untouched, then let the substrate-sync workflow regenerate under the new
compiler. If a compiler change breaks the committed bundle's types (rare),
the untrusted lane's build will catch it and the PR must regenerate the
bundle in-PR; `substrate-verify` will then fail by design. The operator
resolves with an explicit override: admin-merge past the
`substrate-verify` check (or temporarily remove it from branch
protection / `REQUIRED_CHECKS` for that one merge), after personally
reviewing the regenerated bundle diff. Verification self-heals on the
next sync-workflow PR, which recompiles under the now-merged compiler.

### Branch-protection anchor + gate trust posture (CI-hardening-2, 2026-06-10)

The fail-closed gate (`required-checks-fail-closed.yml`) runs on
`pull_request`, i.e. PR-controlled code — so it can NOT be the sole
enforcer of a security property. The root anchor is branch protection on
`main` requiring the individual checks **by name**:
`build, gitleaks, required-checks-fail-closed, substrate-verify`. This is
robust for `substrate-verify` specifically because that job runs on
`pull_request_target` (base-branch definition), so a PR cannot edit what
it does — requiring it by name means editing the aggregate gate can no
longer bypass the substrate-consumer contract.

Two reinforcing hardenings on the untrusted lane:

- `ci.yml` pins `permissions: contents: read` and
  `persist-credentials: false`. PR-controlled code in that job therefore
  has no `statuses:write` token and no persisted credential to extract —
  it cannot POST a forged required-check success status.
- The gate computes its verdict ONLY from GitHub Actions check-runs
  (filtered to the `github-actions` app), never from legacy commit
  statuses. Every required check here is an Actions job, so this loses no
  signal while removing the forged-status shadowing vector entirely.
- `substrate-verify` — the one check whose forgery would bypass the
  substrate contract — is resolved NOT by name but from the Actions
  workflow-runs API pinned to BOTH `substrate-verify.yml` AND
  `event=pull_request_target`. App+name matching alone is insufficient: a
  PR can add its own `pull_request` workflow with a job named
  `substrate-verify`, producing a second `github-actions` check-run of
  that name (latest-timestamp-wins could accept the forged pass). A
  PR-added workflow lives at a different file `path`, so it cannot appear
  in the pinned query. `build`/`gitleaks` keep name+app matching.

  **Why build/gitleaks are not (and cannot be) pinned like substrate-verify:**
  both run on `pull_request` — i.e. PR-controlled code. A PR can neuter
  them by editing their own workflow files (`ci.yml`, `gitleaks-scan.yml`)
  to pass trivially, so they are forgeable regardless of whether the gate
  matches by name or by workflow file. Only a `pull_request_target` check
  (base-branch code) can be made unforgeable, which is exactly why
  `substrate-verify` is the sole security anchor of the substrate-consumer
  contract. `build`/`gitleaks` are quality/advisory: build forgery is
  self-defeating (it is the PR's own build), and a forged `gitleaks` pass
  is still visible via the external GitGuardian app (PR-uneditable). The
  broader fix for "don't trust PR-controlled required checks" is the
  deferred ruleset migration below.

**Residual (branch-protection layer, operator decision).** Classic branch
protection requires `substrate-verify` by name with `app_id=15368`. But
app-pinning does NOT disambiguate two `github-actions` check-runs of the
same name, so the duplicate-named-check-run forgery above also applies to
branch protection's own evaluation (latest-wins). The gate is now
hardened against it, but the gate is advisory; the wall is branch
protection. The fully robust fix is a **repository ruleset** with a
"required workflows" rule pinning `.github/workflows/substrate-verify.yml`
(rulesets can pin a required check to a specific workflow file; classic
required-status-checks cannot). Deferred: practical risk is zero under
the solo-operator model (the attack requires push access to a repo
branch), and matters only once semi-trusted contributors exist — the same
horizon as `SUBSTRATE_READ_TOKEN`.

## Code Review Rules

Consequential, non-obvious invariants the pre-merge reviewer must enforce on any
change to this repo. Framed as outcomes, not file or function names: apply each
to whatever code in the diff could break the outcome. Most of these are security
properties a change can break while every CI check still passes green.

### Keep the substrate credential out of the untrusted lane

No change may make `SUBSTRATE_READ_TOKEN` or substrate content reachable from the
untrusted `pull_request` lane (the workflow that runs PR-controlled code such as
npm lifecycle scripts, tests, and build config). The credential belongs only to
trusted lanes: the `pull_request_target` verification lane, which runs base-branch
code, checks out the base commit, and reads the PR bundle purely as data; and the
scheduled/manual substrate-sync lane (`schedule` / `workflow_dispatch`), which runs
only base-branch code and never PR-controlled code. It must never be reachable from
the untrusted `pull_request` lane. Moving a substrate read or the token into the
untrusted lane is a credential-exfiltration defect.

### Never swap the fail-open / fail-loud postures

The consumer compile must stay FAIL-OPEN: if the substrate is unreachable or there
are zero matches, the process exits 0 and does NOT overwrite the committed
generated bundle, so the site keeps serving what was last committed. The sync
workflow strict path must stay FAIL-LOUD: zero matches exits non-zero and opens
no PR. A fail-loud consumer
takes the live site down; a fail-open sync silently strips the committed bundle.
Swapping either posture is a defect.

### Only the sync workflow mutates the generated bundle

When the compile-status marker is SKIPPED, the PR must not have hand-edited the
generated constants bundle: during the zero-match seed period the substrate-sync
workflow is the only legitimate mutator. A PR that edits the generated bundle by
hand is a defect.

### Anchor the security gate by workflow path plus event, not by check name

The substrate-verify gate must remain resolved from the workflow-runs API pinned
to BOTH its own workflow file and `event=pull_request_target`, never by check
name. Matching by name alone is forgeable: a PR can add its own `pull_request`
workflow with a job of the same name and produce a second same-named check-run.
Any change that resolves this gate by check name reopens that forgery.

### Reject ambiguous substrate dates as fatal

A substrate `date` that is an offset-less datetime or an engine-dependent shape
must be rejected as fatal, never normalized: such values parse in the process
timezone and render as a different calendar day per runner. Weakening this to a
best-effort parse is a data-integrity defect.

## Files

| File | Role |
|---|---|
| `scripts/compileContent.ts` | substrate reader + filter + mapper + output writer |
| `tests/compileContent.test.ts` | unit + integration tests (`npm test`) |
| `tests/fixtures/substrate/publishing/canonical/*.md` | test fixtures |
| `constants.generated.ts` | **GENERATED** — substrate-derived `THOUGHTS` bundle (committed) |
| `constants.ts` | static site constants; re-exports `THOUGHTS` from `constants.generated` |
| `types.ts` | shared types including `Thought` |
| `.github/workflows/ci.yml` | untrusted lane: tests + Vercel-equivalent build; NO secrets, NO substrate; `permissions: contents: read` + `persist-credentials: false` |
| `.github/workflows/substrate-verify.yml` | trusted lane: generated-bundle verification (`pull_request_target`, base code only) |
| `.github/workflows/substrate-sync.yml` | weekly sync workflow (FAIL-LOUD, opens review PR) |
| `.github/workflows/gitleaks-scan.yml` | secret scan (unchanged) |
| `.github/workflows/required-checks-fail-closed.yml` | required-check gate: `build,gitleaks` + self-arming `substrate-verify`; verdict from GitHub Actions check-runs only (no commit statuses). NOT a standalone enforcer — branch protection requires these by name |

## Initial Seed (2026-06-08)

At Spec 5 PR-B landing, `constants.generated.ts` is hand-seeded with the
6 thoughts that previously lived inline in `constants.ts`. Substrate has
zero canonicals matching `danmercede.com` today, so:

- Consumer build: compile no-ops; seeded 6 render.
- Sync workflow: strict compile exits 1; no PR opens.

Forward migration path: as the operator authors substrate canonicals with
`surface_targets` including `danmercede.com`, the sync workflow will pick
them up and open a review PR. The first such PR will REPLACE the seeded 6
with the substrate match set (the seed is not preserved as a floor —
substrate becomes the single source of truth at first match). To migrate
the original 6 without losing them, author them as substrate canonicals
BEFORE the sync workflow runs against a non-empty substrate match set.

## Editing Rules

- Do not edit `constants.generated.ts` by hand. Update substrate, run
  `npm run compile`, commit the regenerated file.
- Do not duplicate substrate-frontmatter validation here; it belongs in
  `scripts/compileContent.ts`.
- Do not extract `scripts/compileContent.ts` into a shared package with
  `danmercede.online`. Both surfaces have intentionally different mappers,
  type targets, and validation budgets. A shared package was explicitly
  declined at Spec 5 design checkpoint.
- Keep `constants.ts` for static site constants only; the only `THOUGHTS`
  reference is the re-export from `./constants.generated`.

## Commands

| Command | Effect |
|---|---|
| `npm run compile` | regenerate `constants.generated.ts` from substrate (fail-open) |
| `npm run compile -- --strict` | strict-mode compile (fail-loud) |
| `npm test` | run `tsx --test` over the test files listed in `package.json` (explicit list, see below) |
| `npm run build` | runs `prebuild` (= compile) then `vite build` |
| `npm run dev` | Vite dev server |

`npm test` runs an explicit file list, not a glob. A new `tests/*.test.ts` file
does nothing in CI until it is added to the `test` script in `package.json`.
After adding one, check that the reported test count rose by the number of new
tests; an unchanged count means the new guard is not running.

### Keep rendered pages hydratable

Every published route ships its real page render in the initial HTML and the browser
hydrates it (the rendered-route set; `specs/visible-initial-html-spec.md`). A
component must not read `window`, `document`, the clock, or randomness while it
renders: do that in an effect. A render-time read either breaks the build-time
render or makes the browser's first render differ from the shipped markup, and
React then discards and rebuilds the page. `npm run test:built` renders every
published route twice and fails on any difference; production reports a
`hydration_error` analytics event when React recovers from a mismatch.

## Estate Authority

See `orion-estate-audit/AGENTS.md` for cross-repo doctrine. This repo is a
personal-brand surface under `personal-brand/dan-mercede/`. Its admission and
canonical home are tracked in
`orion-estate-audit/estate_home_registry.yaml` (row
`personal-brand-dan-mercede-web`) and the
`dan_mercede_personal_brand_repo_contract_20260318.md` repo contract.
