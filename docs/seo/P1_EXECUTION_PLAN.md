# AGRIVA P1 SEO Execution Plan

Status: Draft / implementation planning only
Base: `main`
Branch: `feat/p1-seo-service-landing-foundation`

## Guardrails

- No production deployment, production database mutation, CMS publication, URL change, redirect, canonical change, or content publication without explicit approval.
- Keep P1 isolated from P0 PRs #466–#469. Do not merge or modify those PRs from this branch.
- Prefer improving an existing intent-owning URL over creating a new URL.
- Do not generate district/upazila pages at scale without unique, verifiable local information and a real service/product availability basis.
- No fabricated search volume, ranking, prices, availability, reviews, agronomic recommendations, author credentials, or citations.
- All new editorial content remains draft/review-only until approved.

## Evidence available before implementation

- Existing SEO project context and route ownership notes identify AGRIVA as Bangladesh-first and Bengali-first.
- Existing route pairs (for example, /tools/crop-calendar and /crop-calendar; /weather and /tools/farm-weather) have different functionality and must not be consolidated by URL similarity alone.
- Existing GSC-backed quick-win notes identify /blog/tomato-cultivation-guide-bangladesh, /blog/coriander-leaf-cultivation-bangladesh and /tools/crop-calendar as candidates for careful metadata/content improvement. Preserve existing high-performing URLs and intent.
- Seller conversion pages already exist at /sell-on-marketplace and /sell-on-plant-market and have distinct copy and metadata. Their content, FAQ visibility, structured data, internal links and conversion flow need an evidence-based review before edits.
- A fresh 50-page technical crawl has been requested; findings are pending. Previous 50-page sample found thin-content warnings and short descriptions on some Learn pages, but it is not a full-site audit.

## P1 workstreams and dependency order

### P1-A — Existing service and seller landing pages
1. Audit /sell-on-marketplace, /sell-on-plant-market, /sell-harvest, /buyer-demands and /krishi-bazar for intent, visible content, FAQs, trust information, CTA clarity, internal links, indexability and conversion steps.
2. Preserve each route's distinct audience and purpose; do not duplicate content across Marketplace and Plant Market.
3. Improve only verified gaps; keep claims about seller approval, listing, availability and buyer contact aligned with actual application/product workflows.
4. Add regression coverage for metadata, canonical, visible FAQ/schema parity, safe links and CTA destinations.

### P1-B — Location SEO (only when justified)
1. Establish which districts/upazilas AGRIVA actually serves for each service.
2. Require unique local evidence, relevant inventory/demand or operational availability, and a useful local next step.
3. Build a small reviewed pilot only after evidence is available; otherwise do not create location pages.

### P1-C — Category and product intent ownership
1. Map each existing category/product URL to one primary search intent.
2. Improve unique titles, descriptions, H1s, product attributes and contextual internal links.
3. Preserve slug history and redirects; no URL changes without a verified migration plan.

### P1-D — E-E-A-T and source quality
1. Display author/reviewer only where real identities and qualifications are verified.
2. Attach authoritative Bangladesh-specific sources and review/update dates where relevant.
3. Keep medical/agronomic/safety caveats accurate; no invented credentials or endorsements.

### P1-E — Internal linking and topic clusters
1. Connect existing hub, spoke, tool and conversion pages with contextual links.
2. Avoid self-links, repeated boilerplate link blocks and links to unpublished/draft routes.
3. Test every target against the published route inventory.

### P1-F — AEO/GEO
1. Use concise answer-first sections, explicit entities, useful FAQs and source-backed statements.
2. Keep structured data consistent with visible page content; do not add unsupported rich-result schema.
3. Treat AI citations/visibility as measurable outcomes, not guaranteed rankings.

### P1-G — Measurement and technical QA
1. Reconcile Search Console and GA4 landing-page/conversion data.
2. Audit canonical, robots, sitemap, redirects, orphan pages, duplicate/thin content and Core Web Vitals.
3. Add regression tests and Preview QA for every changed route.

## Initial implementation sequence

- First implementation slice: P1-A audit and safe improvements to existing seller/service landing pages.
- Next: P1-C category/product intent and internal-link improvements.
- Then: P1-D/E/F improvements where supported by verified content.
- Location pages remain gated on real service-area evidence.
- P1-G measurement and QA run alongside each slice.

## Acceptance criteria

- Every changed page has one clear search intent and a unique, accurate title/description/H1.
- Canonical and robots directives match intended indexability.
- Structured data reflects visible, factual content and passes regression checks.
- All CTAs and internal links resolve to valid, intended destinations.
- No new thin/doorway pages, keyword stuffing, duplicate content or unsupported claims.
- Lint, TypeScript, focused tests, full CI and Preview QA pass.
- PRs stay Draft until evidence and QA are complete; no merge or Production release without user approval.
