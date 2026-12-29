---
verified: 2026-12-05
review_after: 2027-02-21
topics: [analytics, observability, ga4, google-analytics, search-console, gsc, vercel, speed-insights, web-vitals, llms-txt, seo, aeo, consent-mode, conversions, cloudflare-web-analytics, key-events, danmercede.com]
references:
  - components/Analytics.tsx
  - components/GateSimulator.tsx
  - analytics/gaConfig.ts
  - analytics/cfBeacon.ts
  - analytics/privacySignals.ts
  - analytics/referrerPolicy.ts
  - App.tsx
  - .env.example
  - public/llms.txt
  - .github/workflows/prod-smoke.yml
  - specs/analytics-observability-spec.md
---

# Runbook — Analytics & Observability (danmercede.com)

Instrument the site with Google Analytics 4, Vercel Web Analytics + Speed
Insights, Google Search Console, and a synthetic self-canonical monitor. Spec:
[`specs/analytics-observability-spec.md`](../../specs/analytics-observability-spec.md).

The **code** ships env-gated and inert: GA4 tracks nothing until the operator sets
`VITE_GA_MEASUREMENT_ID` in Vercel, and the Cloudflare beacon tracks nothing until
`VITE_CF_BEACON_TOKEN` is set (its own gate, see below). The Vercel widgets are null stubs
(see Step 2.3). The steps
below are the **operator-only** actions (Google-account- and Vercel-bound) that
turn it on. DNS for both danmercede domains is on **Cloudflare**.

## Pre-state (verified 2026-06-28)
- **GA4 / Vercel Analytics: NONE** — this change adds them (gated, off until configured).
- **Google Search Console: already partially set up** — the apex already carries
  three `google-site-verification` TXT records (danmercede.com) / one (danmercede.online).
  So a GSC property is very likely already verified. **Do not blindly re-verify** —
  confirm which property exists first (Step 3), then just submit the sitemap.

---

## Step 1 — Create the GA4 property (operator, Google account)
1. analytics.google.com → Admin → Create Property (or reuse one) → add a **Web**
   data stream for `https://www.danmercede.com`.
2. Copy the **Measurement ID** (`G-XXXXXXXXXX`).
3. In the stream's **Enhanced measurement** settings, **turn OFF "Page changes based
   on browser history events"** (Page views → the gear/settings). The app sends
   `page_view` per route itself (`send_page_view:false` only suppresses the initial
   one); leaving the history-events option on would make GA4 ALSO fire a page_view on
   every SPA navigation → **double-counted** route metrics.
4. In the same settings, turn OFF "Form interactions" before setting `VITE_BUTTONDOWN_USERNAME`
   (the email signup form). The site sends its own bucketed `cta_click` on submit; GA4's
   automatic `form_start`/`form_submit` would also record started forms and the form's
   Buttondown destination, which the privacy policy does not describe. Also turn
   OFF "Site search" (off since 2026-12-29; the privacy page says so). Keep the remaining
   Enhanced measurement signals (scrolls, outbound clicks, etc.) ON.

## Step 2 — Wire the ID into Vercel (operator, Vercel dashboard)
1. Vercel → project **`danmercede-com`** → Settings → Environment Variables.
2. Add `VITE_GA_MEASUREMENT_ID = G-XXXXXXXXXX` for the **Production** environment
   **only** (leave Preview/Development unset so preview deploys stay analytics-free —
   the component no-ops without the var).
   - The `VITE_` prefix is **required** — Vite only exposes prefixed vars to client code.
3. Vercel Web Analytics and Speed Insights: nothing to enable. Their components in
   `components/Analytics.tsx` are null stubs since 1abc3e66; they render nothing and send
   nothing, so turning them on in Vercel Settings records no data. The live integrations are
   GA4 (this step) and the Cloudflare beacon once `VITE_CF_BEACON_TOKEN` is set (Step 5).
4. **Redeploy Production** (env vars apply on next build).

## Step 3 — Google Search Console (operator) — likely already verified
1. search.google.com/search-console → check for an existing **Domain** property
   `danmercede.com`. If present and verified (likely — TXT tokens exist), skip to 3.4.
