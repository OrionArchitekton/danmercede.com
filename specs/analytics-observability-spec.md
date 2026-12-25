# Analytics & Observability — Spec

## Problem
danmercede.com (and the sibling danmercede.online) publish continuously but ship **no
instrumentation**: no traffic analytics, no search-performance visibility, no Core Web
Vitals signal, and no synthetic check that a served page self-identifies correctly. We are
"flying blind" — unable to see what content earns attention, what ranks, or whether a deploy
silently degraded a page. The site is a `react-router` SPA on Vercel; crawlers and verifiers
do not execute JS, and a non-existent route returns **HTTP 200** (the SPA shell) while
self-canonicaling to root (the documented soft-404 trap).

## Approach (chosen)
Instrument from the **app layer**, not the static `<head>`, so the carefully test-guarded
SEO head and `injectRouteMeta` prerender are untouched, and no measurement ID is committed:

- **Google Analytics 4** loaded by a React `<Analytics>` component, **gated on
  `import.meta.env.VITE_GA_MEASUREMENT_ID`**. Absent/blank/malformed ID → the component is a
  no-op (so dev, preview, and any unconfigured deploy emit zero analytics). GA runs in
  **Consent Mode v2** with analytics granted, all ad signals denied, IP anonymized, and
  `send_page_view:false` — SPA route changes fire `page_view` manually off `useLocation`.
- **Vercel Web Analytics + Speed Insights** (privacy-friendly, cookieless) via the official
  React components for the traffic cross-check and the Core Web Vitals (LCP/CLS/INP) feed that
  directly informs SEO ranking. Gated on the same production-only `VITE_GA_MEASUREMENT_ID`
  switch as GA4, so they mount nothing on dev/preview — no preview telemetry.
- **Google Search Console**: verified by **DNS TXT (domain property)** — correct for a
  no-JS-verifiable SPA — then the existing `sitemap.xml` is submitted. No code; runbook-driven.
- **Synthetic observability**: extend the existing daily `prod-smoke` monitor to assert each
  monitored URL's **served self-canonical matches the requested URL**, closing the soft-404 gap.
- **AEO**: add `public/llms.txt` (the personal sites currently serve none; the business sites do).

## Single source of truth
`analytics/gaConfig.ts` holds `resolveGaConfig(measurementId)` — the one place that decides
whether GA runs and with what consent/config. The component imports it; tests assert it. The
GA enable/no-op decision cannot drift from what is tested.

## Scope
- **In (.com):** `analytics/gaConfig.ts`, `components/Analytics.tsx` wired once into `App`,
  `@vercel/analytics` + `@vercel/speed-insights` deps (+ lockfile), `public/llms.txt`,
  `.env.example`, the `prod-smoke.yml` canonical assertion, tests, runbook, this spec.
- **Out:** substrate/content; the SEO `<head>` and `injectRouteMeta`; `vercel.json` routing/redirects;
  any cookie-consent **banner** (operator chose no-banner Consent-Mode posture); GA property /
  GSC property creation (operator-only, Google-account-bound — see runbook).

## Acceptance criteria
1. With **no** `VITE_GA_MEASUREMENT_ID`, the served site loads gtag **zero** times and pushes no
   GA events (verifiable: no `googletagmanager.com/gtag/js` request).
2. With a valid `G-XXXX` id set, gtag loads **once**, a `consent default` is set with
   `analytics_storage:'granted'` and `ad_storage/ad_user_data/ad_personalization:'denied'`, and a
   `page_view` fires on **initial load and on each in-app route change** (no double-count).
3. `resolveGaConfig` returns `null` for undefined/empty/whitespace/malformed ids and a correct
   config object only for a well-formed GA4 id (`G-` + alphanumerics).
4. The live integrations are GA4 and the Cloudflare Web Analytics beacon. GA4 is gated on
   `VITE_GA_MEASUREMENT_ID`: dev and preview deploys mount nothing and emit nothing (no preview
   telemetry); production loads it once. The Cloudflare beacon has its own, independent gate,
   `VITE_CF_BEACON_TOKEN`: it stays off unless that value is a 32-hex token, and it does not
   depend on the GA id in either direction. The Vercel Web Analytics and Speed Insights
   components in `components/Analytics.tsx` are null stubs since 1abc3e66: they render nothing
   and send nothing, whatever the env or the Vercel project settings say.
