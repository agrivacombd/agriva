# AGRIVA SEO & Authority Roadmap: GSC-led audit

**Audit date:** 2026-12-02  
**Search Console window:** 2026-08-28 to 2026-11-28  
**Property:** https://agriva.com.bd/  
**Crawl:** 50 pages; 92 additional URLs were not crawled because the free crawl reached its page limit. Lighthouse was not run.

## Evidence-led priorities

Search Console is first-party evidence. Impressions and average positions are not search-volume estimates and do not prove that a page will gain traffic after an edit.

| Existing page | GSC evidence in the window | Recommended work |
|---|---:|---|
| /blog/dhan-chash-poddhoti | 8 clicks, 694 impressions, avg position 6.6 | Refresh title/snippet and answer-first sections; keep the rice cultivation draft in PR #477 as the revision source |
| /blog/tomato-cultivation-guide-bangladesh | 3 clicks, 397 impressions, avg position 7.4; query “টমেটো” 80 impressions, avg position 8.7 | Review snippet intent and align the full revision draft in PR #477 with tomato cultivation questions |
| /blog/coriander-leaf-cultivation-bangladesh | 2 clicks, 574 impressions, avg position 7.3; query “ধনেপাতা” 67 impressions, avg position 10.3 | Improve title/description and clarify coriander leaf vs. bilati dhania intent using the PR #477 draft |
| /blog/black-rice-seed-price-in-bangladesh | 32 clicks, 491 impressions, avg position 4.6 | Protect this strong page; update only where stock/price facts are verified and link to the matching live product |
| /tools/crop-calendar | 9 clicks, 182 impressions, avg position 8.1; query “crop calendar of bangladesh” 24 impressions, avg position 6.4 | Protect seasonal calendar intent; distinguish it from the personal task checklist at /crop-calendar |
| /blog/seed-rate-per-shotok-bangladesh | 0 clicks, 176 impressions, avg position 4.0 | Inspect title/snippet and search intent before rewriting; maintain accurate unit conversions and sources |
| /jobs | 1 click, 61 impressions, avg position 8.4 | Keep live-job count/freshness honest; do not imply active jobs when none are available |

## Technical findings

- The 50-page crawl completed with 3 findings: two duplicated AGRIVA suffix title issues on /crop-calendar and /en/crop-calendar, plus the 92-URL crawl-limit warning.
- PR #482 contains the title-template correction. It must pass CI and be reviewed before merge.
- PR #484 adds sitemap/robots regression coverage. Its static test is not a substitute for runtime URL sampling or Search Console inspection.
- Main currently emits Organization and WebSite JSON-LD. This branch adds the verified support email and a ContactPoint using the existing official phone and contact page.
- The dynamic crop_health_feed sitemap query has no status column by design: the table is an opt-in public feed, with rows created only when a user explicitly shares a completed analysis. Do not add a nonexistent status filter.
- The GSC sample includes clicks/impressions for /dashboard and /cart. Account/transaction routes should not be treated as search landing pages; PR #480 adds noindex response headers while keeping crawl access available so search engines can read them. Recheck URL inspection after deployment.

## Authority and content actions

### Topical Authority
- Prioritize the 12-cluster architecture already stored in the AGRIVA OpenSEO project context.
- Use one preferred URL per intent; do not create a new page for an existing intent.
- Use PR #477's full rice, tomato and coriander drafts; expert review and authorized CMS revision workflow remain prerequisites to publication.
- Improve existing content before expanding the long tail. GSC data currently supports the three crop guides and the crop calendar as the clearest content priorities.

### AEO and GEO
- Keep answer-first sections, visible FAQs, source links and clear limitations.
- PR #478 derives FAQPage schema from visible CMS FAQs only; PR #483 adds visible FAQs and FAQ/Breadcrumb schema to English calculators.
- Public robots rules allow OAI-SearchBot on public pages. Private routes remain disallowed to AI crawlers.
- OpenSEO AI tracker is configured for 15 prompts across three topics but has no completed runs. No AI citation or mention rate is claimed. Paid answer collection was not run because the connected OpenSEO account had zero credits remaining.

### Local SEO
- AGRIVA's verified site information describes a Bangladesh-focused digital platform and nationwide service area; no public storefront address was established in this audit.
- Do not create a fake storefront, LocalBusiness address, district landing pages or Google Business Profile location.
- Only build area-specific pages when AGRIVA has a real service, seller inventory, delivery coverage or partner presence to document. Review any existing Google Business Profile through its owner account before optimizing it.

### Trust and Brand Authority
- Publish and link the editorial policy in PR #473 after CI and editorial review.
- Keep About, Contact, Privacy and Terms pages consistent with the current service scope.
- An external MAWbiz profile currently describes AGRIVA mainly as an online seed shop and shows a different phone number from the official contact page. Treat this as a third-party data correction task; verify ownership before editing the listing.
- Do not add social-profile sameAs URLs until official account URLs are confirmed and linked from AGRIVA's own site.
- Do not claim expert endorsement, certifications, farmer testimonials, review volume or impact metrics without evidence.

## Open implementation PRs

- #469: IndexNow publish notifications
- #473: editorial transparency and sourcing policy
- #475: rice cultivation AEO guide
- #477: evidence-based CMS crop article revision drafts
- #478: visible CMS FAQ schema
- #480: private-route noindex response headers
- #482: duplicated crop-calendar title correction
- #483: English calculator visible FAQ and schema
- #484: sitemap/robots integrity regression tests

All remain subject to current branch mergeability and CI verification. This document does not authorize merge, CMS publication, database writes or Production deployment.

## Measurement plan

Record a baseline before release, then compare the same GSC date windows after sufficient recrawl time:
- clicks, impressions, CTR and average position by query and page;
- indexed status of private routes and sitemap URLs;
- valid structured-data items and enhancement reports where applicable;
- organic landing-page conversions for calculator use, product detail views, buyer/seller leads and registrations;
- AI visibility only after an observed collection run is available;
- local visibility only where a verified real-world business location or service area exists.

## Structured data publication check

After this Draft PR is reviewed and released, validate the Organization entity and ContactPoint against the visible /contact-us page. Do not add a street address, sameAs profile, review rating or certification until AGRIVA confirms the exact public source.


Post-sync validation: this branch includes the current main baseline; run the full CI suite against the updated head before merge.
