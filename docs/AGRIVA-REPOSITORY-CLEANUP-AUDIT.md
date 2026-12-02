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
- [ ] Production build passes.
- [ ] ESLint passes.
- [ ] Responsive desktop/mobile browser QA passes.
- [ ] All nine protected URLs return expected content.
- [x] Seller landing-page and seller component audit completed; no unproven seller deletions made.
- [ ] Remaining duplicate route and dependency audit completed.
- [ ] SEO redirect/canonical review completed.
- [ ] Duplicate-route redirect smoke test passes in CI.

