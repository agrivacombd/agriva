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

No route implementation, data, API, database migration, or production configuration was changed.

## Duplicate candidates — audit only, no deletion approved

| Candidate | Initial finding | Next verification |
|---|---|---|
| `/contact` vs `/contact-us` | Earlier inspection found a generic placeholder at `/contact` and a fuller Bangla contact page at `/contact-us`. | Search internal/external references, sitemap, canonical metadata, analytics and indexed URLs before redirect decision. |
| `/krishi-calculator`, `/agriculture-calculators`, `/tools` | Overlapping directory/navigation purpose, but not proven to be identical. | Compare calculator inventory, unique content, inbound links, canonical URLs and traffic. Keep `/tools` as the primary hub. |
| Seller landing pages | Multiple seller-intent routes exist. | Compare page content, conversion intent, canonical metadata, campaign links and organic search performance. Preserve unique SEO landing pages. |
| PostCSS config files | Both `postcss.config.js` and `postcss.config.cjs` were observed with different configuration details. | Determine which config the active build resolves; test build before removing either. |
| ESLint config files | Both legacy `.eslintrc.json` and flat `eslint.config.mjs` were observed. | Confirm ESLint 9 flat-config behavior and CI scripts before removing legacy config. |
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
- [ ] Duplicate route and dependency audit completed.
- [ ] SEO redirect/canonical review completed.

