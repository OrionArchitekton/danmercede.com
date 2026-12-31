# danmercede.com

Personal brand and authority site for Dan Mercede — a React single-page app positioning his systems-architecture and governed-AI work.

**Live:** https://www.danmercede.com/

The site presents Dan Mercede's professional identity ("Systems & Intelligence"), his work on governed AI operating systems, and the surrounding ecosystem of ventures. It includes writing, a ventures overview, downloadable resources and case studies, and a way to get in touch. It is a client-side site with no backend.

---

## Stack

- React 19 + React Router DOM 7 (`BrowserRouter`, clean paths — no hash routing)
- TypeScript ~5.8
- Vite 6 (bundler, dev server)
- D3 7 — used only for the animated SVG "constellation" background
- lucide-react — icons
- Tailwind CSS - built locally at build time via the `@tailwindcss/vite` plugin
- Hosted on Vercel

There is no backend and no live API. Site copy lives in `constants.ts`, while compiled content and metadata modules (`constants.generated.ts`, `constants.guides.generated.ts`, `constants.notes.generated.ts`, `constants.notes.index.ts`, and `constants.meta.generated.ts`) are generated from source content by `scripts/compileContent.ts`, `scripts/compileGuides.mjs`, `scripts/compileNotes.mjs`, and `scripts/compileMetaIndex.ts`.

---

## Local development

Prerequisites: Node 20 and npm. One test in `npm test` also needs `python3`.

```bash
git clone https://github.com/OrionArchitekton/danmercede.com.git
cd danmercede.com
npm install
npm run dev      # starts Vite on http://127.0.0.1:3000, on this computer only
```

Other scripts:

```bash
npm run build    # production build, output to ./build
npm run preview  # serve the production build locally
```

Test scripts: `npm test` (unit suite), `npm run test:extractability` (passage-extractability linter) and `npm run test:built` (checks the built output in `./build`). CI runs `npm ci`, `npx tsc --noEmit`, `npm test`, `npm run build` and `npm run test:built` on Node 20.

---

## Environment variables

None are required to run, build, or deploy the site.

The unused `GEMINI_API_KEY` / `process.env.API_KEY` defines left over from the project's Google AI Studio origin were removed on 2026-09-29; no code read them.

---

## Deploy

Deployed on Vercel.

- Build output directory: `build` (set in both `vite.config.ts` and `vercel.json`).
- SPA fallback: all paths rewrite to `/index.html` so client-side routes resolve.
- Redirects defined in `vercel.json`:
  - apex `danmercede.com` → `https://www.danmercede.com/` (permanent)
  - `http` → `https` (permanent)
  - `/contact` → `/connect`, `/terms` → `/legal`, `/resources` → `/thoughts`
  - `/readiness-scan` → `https://www.orionintelligenceagency.com/readiness-scan`

The canonical surface is the `www` host (`https://www.danmercede.com/`), matched by the apex redirect and the structured-data URLs in `index.html`.

---

## Pages

| Route | Page |
|-------|------|
| `/` | Home |
| `/about` | About |
| `/ecosystem` | Ecosystem — ventures and how they relate |
| `/thoughts` | Thoughts — dated writing feed |
| `/proof` | Proof — downloadable resources and case studies |
| `/case-studies/:slug` | Individual case study |
| `/connect` | Connect — contact (static `mailto:contact@danmercede.com`) |
| `/legal`, `/privacy`, `/imprint` | Legal pages |

Content highlights:

- **Thoughts** - a dated writing feed (posts generated into `constants.generated.ts` by `scripts/compileContent.ts`).
- **Ecosystem** — ventures Dan is involved in, including links out to Orion Intelligence Agency and other sites.
- **Proof**: openly downloadable PDFs and DOCX (speaking one-sheet, engagement sheet, reference architectures, case-study template). All proof assets are open; there is no capture gate. Source files live in `public/assets/`.
- **Calls to action** — e.g. "Book a Runtime Governance Readiness Scan," linking to orionintelligenceagency.com.

This is a marketing, portfolio, and lead-generation site. Contact runs through a static `mailto:` link; there is no form handler or backend.

---

## Project structure

```
.
├── App.tsx              # routes and all page components
├── constants.ts         # site content: nav, ventures, thoughts, resources, case studies
├── types.ts             # shared TypeScript interfaces
├── index.tsx            # React entry point
├── index.html           # HTML shell, schema.org metadata
├── components/          # shared UI components
├── public/              # static assets, icons, sitemap, robots.txt
│   └── assets/          # downloadable resources (PDF/DOCX/PPTX) and diagrams
├── vite.config.ts       # Vite config (build outDir, dev server, aliases)
├── vercel.json          # Vercel redirects, SPA rewrite, caching headers
├── package.json         # Project dependencies and scripts
└── .github/workflows/   # CI
```

---

## Ecosystem context

`danmercede.com` is Dan Mercede's one personal site and the only authority for his identity. This repo is its source.

Earlier satellite domains were folded into it in December 2026. They only redirect here. Do not treat any other domain as identity verification for Dan Mercede. The rules are in [docs/identity-contract.md](docs/identity-contract.md).

Product and platform sites (e.g. Cosmocrat, Orion Apex Capital) are maintained in separate repositories.

---

## CI

GitHub Actions run on push and pull request to `main`:

- **build** — `npm ci` + `npm run build` on Node 20 (`.github/workflows/ci.yml`)
- **gitleaks** — secret scanning (`.github/workflows/gitleaks-scan.yml`)
- **required-checks-fail-closed** - gate requiring `build`, `gitleaks` and `extractability` to pass (`BASE_REQUIRED_CHECKS: "build,gitleaks,extractability"`)

## Contributing

This is a personal site. External issues and pull requests are not accepted; internal automation PRs are gated by the CI checks above.

## License

No license is currently provided. All rights reserved unless a `LICENSE` file is added.

© 2026 Dan Mercede