5. `public/llms.txt` exists, begins with `# Dan Mercede`, advertises the canonical origin, and
   points at the `/thoughts`, `/guides`, and `/works` surfaces.
6. The daily synthetic monitor fails if any monitored URL serves a self-canonical that does not
   resolve to the requested URL (soft-404 / wrong-canonical regression).
7. The existing SEO head, prerender, sitemap, and all current tests remain green; `npm ci` succeeds
   (lockfile in sync); `npm run build` succeeds.
8. When the browser sends Global Privacy Control or Do Not Track, neither GA4 nor the
   Cloudflare beacon loads and no page view or event is sent. The site works the same.
   This holds for a signal that is there when the page loads. One that is switched on
   during a visit counts from the next page load.
   Known limit: the pages are static, so only a signal the browser shows to the page
   (`navigator`) counts. A setup that sends `Sec-GPC` or `DNT` only with the request is not
   recognized.
9. A referrer that matches a recognized pattern of a phone number or an address in its
   hostname, that splits a phone number over its port, path and campaign tags, or that
   cannot be read, is not sent: GA4 receives `(redacted)` and the beacon stays off. Known
   limits: unusual spellings that match no pattern still pass. GA4's own page address
   (`page_location`, `page_path`) is read joined too: when a phone number is split over the
   path and the campaign tags, every campaign tag with a digit is dropped and the path
   stays. A word between the digits still separates two numbers. A campaign tag that holds an
   email address is dropped before the joined check, so when a number is split over that
   tag, its other digits still reach GA4
   (`https://news.example:555/010?utm_source=0199-example%40example.com` is sent as
   `https://news.example:555/010`).

## Test seams
- **Unit (node `tsx --test`):** `resolveGaConfig` (gating + consent shape) and `llms.txt`
  presence/shape — `tests/analytics.test.ts`, added to the `npm test` file list. (The DOM-bound
  gtag injection and route-change firing are not unit-testable in the node harness; they are
  covered by `npm run build` succeeding + live verification per the runbook.)
- **Synthetic (CI cron):** `prod-smoke.yml` against live prod — the canonical-resolves assertion.

## Rollout / verification / rollback
- **Rollout:** before the merge, check Cloudflare automatic setup (runbook Step 5, item 0): if the
  hostname is proxied and automatic setup is on, set it to JS snippet installation first, because the
  new page CSP allows Cloudflare's script host and an edge-injected beacon would load outside the
  `VITE_CF_BEACON_TOKEN` gate, where the rollback cannot stop it. Then merge → set
  `VITE_GA_MEASUREMENT_ID` in Vercel (Production) → redeploy; verify GSC via DNS TXT and submit the
  sitemap. For the Cloudflare beacon, set `VITE_CF_BEACON_TOKEN` (Production) and redeploy (runbook
  Step 5). Nothing to enable for Vercel Web Analytics or Speed Insights: their
  components are null stubs since 1abc3e66.
- **Verify (mechanism):** GA4 Realtime shows the verifying session; `view-source` shows no GA when the
  env is unset on preview; `prod-smoke` run is green with the canonical assertion active.
- **Verify (outcome):** GA4 reports route-level page_views; GSC shows the sitemap read + impressions
  accruing; once the beacon token is set, Cloudflare Web Analytics shows page loads and Core Web
  Vitals for danmercede.com. (Vercel Speed Insights shows nothing: its component is a null stub.)
- **Rollback:** unset `VITE_GA_MEASUREMENT_ID` in Vercel (instant no-op) and/or revert the PR. No data
  migration, no routing change to undo. This does NOT stop the Cloudflare beacon: to stop it, also
  unset `VITE_CF_BEACON_TOKEN` in Production and redeploy (see the runbook's beacon rollback).
