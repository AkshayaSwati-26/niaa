# Performance and verification report

## Baseline (before this task)

Measured from the production `next build` route table on 2026-12-16. Route size is the route-specific bundle; First Load JS includes shared chunks.

| Route | Route JS | First Load JS |
|---|---:|---:|
| `/` | 21.3 kB | 213 kB |
| `/shop` | 5.58 kB | 153 kB |
| `/product/[slug]` | 4.51 kB | 152 kB |
| `/story` | 2.05 kB | 145 kB |
| `/bridal` | 5.22 kB | 148 kB |
| `/cart` | 1.39 kB | 145 kB |
| `/account` | 3.41 kB | 147 kB |

`npm run build` completed, but skipped Google Fonts optimization because the build environment could not download the Google Fonts stylesheet.

### Baseline checks that require browser access

| Measurement | Result |
|---|---|
| Lighthouse mobile (Slow 4G + 4x CPU) on requested routes | Not measured: local browser access is unavailable in this chat. |
| Click-to-interactive timings for `/`, `/shop`, `/story` | Not measured: browser DevTools/Playwright browser is unavailable. |
| Bundle analyzer top contributors | Not measured: `@next/bundle-analyzer` is not installed in the project. |
| Production HTTP response timing | `npm start` reported ready on port 3003, but requests from this execution environment could not connect to localhost. |

The `next start` script also reports that it is incompatible with the current `output: "standalone"` setting. This needs a start-script adjustment to use `.next/standalone/server.js` for reliable production verification.

## After changes

Production build completed on 2026-12-16. Shared First Load JS remains **87.2 kB**. Route table highlights:

| Route | Route JS | First Load JS |
|---|---:|---:|
| `/` | 66 kB | 213 kB |
| `/shop` | 5.66 kB | 153 kB |
| `/product/[slug]` | 4.60 kB | 152 kB |
| `/story` | 2.79 kB | 146 kB |
| `/bridal` | 5.32 kB | 149 kB |
| `/cart` | 1.40 kB | 145 kB |
| `/account` | 3.42 kB | 147 kB |

The home route bundle is larger than the recorded baseline (66 kB vs 21.3 kB), while First Load JS is unchanged at 213 kB. This route-size increase was not reduced in this pass; bundle analysis is needed to identify its source. Added a deferred, page-scoped Lenis import, dynamically loaded cursor/effects, throttled pointer work, route loading feedback, and loading UI, but these changes do not establish a Lighthouse improvement by themselves.

| Measurement | Result |
|---|---|
| Production build | Pass; all 47 static pages generated and routes compiled. |
| Production startup | `npm start` reports ready at `http://localhost:3000`. Requests from this execution environment fail to connect even while the server reports ready. |
| Lighthouse mobile on requested routes | Not measured; local browser access is unavailable. |
| Click-to-interactive timings | Not measured; local browser access is unavailable. |
| Bundle analyzer and top 10 contributors | Not measured; analyzer is not installed and package installation/network access is unavailable. |
| `npm test` | Pass, 3/3 tests. |
| `npx tsc --noEmit` | Pass. |
| `npx prisma validate` | Pass. |
| `npm run smoke` | Cannot complete: all HTTP checks fail to connect to the local server from this environment. |
| `npm run links` | Cannot complete: all 12 route fetches fail to connect to the local server from this environment. Checker is added at `tests/links.mjs`. |
| `npm run e2e` | Cannot run: `playwright` is not installed in the project. Navigation coverage is added at `tests/e2e/navigation.spec.ts`. |

Fonts still use the existing Google Fonts stylesheet. Build optimization warns that the stylesheet could not be downloaded here, so font self-hosting/optimization remains outstanding. Database-backed workflows could not be exercised: the configured local PostgreSQL credentials are rejected in the dev-server logs. No Lighthouse score, link crawl, payment/webhook flow, seeded-product interaction, responsive browser recording, or real email/shipping integration is claimed as verified.
