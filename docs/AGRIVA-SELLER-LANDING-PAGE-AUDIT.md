# AGRIVA Seller Landing Pages & Duplicate Implementation Audit

Status: Audited; no seller route deletion approved  
Repository: `agrivacombd/agriva`  
Audit baseline: `main` plus cleanup work in PR #491  
Working branch: `cleanup/agriva-navigation-and-duplicate-audit`

## Executive decision

**No seller landing page was proven to be an exact duplicate of another seller page or workflow. Therefore, no seller route or seller component is deleted in this audit.**

The repository already uses shared, data-driven rendering for the seven seller-intent SEO pages. The two actual seller application pages use one shared form component with different market permissions. Removing those shared templates or collapsing the distinct workflows would reduce functionality rather than remove duplication.

The three broad seller-intent pages marked `noindex` and intentionally excluded from the sitemap remain deferred SEO support pages. They are not treated as indexed duplicates. Keep their noindex policy until Search Console, analytics, and campaign/referral data support a later consolidation decision.

## Seller route inventory and decisions

| Route | Purpose / target intent | Implementation | Index policy | Decision |
|---|---|---|---|---|
| `/sell-on-marketplace` | Actual Marketplace business-seller application and onboarding | Dedicated page; uses `SellerApplicationForm market="marketplace"` | Indexable | **Keep — primary Marketplace seller conversion page** |
| `/sell-on-plant-market` | Actual Plant Market / nursery seller application | Dedicated page; uses `SellerApplicationForm market="plant-market"` | Indexable | **Keep — separate seller permission and product category** |
| `/sell-harvest` | Farmer posts their own harvested crop for sale | `SellHarvestMarketplace` functional workflow plus seller guidance | Canonical `/sell-harvest` | **Keep — core functional route; not seller onboarding duplicate** |
| `/become-a-seller` | General overview for choosing a relevant seller channel | Shared `SellerIntentLandingPage` with unique content | Noindex; not in sitemap | **Keep noindex; not proven duplicate** |
| `/sell-online-bangladesh` | Broad Bangladesh online-selling information | Shared `SellerIntentLandingPage` with unique content | Noindex; not in sitemap | **Keep noindex; defer SEO decision** |
| `/sell-agricultural-products` | Agricultural-input/product listing information | Shared `SellerIntentLandingPage` with unique content | Noindex; not in sitemap | **Keep noindex; defer SEO decision** |
| `/become-agro-dealer` | Dealer/distributor-specific onboarding and authorization intent | Shared `SellerIntentLandingPage` with unique dealer content | Indexable; in sitemap | **Keep — distinct dealer audience** |
| `/agriculture-wholesale-marketplace` | Wholesale buyers, suppliers, bulk quantities and demand discovery | Shared `SellerIntentLandingPage` with wholesale content | Indexable; in sitemap | **Keep — distinct wholesale intent** |
| `/sell-farm-products` | Farm producers selling harvested output | Shared `SellerIntentLandingPage`; CTA points to `/sell-harvest` | Indexable; in sitemap | **Keep — focused SEO entry point to harvest workflow** |
| `/sell-seeds-online` | Seed sellers, pack sizes, variety, batch and quality details | Shared `SellerIntentLandingPage` with seed-specific content | Indexable; in sitemap | **Keep — distinct seed compliance/listing intent** |

## Confirmed shared implementation (not duplication)

### 1. Seller-intent SEO pages

Seven route wrappers use:
- `components/seo/SellerIntentLandingPage.tsx`
- `lib/seo/seller-intent-pages.ts`
- `scripts/smoke-seller-intent-landing-pages.mjs`

The shared page component renders content from a per-slug registry. The regression test verifies:
- all seven routes exist and render the shared component;
- every route has metadata and a canonical URL;
- title, description, and H1 values are unique;
- WebPage, BreadcrumbList, Service, and FAQ schema use the shared content;
- exactly four intent pages are indexable and three broad pages are noindex;
- indexable routes are included in the sitemap and deferred noindex routes are excluded.

This is already the correct consolidation pattern. Do not replace it with seven copied page implementations or delete route wrappers merely because they are short.

### 2. Marketplace and Plant Market seller applications

Both application pages reuse `components/seller/SellerApplicationForm.tsx`, but pass different market values:
- `marketplace` → `moduleKey = "marketplace"`
- `plant-market` → `moduleKey = "plant_market"`