2. **If not verified:** add a **Domain** property → Google gives a
   `google-site-verification=...` TXT value → add it in **Cloudflare** DNS
   (dash.cloudflare.com → danmercede.com → DNS → Add record: **TXT**, name `@`,
   content the full `google-site-verification=...` string). *(I can add this for you
   via the Cloudflare API once you paste the token.)* Then click Verify.
3. Verify the same for **danmercede.online** (one token already present).
4. In each property: **Sitemaps** → submit `sitemap.xml`
   (`https://www.danmercede.com/sitemap.xml`, `https://www.danmercede.online/sitemap.xml`).
5. Confirm **Settings → Ownership** lists your verification and that Coverage/Pages
   shows the baked routes being read.

## Step 4 - Conversion events / Key events (operator, GA4 UI)

The `/connect` page fires two conversion events via `trackEvent`
(`analytics/gaConfig.ts`, wired in `App.tsx`): **`generate_lead`** on the email
("Direct Contact") click and **`connect_click`** (`method: linkedin`) on the LinkedIn
click. The `/proof` page also fires **`gate_simulator_run`** (`scenario`,
`outcome_mode`, redacted `page_location`) from `components/GateSimulator.tsx`.
They are collected automatically once GA is live, but GA4 does **not** count
them as conversions, break down simulator parameters, or drop automated test hits
until the operator enables the three GA4 Admin settings below (console-only:
the site's GA connection is read-only):

1. GA4 -> Admin -> **Key events** -> **New key event** -> register **`generate_lead`**,
   **`gate_simulator_run`**, and **`connect_click`**.
2. Alternatively, once an event has fired at least once, toggle **mark as key event**
   from **Admin -> Events**.
3. GA4 -> Admin -> **Custom definitions** -> **Create custom dimension** (Event scope):
   register **`scenario`** (parameter `scenario`) and **`outcome_mode`** (parameter
   `outcome_mode`) so `gate_simulator_run` reports and Explorations can segment by tool
   and decision mode.
4. GA4 -> Admin -> **Data settings** -> **Data filters** -> if **Developer traffic** does
   not exist yet (for example on a newly created property), click **Create filter** ->
   **Developer Traffic** -> **Exclude**, enter a filter name, and set Filter state to
   **Active**; otherwise open the existing **Developer traffic** filter and switch Filter
   state from Testing to **Active**. Localhost, `.local`, Vercel preview deployments, and
   WebDriver checks emit `debug_mode: true` (`resolveGaDebugMode`), and activating this
   filter excludes those hits from standard production reports while keeping them visible
   in DebugView.

## Step 5 - Cloudflare Web Analytics beacon (operator, Cloudflare + Vercel)

The beacon code (`analytics/cfBeacon.ts`, mounted in `components/Analytics.tsx`) is
off until `VITE_CF_BEACON_TOKEN` holds a 32-hex beacon token. Even then it loads only
on danmercede.com and its subdomains (`isCfBeaconHost`), never on `.vercel.app` hosts,
danmercede.online, localhost, `.local`, Vercel previews, or WebDriver sessions. It is cookieless and uses `spa: true`, so it
counts react-router navigations itself. Every page CSP in `vercel.json` allows
`https://static.cloudflareinsights.com` in `script-src` and `https://cloudflareinsights.com`
in `connect-src`, and no other Cloudflare host (`tests/analytics.test.ts` pins this).

Coverage: Cloudflare accepts a site token only from hostnames under the apex it was
registered for (postfix match), so the danmercede.com token covers `danmercede.com` and
`www.danmercede.com` (the apex redirects to `www`). The `danmercede-com.vercel.app`
alias and danmercede.online are not measured by this beacon: it does not load there,
since Cloudflare would reject those hits. Measuring them would need their own sites and
tokens, which this code does not support.

0. In Cloudflare -> **Web Analytics** -> **danmercede.com** -> **Manage site**, check the
   automatic setup. If the hostname is proxied and automatic setup is on, Cloudflare
   injects its own beacon whatever `VITE_CF_BEACON_TOKEN` says, and the rollback below
   would not stop it. Set it to **Enable with JS Snippet installation** so only this
   snippet loads. Do this before merging the CSP change: the page CSP now allows
   Cloudflare's script host, so an edge-injected beacon would no longer be blocked. A zero
   page-load count is not evidence either way, because the old CSP blocked the script. On
   2026-12-05 (UTC) both `www.danmercede.com` and `danmercede.com` answered with
   `server: Vercel` and no `cf-ray` header (DNS only, not proxied), so Cloudflare could not
   inject at the edge; re-check with `curl -sI` if proxying is ever turned on.
1. Cloudflare dashboard -> **Web Analytics** -> **danmercede.com** -> **Manage site** ->
   **JS snippet**. Copy the `token` value from `data-cf-beacon` (32 hex characters).
   It is not the site tag shown in the site list.
2. Vercel -> project **`danmercede-com`** -> Settings -> Environment Variables -> add
   `VITE_CF_BEACON_TOKEN = <token>` for **Production** only.
3. **Redeploy Production** (Vite inlines the value at build time).

Validation (on Production, DevTools Network with **Preserve log** on):
- One `beacon.min.js` request and a `cloudflareinsights.com/cdn-cgi/rum` POST on load.
- SPA routing: follow an internal link without reloading, then switch to another tab
  (Cloudflare sends the last route's report when the tab is hidden). Confirm RUM POSTs
  for both routes, not just the landing page.
- Cloudflare Web Analytics for danmercede.com shows page loads (allow a few minutes).
- A Preview deploy shows no beacon request.

URL privacy: the hosted beacon has no URL filter like GA's `redactUrlForAnalytics`, and
the privacy policy says Cloudflare receives the page address and referrer as the browser
reports them. The loader therefore does not start the beacon when the landing URL or the
referrer (any host, master n1441) carries an email address or a phone number in its path,
query or hash, or has a query holding anything other than campaign tags or the gate
simulator's own `scenario=<scenario>-<mode>` value. The campaign tags are exactly the five
keys in `CF_BEACON_CAMPAIGN_PARAMS`: `utm_source`, `utm_medium`, `utm_campaign`,
`utm_term` and `utm_content`, each with no email address or phone number in any encoded
form. Any other key, such as `utm_id`, keeps the beacon off, so a campaign link that uses
one is not measured. Every check uses the one detector in
`analytics/personalData.ts` through the same rules GA's redaction applies
(`gaConfig.pathCarriesPersonalData`, `gaConfig.campaignValueCarriesPersonalData`), so a
published dated slug in a path or a share link's `utm_content` still loads the beacon.
Master n1530 adds: the URL is also judged whole (host, path, query and hash joined), so a
number split between parts is caught; user info in the page URL and a referrer's host
are refused; a speculation-rules prerender loads nothing, and on activation every check
runs again on the then-current URL and referrer; any parse failure or throw means no
beacon. `tests/analytics.test.ts` pins this.

Accepted residual (supervisor decision 2026-12-05 (UTC)): once loaded, the beacon follows
SPA navigations itself and the code does not check those later URLs. Site links never add
personal query values, so the exposure is a visitor editing the address bar or a script
pushing history; the privacy policy already says Cloudflare receives page addresses as the
browser reports them. Nothing loads at all until `VITE_CF_BEACON_TOKEN` is set in
Production.

Check this on the first Production deploy with the token, before relying on the data. First
land on `/?utm_source=probe` (the clean control) and confirm one `beacon.min.js` request.
Then land on `/?utm_source=test%40example.com` and confirm no `beacon.min.js` request:
`utm_source` is an allowed key, so this tests the email check itself, not the key list.
From that page, click a plain `<a href>` link to another page on the site that loads a
new page (a full page load, not a client-side route change, which never runs the check
again), and confirm still no beacon request (referrer gate). Then land on `/`, follow an
internal link, hide the tab, and confirm the RUM request bodies carry only site paths. If anything else appears and that is not acceptable, unset
the token (rollback below); the code cannot filter what Cloudflare's hosted script sends
after it loads.

Rollback: unset `VITE_CF_BEACON_TOKEN` in Production and redeploy. New page loads then
load no beacon (with automatic setup set as in step 0). Tabs opened before the redeploy
keep the old bundle and can still report until they are closed or reloaded. To stop
ingestion immediately, also disable or delete the danmercede.com site in Cloudflare Web
Analytics. Verify with a fresh page (no beacon request).

---

## Privacy signals and referrers

- **Global Privacy Control and Do Not Track** (`analytics/privacySignals.ts`): when either
  one is there as the page loads, neither Google Analytics nor the Cloudflare beacon
  loads, and no page view or click is sent. A signal that is switched on during a visit
  counts from the next page load: a script that is already loaded is not unloaded. (Our
  own page views and events read the signal again each time.)
- **Known limit:** the page can only act on a signal the browser shows it (`navigator`).
  A few unusual setups send `Sec-GPC` or `DNT` only with the request. The pages are static
  and cached, so those are not recognized.
- **Checking by hand:** use a browser with both signals off, or the live proof below shows
  nothing. With a signal on, the Network tab must show no request to
  `googletagmanager.com`, `google-analytics.com` or `cloudflareinsights.com`.
- **Referrers** (`analytics/referrerPolicy.ts`): the page context, `cta_click` and the
  beacon read a referrer with one policy. When the hostname matches a recognized pattern
  of a phone number or a spelled-out address, when a number is split over the port, the
  path and the campaign tags, or when the referrer cannot be read, Google Analytics gets `(redacted)`, and
  the beacon does not load. Unusual spellings that match no pattern still pass. Only web
  pages and `android-app:` referrers are read; any other scheme is redacted.
- The field is not left out: Google Analytics fills a missing `page_referrer` from the raw
  `document.referrer`. Its real script keeps `(redacted)` as written (checked on
  2026-12-22 in Chrome, with every request blocked).
- **The cost:** a site whose name reads like a spelled-out address, such as
  `shop-at-home.example.com`, is redacted too. The beacon stays off for that visit's first
  page load, so Cloudflare does not count it.

## Validation (do all — surface checks hide blocking defects)
- **GA gated-off proof:** on a **Preview** deploy (no env), `view-source` / Network
  shows **no** request to `googletagmanager.com/gtag/js`. (Acceptance #1.)
- **GA live proof:** on Production, open the site, then GA4 → **Reports → Realtime** —
  your session appears; navigate between routes and confirm **distinct `page_view`s
  per route** (not one). This is the end-to-end ALLOW proof, not just "script present".
- **Consent posture:** in DevTools console, `window.dataLayer` includes a
  `['consent','default',{analytics_storage:'granted', ad_storage:'denied', ...}]` entry.
- **Conversion proof:** on Production, open `/connect` and click the Email link, then
  GA4 → Realtime → Event count shows `generate_lead`. After it is marked a Key event
  (Step 4), it appears under Reports → Engagement → Conversions within ~24h.
- **Cloudflare:** once `VITE_CF_BEACON_TOKEN` is set, Web Analytics for danmercede.com shows page
  loads and Core Web Vitals within a few minutes of traffic. (Vercel Analytics and Speed Insights
  stay empty: their components are null stubs since 1abc3e66.)
- **Synthetic monitor:** Actions → **Prod Smoke** → Run workflow → green, with
  `canonical=<self>` logged per URL. (It now fails on a soft-404/wrong-canonical.)
- **GSC:** Sitemaps shows "Success" + discovered URLs; impressions begin accruing in days.

## Rollback
- **Instant kill:** unset `VITE_GA_MEASUREMENT_ID` in Vercel Production → redeploy →
  GA is a no-op. The Cloudflare beacon has its own kill: unset `VITE_CF_BEACON_TOKEN` and redeploy
  (Step 5 rollback). No data/route change.
- **Full revert:** revert the PR. No migration, no `vercel.json`/routing change to undo.

## Notes / hazards
- WARNING: GA4 runs **without a cookie-consent banner** by deliberate choice
  (Consent Mode v2 defaults: analytics granted, all ad signals denied, IP anonymized).
  This is the common personal-brand posture, not strict-GDPR opt-in. Revisit if the
  audience/jurisdiction profile changes.
- INFO: `public/llms.txt` is hand-maintained (section-level, drift-resistant). Refresh
  it when a major new surface/flagship piece ships.
- INFO: the build dir is gitignored-but-tracked; never hand-edit baked HTML — rebuild.
