# AGRIVA Repository Cleanup Audit

Status: In progress  
Working branch: `cleanup/agriva-navigation-and-duplicate-audit`  
Pull request: [#491 — Organize AGRIVA core navigation](https://github.com/agrivacombd/agriva/pull/491)

## Non-negotiable route preservation

The following public/service routes are protected. They must remain reachable and must not be deleted or redirected away as part of navigation cleanup:

| Route | Navigation tier | Decision |
|---|---|---|
| `/marketplace` | Primary | Keep |
| `/sell-harvest` | Primary | Keep |
| `/buyer-demands` | Primary | Keep |
| `/tools` | Primary | Keep |
| `/farms` | Primary | Keep |
| `/plant-market` | Secondary | Keep |
| `/jobs` | Secondary | Keep |
| `/transport` | Secondary | Keep |
| `/blog` | Secondary | Keep |

The route page files for all nine entries were confirmed in the repository tree on the working branch.

## Navigation change implemented

In `components/site/SiteChrome.tsx`:
- Primary navigation is limited to Marketplace, Sell Harvest, Buyer Demands, Tools, and My Farm.
- Plant Market, Jobs, Transport, and Blog are moved to a Secondary / More Services menu.
- Desktop uses a compact disclosure menu.
- Mobile drawer shows a clearly labelled secondary section.
- Active route highlighting is retained for primary and secondary destinations.
- Bangla and English labels are provided for both tiers.

No protected route implementation, user data, API, database migration, or production deployment was changed. The cleanup branch adds permanent redirects for the two redundant utility routes described below.

## Seller landing-page audit

Detailed findings: [AGRIVA-SELLER-LANDING-PAGE-AUDIT.md](./AGRIVA-SELLER-LANDING-PAGE-AUDIT.md).

- Inspected all seven seller-intent routes, the seller-intent content registry, sitemap policy, shared landing-page component, and seller application forms.
- Confirmed four seller-intent pages are indexable and three broad seller-intent pages are intentionally noindex and excluded from the sitemap.
- Confirmed the shared landing-page component and shared seller application form already avoid duplicated implementations.
- **No seller landing page or seller component was proven to be an exact duplicate. No seller route or component was deleted.** Distinct harvest, Marketplace, Plant Market, dealer, seed, and wholesale journeys are preserved.

## Duplicate candidates — audit only, no deletion approved

| Candidate | Initial finding | Next verification |
|---|---|---|
| `/contact` vs `/contact-us` | `/contact` was a 782-character generic placeholder; `/contact-us` is the full contact page and is the only contact route in the sitemap. | **Resolved in this branch:** remove placeholder page and permanently redirect `/contact` to `/contact-us`. Check production analytics/Search Console before release. |
| `/krishi-calculator`, `/agriculture-calculators`, `/tools` | `/krishi-calculator` and `/agriculture-calculators` list the same six calculators with near-identical guidance; `/tools` is a broader hub with AI, farm and market tools. | **Resolved in this branch:** keep `/tools` and the bilingual `/agriculture-calculators` directory; remove `/krishi-calculator` page, add a permanent redirect to `/agriculture-calculators`, and remove its sitemap entry. Verify production analytics/Search Console before release. |
| Seller landing pages | Multiple seller-intent routes exist. | Compare page content, conversion intent, canonical metadata, campaign links and organic search performance. Preserve unique SEO landing pages. |
| PostCSS config files | Both files registered Tailwind and Autoprefixer; the active `postcss.config.js` uses Tailwind's automatic `tailwind.config.js` discovery, while the CJS file only repeated the same plugins with an explicit path. | **Resolved in this branch:** retain `postcss.config.js` and remove duplicate `postcss.config.cjs`; validate with CI build. |
| ESLint config files | ESLint 9 is installed, CI runs `eslint .`, and `eslint.config.mjs` defines the flat config. No legacy-config opt-out was found in the inspected CI/package scripts. | **Resolved in this branch:** retain `eslint.config.mjs` and remove obsolete `.eslintrc.json`; validate with CI lint. |
| Netlify deployment files | `netlify.toml` and `README-NETLIFY.md` coexist with Vercel config. | Confirm active deployment and any required Netlify workflows before removal. |

## Safety rules

1. Do not delete any of the nine protected routes.
2. Do not delete applied Supabase migrations or rewrite migration history.
3. Do not remove dependencies, scripts, assets, or configs based only on filename or static search.
4. Before consolidating a route, check inbound links, sitemap, canonical tags, structured data, analytics and external search traffic.
5. Use 301 redirects only after confirming the destination provides equivalent user intent.
6. No production database writes, migrations, secret changes, payment actions, or production deployment changes are in scope.
7. Merge only after CI, responsive browser QA, route smoke tests and review.

## Validation checklist

- [x] All nine protected route page files exist on the working branch.
- [x] Bangla navigation has five primary and four secondary entries.
- [x] English navigation has five primary and four secondary entries.
- [x] Desktop and mobile navigation render the secondary group.
- [x] Production build passes on Vercel Preview for commit `2365e669849694776401c03380160bd9fb30c3fc` (206 static pages generated).
- [x] ESLint passes in the successful AGRIVA CI quality job for the same commit.
- [x] Admin browser QA passed on 390/768/1024/1440px, including no horizontal overflow and no uncaught browser runtime errors; desktop/mobile screenshots reviewed. This is Admin-only QA, not a full public-site visual audit.
- [x] All nine protected URLs return HTTP 200 on the current Preview: `/marketplace`, `/sell-harvest`, `/buyer-demands`, `/tools`, `/farms`, `/plant-market`, `/jobs`, `/transport`, `/blog`.
- [x] Seller landing-page and seller component audit completed; no unproven seller deletions made.
- [x] Dependency audit remediation completed on PR branch: `cross-spawn@7.0.6` → `7.1.0` (critical GHSA-ghv9-86vm-4v8m) and `minimatch@11.0.1` → `11.0.8` (high GHSA-cf2h-pxjq-68xw plus moderate GHSA-c859-jr93-m5j4). Both are development-only dependencies. Regenerated lockfile via npm, then `npm ci`, full `npm audit`, production-only audit, selected regression tests, lint, TypeScript and production build all passed in GitHub Actions run 46969861105. Full npm audit now reports 0 vulnerabilities.
- [ ] SEO redirect destination verified in Preview: `/contact` resolves to `/contact-us` and `/krishi-calculator` to `/agriculture-calculators`. The fetch layer follows same-origin redirects and only exposes final HTTP 200 with `x-matched-path` set to the destination; it does not expose the original status. Confirm the actual Next.js permanent redirect response (normally 308) with an unfollowed HEAD/GET request before release.
- [ ] Duplicate-route redirect smoke test passes in CI (workflow suite passed; a dedicated status-code assertion still needs explicit evidence).


## Latest Preview QA evidence — 2026-12-03

- Vercel Preview deployment: https://agriva-p8g6-5s6bvuob4-agriva1.vercel.app
- Deployment ID: `dpl_4cmQjsnMEo3rCwknTa9n3pwzMYEn`; state `READY`; source commit `2365e669849694776401c03380160bd9fb30c3fc`.
- All three GitHub workflows for the source commit completed successfully: AGRIVA CI, Plant Market Release Gate, and AGRIVA Bulk Crop Autocomplete Checks.
- Preview HTTP smoke checks returned 200 for all nine protected routes. Buyer Demands HTML contains FAQPage JSON-LD; the rice article displays author label `AGRIVA` and retains FAQPage schema.
- Preview robots.txt and sitemap.xml return 200. Vercel adds `X-Robots-Tag: noindex` to Preview responses; this is expected for a preview environment and is not evidence of Production indexing behavior.
- Netlify config and README remain present and describe a Node 20 Netlify build path. No evidence was found in this audit that Netlify is actively used or safe to remove; retain both until deployment ownership is confirmed.
- Vercel build emitted an npm warning for 2 vulnerabilities (1 high, 1 critical). Do not run blanket `npm audit fix`; identify the exact advisory, dependency path, and compatible patch first.


## Accessibility and dependency follow-up — 2026-12-03

- Downloaded and inspected the `agriva-browser-qa-evidence` artifact from successful CI run 46965040928 (source code commit `2365e669849694776401c03380160bd9fb30c3fc`). The Admin route matrix covered 15 routes at 4 widths (60 axe snapshots). Automated axe WCAG 2.2 AA scan reported one serious color-contrast rule violation on 4 snapshots: `/admin/plant-market-applications` and `/admin/seller-applications`, at 390px and 1440px. The shared 10px label color `#779080` on `#f7fbf5` had contrast 3.29:1, below 4.5:1.
- Fixed the shared Admin application label color in `components/admin/ApplicationManagement.tsx` from `#779080` to `#526b5c` (computed contrast 5.55:1 on `#f7fbf5`). New commit: `9f42b860de7742ea608e11ebb015958cfc090aef`. Re-run the authenticated Admin axe scan in CI to confirm zero violations after this fix.
- Dependency audit job logs confirm `npm audit --omit=dev --audit-level=moderate` found **0 production vulnerabilities**. Full audit reports 1 critical and 1 high package-level finding, both in development dependencies: `cross-spawn@7.0.6` (Windows batch-file command injection; GHSA-ghv9-86vm-4v8m; fixed in 7.1.0) and `minimatch@11.0.1` (GHSA-cf2h-pxjq-68xw; fixed 11.0.7, and GHSA-c859-jr93-m5j4; fixed 11.0.8). The minimatch override is currently pinned to 11.0.1. The critical cross-spawn issue is Windows-specific; CI's Linux runner is not affected by that exploit path, but the dev dependency should still be updated.
- The local Supabase Auth + PostgREST integration and Plant Market seller verification E2E jobs both passed. Browser QA covered login mobile/desktop, Admin Command Center, route matrix at 390/768/1024/1440px, WCAG axe artifact generation, and no uncaught browser errors. The screenshots are from synthetic CI users and a disposable local Supabase stack; they are not production data.
- A separate ephemeral Playwright/axe installation logged 14 high findings during the test job. These were introduced by the temporary `npm install --no-save --package-lock=false playwright@1.56.1 axe-core@4.10.3` tooling step and are not the lockfile audit count for the application. Keep the two audit scopes separate.


## Latest follow-up — 2026-12-03

- Patched dependency overrides now in `package.json`: `cross-spawn: 7.1.0`, `minimatch: 11.0.8`. The lockfile resolves exactly to those versions. Temporary lock-refresh workflow was removed after its successful run; no helper workflow remains in the PR.
- Security refresh run 46969861105 completed the following successfully: regenerated lockfile, exact `npm ci`, full and production-only `npm audit` (0 findings), calculator tests, buyer-demand privacy regression, legacy redirect regression, SEO P0/P1 validation, ESLint, TypeScript and Next.js production build.
- Production runtime-error audit (last 7 days) found 3 groups: invalid Supabase refresh token (14 events / 6 users, `/middleware`), one failed public homepage-settings revalidation on `/tools.rsc`, and one Gemini provider HTTP 404 on `/api/search`. The PR includes a narrow invalid-refresh-token cookie cleanup path; it has not reached Production yet. The settings failure was a single transient fetch failure. Gemini errors fall back to OpenAI when configured or built-in answers; check `GEMINI_MODEL`/provider configuration if 404 recurs. A later error-summary query labelled as a 24-hour sample returned aggregate first/last timestamps spanning beyond that window (refresh-token last observed 2026-12-02 11:29:36 UTC; Gemini 404 last observed 2026-12-02 18:21:33 UTC), so those counts are not treated as a clean 24-hour measurement. Continue monitoring after an approved release.
- Automated Admin axe scan before the contrast fix found only the shared Plant Market/Seller Applications label color issue (one serious rule repeated at mobile and desktop). The component now uses `#526b5c`. Inspected the `agriva-browser-qa-evidence` artifact from CI run `46970722017` (code SHA `56ced03`): `admin-wcag-audit.json` contains 60 authenticated Admin axe audits (30 routes × 390px/1440px), with **0 violations in all 60 audits**. This confirms the post-fix contrast/accessibility scan is clean for the tested WCAG 2.2 A/AA, 2.1 A/AA and 2.2 AA rule tags at those two widths. It is not a full accessibility certification; axe incomplete/manual checks and keyboard/screen-reader usability still need human review.
- Latest public Preview remains unavailable for the newer PR commits due Vercel's daily deployment API limit. The existing READY Preview is still for commit `2365e66`, not the current branch head.
- Legacy route smoke tests confirm the Next.js permanent redirect declarations and destination routes. The Vercel fetch layer follows same-origin redirects, so it exposed final HTTP 200 and destination `x-matched-path`, not the original 308 status; direct unfollowed HTTP status verification remains pending.


## Follow-up verification — 2026-12-03 (latest PR head)

- Latest code commit with all three workflows green: `56ced03c3f9c6feac9d5ea11d4dd127a394883f8`. AGRIVA CI (run 46970722017), Plant Market Release Gate (46970722135), and Bulk Crop Autocomplete Checks (46970721990) all completed successfully on this SHA. AGRIVA CI's Local Supabase Auth + PostgREST integration, quality job, and authenticated Plant Market seller verification E2E all passed. The quality job confirms lint, TypeScript, admin navigation regression (including updated focus assertion), and Next.js production build passed. The browser QA artifact was subsequently inspected: its authenticated Admin axe matrix contains 60 audits and zero violations.
- Dependency security remediation was separately verified by run 46969861105: exact `npm ci`, full `npm audit` and production-only audit, targeted regression tests, lint, TypeScript and production build succeeded; audit output was zero vulnerabilities. `package.json` overrides and lockfile contain `cross-spawn@7.1.0` and `minimatch@11.0.8`.
- Vercel deployment lookup for latest PR head `56ced03` returns no deployment. Do not treat an older READY Preview as verification of this head. Vercel's published Hobby limit is 100 deployments per rolling 86,400-second day; the earlier API error matched `api-deployments-free-per-day`. See https://vercel.com/docs/limits. No further deployment attempts should be made until Vercel reports availability or account quota is resolved.
- Vercel deployment history includes a READY deployment for intermediate commit `da303fd`, but that commit is not the latest PR head and must not be used as final QA evidence.
- Production remains unchanged. PR #491 remains open and draft. Automated responsive overflow/screenshot QA and post-fix axe scans passed on code SHA `56ced03`; manual visual review, keyboard/focus/screen-reader checks and review of axe `incomplete` findings remain open. Direct unfollowed 308 status verification, GA4 DebugView, Search Console/analytics redirect follow-up, and OpenSEO paid visibility tracking also remain outstanding.



## Audit clarification — 2026-12-03

- Inspected the `agriva-browser-qa-evidence` ZIP from CI run `46970722017` for code commit `56ced03`, including `test-results/admin-wcag-audit.json`. It contains 60 authenticated Admin axe audits across 30 routes at 390px and 1440px; every audit reports zero violations for the configured WCAG 2.0/2.1 A/AA and 2.2 AA tags. This closes the post-fix automated axe-scan task for those tested route/viewport combinations. Manual keyboard, focus, screen-reader and axe `incomplete` review remain separate follow-ups.
- Re-read `scripts/smoke-legacy-marketplace-redirect.mjs`: it asserts `/contact` → `/contact-us` and `/krishi-calculator` → `/agriculture-calculators` are declared with `permanent: true`, and checks that the duplicate pages are absent and the redirected calculator URL is excluded from the sitemap. This is a source/config contract test, not an HTTP status-code test. Direct unfollowed 308 verification is still open.
- Latest branch head may include a later documentation-only commit; the last fully green code commit remains `56ced03`. Do not label the doc-only head as newly built or browser-tested.

- Artifact inspection detail: the browser QA artifact is retained by GitHub Actions until 2026-12-16; `admin-wcag-audit.json` reported 60/60 audits with zero violations. Responsive overflow and screenshots were also generated for the authenticated Admin route matrix at 390, 768, 1024 and 1440px. This is CI evidence on code SHA `56ced03`, not a fresh run on the latest documentation-only branch head.


## Latest continuation check — 2026-12-03

- Re-read `next.config.mjs` at the current PR branch ref. Both legacy utility routes are explicitly declared with `permanent: true`: `/contact` → `/contact-us` and `/krishi-calculator` → `/agriculture-calculators`. The config also retains the indexed legacy marketplace product redirect.
- Rechecked the older READY Preview (source commit `2365e669849694776401c03380160bd9fb30c3fc`). A request to `/contact` returned final HTTP 200 with `x-matched-path: /contact-us` and canonical `https://agriva.com.bd/contact-us`. A request to `/krishi-calculator` returned final HTTP 200 with `x-matched-path: /agriculture-calculators` and canonical `https://agriva.com.bd/agriculture-calculators`. The fetch integration follows the redirects, so neither response establishes the original 308 status. These are destination checks on the old Preview only, not current-head validation.
- GitHub combined status for documentation head `f2fd7a37ba2f6d7c6848ffa29df4b683c5b681b5` reports Vercel failure target `build-rate-limit`. This is a deployment/build quota blocker, not a reported application build failure. No additional deployment was attempted.
- The SEO P0/P1 smoke script still checks FAQ/schema and protected route contracts; redirect smoke script is a source/config declaration test, not an HTTP status assertion. Keep the explicit 308 status check open until an unfollowed request can be run against a current Preview or Production without changing Production.


## Mobile consent/navigation overlay follow-up — 2026-12-03

- Browser QA on the public Preview found the fixed cookie/consent dialog obscured part of the mobile navigation drawer at 390px. Source inspection traced the issue to `components/analytics/GoogleAnalytics.tsx`: the consent dialog used `z-[100]`, above the mobile drawer at `z-[90]`. Both surfaces also declared themselves modal dialogs, creating an overlapping-modal accessibility problem.
- Updated `components/site/SiteChrome.tsx` to publish mobile navigation open/closed state through the internal `agriva:mobile-navigation-state` event. Updated `GoogleAnalytics.tsx` to hide the consent dialog (including preferences) while the mobile navigation modal is open. Closing the drawer restores the still-pending consent prompt; no stored consent choice is changed or implicitly accepted.
- Extended `scripts/smoke-analytics-instrumentation.mjs` to assert both sides of the event contract and the modal visibility gate.
- Code commits: `a6ee583` (consent UI), `3172518` (mobile navigation), `b9753c6` (regression coverage). CI for the new head is running; no passing result or fresh Preview QA is claimed yet.
- Manual browser verification remains pending because the temporary Vercel share access used for the prior successful public review has expired / the unshared Preview redirects to Vercel login. Do not treat the previous Preview's overlay finding as re-tested after this code change.