The form text, permission target, seller category, evidence requirements, and approval scope differ by market. This is intentional reuse, not a duplicate workflow. Keep both pages and the shared form.

### 3. Farmer harvest vs Marketplace seller

`/sell-harvest` is the farmer crop-listing workflow. Marketplace seller onboarding is for agricultural inputs, equipment, seeds and other eligible marketplace goods. The seller regression suite also asserts the legacy farmer product route redirects to Sell Harvest and the old farmer product API returns HTTP 410 instead of creating Marketplace products.

Do not merge the farmer harvest workflow into the Marketplace seller application.

## Duplicate / overlap risk assessment

| Pair or group | Similarity | Evidence | Action |
|---|---|---|---|
| `/become-a-seller`, `/sell-online-bangladesh`, `/sell-agricultural-products` | Broad seller education and overlapping CTA | All are noindex, excluded from sitemap, have unique titles/descriptions/H1 and distinct page data; existing regression test explicitly protects all three | Keep for now; measure traffic/referrals before any redirect |
| `/sell-farm-products` vs `/sell-harvest` | Both concern farm-produced harvest | First is an indexable educational SEO landing page; second is the actual listing workflow. CTA on landing page points to workflow | Keep both |
| `/sell-seeds-online` vs `/sell-on-marketplace` | Both can lead to Marketplace seller onboarding | Seed page addresses variety, pack size, batch and quality; application page is the actual seller permission flow | Keep both |
| `/become-agro-dealer` vs `/sell-on-marketplace` | Both involve Marketplace sellers | Dealer page targets authorization/dealer evidence; main page is general seller application | Keep both |
| `/agriculture-wholesale-marketplace` vs `/buyer-demands` | Both concern bulk trade | Landing page is a guide; buyer demands is the operational demand board | Keep both |
| `/sell-on-marketplace` vs `/sell-on-plant-market` | Same application component | Separate market keys, permissions, seller types and evidence | Keep both |
| Seven seller-intent route wrappers | Repeated short wrapper pattern | They call the same shared data-driven component; no duplicated page layout implementation | Keep shared architecture |

## Other confirmed duplicate cleanup already in PR #491

These are separate from seller landing pages and were verified in the previous audit:
- `/contact` placeholder removed and permanently redirected to `/contact-us`.
- `/krishi-calculator` duplicate calculator directory removed and permanently redirected to `/agriculture-calculators`; old sitemap entry removed.
- Obsolete `.eslintrc.json` removed in favour of the ESLint flat config.
- Duplicate `postcss.config.cjs` removed in favour of `postcss.config.js`.

These changes remain on the cleanup branch and must pass CI/build before merge.

## Safe future consolidation criteria

Do not redirect any of the three broad noindex seller pages until all of the following are reviewed:
1. Search Console impressions, clicks, query intent and external backlinks for each route.
2. Analytics page views, seller CTA clicks and completed seller applications attributable to each route.
3. Paid campaign, social campaign, QR-code and partner links that may point to a route.
4. Whether the route's audience is better served by Marketplace, Plant Market, Sell Harvest or another dedicated workflow.
5. A destination page that fully satisfies the original intent and has a reviewed 301 redirect plan.

If evidence later shows a page has no unique audience, no meaningful traffic/referrals and no distinct content value, consolidate it to the most relevant destination and update internal links, sitemap, canonical metadata and regression tests in the same PR.

## Validation

- [x] Inspected all seven seller-intent route wrappers and registry data.
- [x] Confirmed four seller-intent pages are indexable and three are noindex/deferred.
- [x] Confirmed the existing seller-intent regression test is included in CI.
- [x] Inspected the shared seller application form and market-specific permission keys.
- [x] Confirmed Sell Harvest is a distinct functional workflow.
- [x] Confirmed no seller route is an exact duplicate based on current code and metadata evidence.
- [ ] Run CI, build, lint and TypeScript checks on the cleanup branch.
- [ ] Review Search Console and analytics before any future SEO route consolidation.
- [ ] Validate all seller routes in a successful preview deployment.

## Final cleanup decision

**Seller landing page deletion count: 0.**  
**Seller component deletion count: 0.**  
This is deliberate: the current evidence supports preserving these routes and reusing the shared components, not deleting distinct seller journeys.
