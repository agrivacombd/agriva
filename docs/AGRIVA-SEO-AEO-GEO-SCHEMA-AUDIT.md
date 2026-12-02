# AGRIVA SEO / AEO / GEO / Schema Audit & Implementation Roadmap

- Repository: `agrivacombd/agriva`
- Audit branch: `cleanup/agriva-navigation-and-duplicate-audit`
- Audit type: static source-code and regression-test review
- Status: initial evidence-based audit; no production changes
- Scope: Technical SEO & indexation, Schema, AEO, GEO/entity authority, marketplace/programmatic SEO, keyword opportunities, analytics/AI visibility
- Safety: protected navigation routes retained; no seller page/component deletion; no production database, credentials, Search Console, analytics property, or deployment changes.

## Executive summary

AGRIVA already has a meaningful SEO foundation rather than a blank slate. The repository contains:
- Root-level `Organization` and `WebSite` JSON-LD entities.
- Dynamic sitemap generation for active Marketplace and Plant Market products, published jobs, approved Green Exchange listings, published SEO landing pages, and published CMS articles.
- Canonical metadata and product-level `Product` / `Offer` schema.
- Article, breadcrumb, job-posting, FAQ, collection and item-list schema on several content types.
- Dedicated regression scripts for sitemap/robots, Marketplace SEO, product SEO, seller-intent pages, CMS FAQ schema, crop-disease AEO, plant-science AEO, and analytics consent/event instrumentation.
- GA4 consent-aware instrumentation and a verification-token integration for Google Search Console, Bing Webmaster, Yandex, Pinterest and Facebook.

The main opportunity is not to add generic “GEO hacks” or duplicate pages. It is to close policy/coverage/validation gaps, improve the authority and evidence behind content, and connect repository-level checks to real search and AI visibility data.

**No route or implementation was deleted as part of this audit.** The nine protected routes remain in scope. `/farms` is specifically a personal “My Farm” workspace with `noindex` metadata and crawler disallow rules; it should remain reachable in navigation but should not be promoted as a public search landing page unless the product intent changes.

## Evidence reviewed

Source files and tests inspected on the audit branch:
- `app/layout.tsx`
- `app/robots.ts`
- `app/sitemap.ts`
- `app/marketplace/page.tsx`
- `app/marketplace/[productId]/page.tsx`
- `app/plant-market/[slug]/page.tsx`
- `app/jobs/page.tsx`, `app/jobs/[slug]/page.tsx`, `lib/jobs/seo.ts`
- `app/blog/[slug]/page.tsx`, `app/articles/[slug]/page.tsx`
- `app/tools/page.tsx`
- `app/buyer-demands/page.tsx`
- `app/farms/page.tsx`
- `app/transport/page.tsx`
- `components/analytics/GoogleAnalytics.tsx`
- `components/analytics/GrowthVerification.tsx`
- `scripts/smoke-sitemap-robots-seo.mjs`
- `scripts/smoke-seo-phase1.mjs`
- `scripts/smoke-marketplace-seo.mjs`
- `scripts/smoke-marketplace-product-seo.mjs`
- `scripts/smoke-cms-faq-schema.mjs`
- `scripts/smoke-plant-science-seo-aeo.mjs`
- `scripts/smoke-crop-disease-seo-aeo.mjs`
- `scripts/smoke-analytics-instrumentation.mjs`
- `scripts/smoke-seller-intent-landing-pages.mjs`
- `package.json`

This is a static code audit. It does not establish live HTTP response codes, actual rendered HTML from production, Google/Bing indexing status, real Core Web Vitals, Search Console query performance, GA4 conversion totals, or AI citation frequency.

## 1. Technical SEO & indexation

### Confirmed strengths

1. Root metadata sets `metadataBase`, default title/description, index/follow defaults, Open Graph and Twitter metadata.
2. The root layout emits stable `Organization` and `WebSite` JSON-LD IDs and connects the website publisher to the organization.
3. The HTML language is selected server-side from the locale request header; the Marketplace regression test checks the proxy and client route-transition language behavior.
4. `app/robots.ts` advertises the sitemap and separates an `OAI-SearchBot` rule from the general crawler rule.
5. The sitemap is request-time dynamic, paginates six database-backed collections in 1,000-row pages, validates slugs, excludes inactive/deleted Marketplace products, includes only active Plant Market products, published/non-expired jobs, approved active Green Exchange listings, published/indexable SEO landing pages and published/non-deleted CMS articles.
6. Marketplace category URLs are emitted only when active products exist. Product URLs include image sitemap data when valid image URLs exist.
7. Article, product and calculator tests already guard canonical and language-alternate behavior in selected page pairs.

### Findings / follow-up

| Priority | Finding | Evidence | Recommended action |
|---|---|---|---|
| P0 | No live crawl/index evidence is present in the repository. | No Search Console/Bing exports or production crawl report was part of this audit. | Obtain verified Search Console and Bing Webmaster exports before changing index/noindex or redirect policies. |
| P1 | The sitemap’s crop-disease feed section uses a fixed `.limit(1000)`, unlike the six paginated collections. | `app/sitemap.ts` queries `crop_health_feed` with `.limit(1000)`. | Check current published feed count. If it can exceed 1,000, paginate deterministically or split into sitemap indexes. |
| P1 | Sitemap sections use `Promise.allSettled` and omit a failed optional collection from the response. This protects sitemap availability but can silently reduce URL coverage unless logs are monitored. | `app/sitemap.ts` logs the failed section and returns an empty array for that section. | Add observable failure reporting (structured log/monitor/alert) and a sitemap completeness check. Do not make the whole sitemap fail simply to expose a single optional table outage. |
| P1 | The sitemap is one combined response containing static and dynamic URLs; growth may eventually exceed practical sitemap limits. | `app/sitemap.ts` returns a single array. | Measure URL counts first. Add sitemap index/segmentation only when approaching protocol limits or operational thresholds. |
| P1 | Locale alternates are explicit for selected Bangla/English pairs, but not consistently evidenced for every bilingual content family. | Selected home/calculator pairs have alternates; English blog entries are added independently from `ENGLISH_BLOG_ARTICLES`. | Build an explicit translation-pair registry only for genuinely equivalent translations. Do not create hreflang links between merely similar articles. |
| P2 | Static metadata and route content need a full rendered-page audit for title length, duplicate descriptions, H1 count, canonical host, robots headers and SSR text visibility. | Existing smoke tests are source assertions, not a full production crawl. | Add Playwright/HTTP crawl tests for representative public routes and dynamic records. |

### Protected routes and robots/sitemap decisions

| Route | Decision | Indexing policy |
|---|---|---|
| `/marketplace` | Keep | Public/indexable; included in sitemap |
| `/sell-harvest` | Keep | Public/indexable; included in sitemap |
| `/buyer-demands` | Keep | Keep route; validate which board content is public and safe before exposing individual demand records |
| `/tools` | Keep | Public/indexable; included in sitemap |
| `/farms` | Keep | Personal farm workspace; currently noindex and blocked to crawlers. Do not put personal records in sitemap |
| `/plant-market` | Keep | Public/indexable; included in sitemap |
| `/jobs` | Keep | Public/indexable; included in sitemap |
| `/transport` | Keep | Keep service route; included in sitemap |
| `/blog` | Keep | Public/indexable; included in sitemap |

The current `/farms` crawler disallow is not classified as a defect: `app/farms/page.tsx` explicitly sets `robots: { index: false, follow: false }` and renders the personal `FarmWorkspace`. Navigation availability and search indexability are separate decisions.

### Robots policy review

- `OAI-SearchBot` is allowed at the site root and disallowed from private/account/API routes, including `/farms`.
- General crawlers are allowed at the root and disallowed from private/account/API routes.
- Keep the distinction between `OAI-SearchBot` (ChatGPT search discovery) and `GPTBot` (model training crawl preference); decide the latter explicitly based on the publisher's policy, not by assuming one controls the other.
- Verify whether CDN/WAF/bot protection applies rules beyond `robots.txt`.
- Avoid disallowing public pages that rely on crawler access to read a `noindex` directive.

## 2. Schema / structured-data audit

### Existing coverage confirmed in source

| Page family | Current structured data | Audit note |
|---|---|---|
| Site-wide | `Organization`, `WebSite` | Stable `@id` references; organization details should be verified against the real public brand profile |
| General selected pages | `BreadcrumbList`, `WebPage` | Coverage varies by route |
| Marketplace product | `Product`, conditional `Offer`, `BreadcrumbList` | Uses actual product data, BDT currency, canonical product URL and uploaded images; sample products are noindex |
| Plant Market product | `Product`, `Offer`, `BreadcrumbList` | Uses active product details, BDT, stock-based availability and canonical slug |
| Plant Market catalogue | `ItemList`, `BreadcrumbList` | List entries are derived from active catalogue products |
| Tools hub | `ItemList`, `BreadcrumbList` | Tool names and URLs come from the tools registry |
| CMS blog article | `Article`, `BreadcrumbList`, conditional visible-content `FAQPage` | FAQ is extracted from visible Markdown, not hidden metadata |
| Static article | `Article`, `BreadcrumbList` | Existing schema is covered by Marketplace SEO smoke checks |
| Job detail | `JobPosting`, `BreadcrumbList` | Helper builds structured data from published job data; expired jobs are excluded from page lookup |
| Seller intent pages | `WebPage`, `BreadcrumbList`, `Service`, `FAQPage` | Shared registry/template and seller regression test protect per-page uniqueness and indexability |
| Plant science | `CollectionPage`, `FAQPage`, `BreadcrumbList` | Visible FAQ content is shared with the schema |
| Crop disease | `FAQPage`, `BreadcrumbList` | Visible user guidance is checked by regression tests |

### Schema risks / work to complete

1. **Machine validation is not the same as regex smoke tests.** Existing scripts verify source fragments and contracts, but this audit did not execute the rendered JSON-LD through Schema.org validator or Google Rich Results Test. Add a test that renders representative pages, parses every JSON-LD script as JSON, checks required fields/types, and detects duplicate/conflicting entities.
2. **Offer field safety:** verify at runtime that every emitted `Offer.price` is a valid non-negative number and `priceCurrency` is correct. In particular, confirm Plant Market records cannot emit null/invalid price values. Do not invent a price to satisfy schema.
3. **Product consistency:** verify visible price, stock state, canonical URL, image and JSON-LD values match for both marketplaces. Do not emit aggregate ratings/reviews unless real, visible and policy-compliant reviews exist.
4. **JobPosting freshness:** ensure `datePosted`, `validThrough`, employment type, location and salary values reflect the actual job record. Expired/closed/filled jobs must not remain eligible or in the sitemap.
5. **Organization identity:** verify the displayed business name, logo URL, telephone, description, service area and social profiles. Add `sameAs` only for owned/verified public profiles. Do not invent address, social URLs or credentials.
6. **FAQ policy:** retain FAQ markup only when Q&A is visible and useful. Do not add hidden FAQ content or promise FAQ rich results; Google limits FAQ rich-result display and schema does not guarantee display.
7. **Page-type coverage:** create a schema inventory test for all indexable route families and document why private pages such as `/farms` intentionally have no public indexing/schema contract.
8. **Schema graph consistency:** reuse the same Organization `@id` and canonical page IDs across page-level graphs instead of creating conflicting organization entities.

### Recommended schema validation gates

- JSON parse: every emitted JSON-LD block parses.
- Schema.org type/property validation for each template.
- Google Rich Results Test for eligible types (Product, JobPosting, Article where applicable); eligibility is not a display guarantee.
- Search Console Enhancements reports for actual detected/valid/invalid items.
- Visible-content parity assertions for price, availability, title, dates, author, FAQ and breadcrumbs.

## 3. AEO (Answer Engine Optimization) content audit

### Existing strengths

- Buyer Demands has visible explanatory sections describing what buyers post, what farmers should verify, and how to post a demand.
- Transport includes practical booking guidance and explicit limitations (for example, it does not claim live GPS tracking or online payment where those are not available).
- Marketplace and product pages expose product descriptions, prices, availability, category and related content.
- Plant Market product pages show care-related facts such as sunlight, watering, season and plant dimensions when present.
- Blog article pages expose an article body, table of contents, publication/update dates and contextual links.
- Crop disease and Plant Science pages have visible, evidence-aware FAQ content with limitations and safety guidance.
- Tools hub lists actual tools from a registry, rather than a manually duplicated tool list.

### Gaps / recommendations

1. Build answer-first content templates for public informational pages: short direct answer, conditions/assumptions, step-by-step detail, table/calculation example, sources, author/reviewer and last-reviewed date.
2. Add expert review metadata only when a real named reviewer has approved the content. The current CMS article header uses a generic “AGRIVA Editorial” label; replace/augment it with accountable author and reviewer profiles when the publishing workflow supports that data.
3. Establish source citations for agricultural claims, especially crop disease, pesticide safety, fertilizer dosage, seed treatment, yields and market price. Prefer Bangladesh government/agricultural university research and identify publication dates.
4. Add FAQ blocks only for genuine user questions that are answered in the visible page. FAQ schema should not be the goal; usefulness and clear answers are.
5. Ensure key tool content and results are available in rendered HTML or server-rendered explanatory text, not only after client interaction.
6. Improve internal links between guides, tools, products, farms (public farm profiles only, not private workspace), buyer demand, transport and relevant categories.
7. For dynamic user-generated boards, separate public, moderated, non-sensitive information from account-only details. Do not index personal contact data or private demand fields.

## 4. GEO / entity authority audit

### Current foundation

- Root JSON-LD gives AGRIVA a stable Organization entity and identifies Bangladesh as the area served.
- The site describes itself consistently as a Bangladeshi agriculture/digital platform in Bangla and English metadata.
- Public editorial, product and service routes provide several entity contexts (agriculture marketplace, plant products, jobs, tools, crop guidance).

### Recommended work

1. Create one canonical brand fact sheet: official brand name, short/long descriptions in Bangla and English, official logo, public contact channel, service geography, owned social profiles, editorial contact and product/service taxonomy.
2. Verify all Organization facts against the live About/Contact pages and official profiles before adding `sameAs`, postal address, legal name or additional contact properties.
3. Create named author/reviewer profiles with relevant real credentials and editorial responsibilities. Add Person schema only when those profiles are visible and verifiable.
4. Publish distinctive first-party agriculture information: properly sourced district/season crop calendars, crop price observations with collection date/method, product quality/variety guides, and transparent methodology pages.
5. Build entity relationships through useful internal links (crop ↔ season ↔ disease ↔ calculator ↔ marketplace category ↔ verified seller), not keyword stuffing.
6. Earn legitimate external citations from agricultural universities, government/extension sources, credible trade bodies and relevant publications. Avoid paid/spammy “AI mentions”.
7. Keep public text, structured data, social profiles and product feeds consistent.
8. Do not treat `llms.txt`, artificial chunking, fake author biographies, mass AI pages or synthetic mentions as ranking shortcuts.

## 5. Marketplace & programmatic SEO

### Existing implementation

- Marketplace has a dynamic catalogue and dedicated product detail pages with slug canonicalization and historical slug resolution.
- Product sitemap records are limited to active Marketplace-channel, non-deleted products.
- Category/subcategory sitemap URLs are emitted only when corresponding active inventory exists.
- Product pages provide SEO title/description fields, canonical slug, social preview metadata, product schema and breadcrumb schema.
- Plant Market has its own product route, canonical slug resolution, active-product sitemap and product schema.
- Jobs have a dynamic listing and individual published-job pages with JobPosting schema and deadline checks.

### Recommendations

**Marketplace**
- Define an indexability contract for products: index only when public, active, not deleted, canonical slug stable, useful unique description, valid price/availability, and sufficient product information.
- Review thin/near-empty seller-generated descriptions; provide structured attribute fields and helpful category-specific prompts rather than auto-generating generic copy.
- Add useful category landing copy and FAQs to high-demand taxonomy pages, but only for categories with real inventory and search demand.
- Validate canonical handling for slug aliases and historical slugs; sitemap must contain only canonical slugs.
- Review filter/search query URLs for crawl traps and duplicate indexation. Keep internal search result pages noindex while allowing crawlers to read the noindex directive.
- Consider Google Merchant Center product feed diagnostics as a separate channel from organic SEO.

**Plant Market**
- Maintain separate taxonomy and distinct plant-specific attributes (scientific name, sunlight, watering, flowering season, pot/plant size).
- Add plant care content only when supported by reliable product/curation data.
- Confirm price is valid before emitting Offer schema.
- Avoid treating every plant listing as a useful landing page if the record has no meaningful product details.

**Jobs**
- Keep expired/closed jobs out of sitemap and public schema.
- Validate JobPosting data and update/remove stale postings promptly.
- Consider district/upazila landing pages only when there is sustained job inventory and unique local context, not empty location templates.

**Buyer Demands and Sell Harvest**
- Preserve the operational pages. Do not create indexable URLs for private demand records or farmer account content without a privacy/moderation review.
- If public demand pages are introduced, index only approved, active, non-sensitive listings with a stable canonical slug, clear expiry and no exposed personal contact details.
- Keep guide/landing pages distinct from transaction workflows.

**Farms**
- Keep `/farms` as a private noindex workspace. A separate public farm-profile feature would require a distinct route, explicit owner consent, field-level privacy controls, moderation and an indexability policy.

## 6. Content and keyword opportunity research

No Search Console, Bing query export, keyword-tool export, or competitor SERP dataset was available in this source audit. The following are **intent hypotheses**, not verified search-volume or ranking claims.

| Topic cluster | Example Bangla query intent | Example English query intent | Best AGRIVA destination |
|---|---|---|---|
| Buy agricultural inputs | বাংলাদেশে কৃষি বীজ কোথায় কিনব; সার ও কৃষিযন্ত্রের দাম | buy agricultural seeds Bangladesh; fertilizer price Bangladesh | Marketplace categories/products |
| Sell harvest | কৃষক ধান/আলু/পেঁয়াজ কোথায় বিক্রি করবেন | where to sell crops in Bangladesh | Sell Harvest |
| Wholesale sourcing | পাইকারি সবজি/ধান/আলু সরবরাহকারী | wholesale agricultural suppliers Bangladesh | Buyer Demands + wholesale guide |
| Buyer matching | আলু/ধান/পেঁয়াজের ক্রেতা খুঁজুন | find bulk buyers for crops Bangladesh | Buyer Demands |
| Seeds & nursery | ভালো বীজ চেনার উপায়; ফলের চারা কেনা | seed quality guide; fruit saplings Bangladesh | Plant Market + seed guides |
| Crop disease | ধানের পাতায় দাগ রোগের লক্ষণ ও করণীয় | rice leaf disease symptoms Bangladesh | Crop Disease / Learn |
| Farm calculations | প্রতি বিঘায় বীজ/সার কত লাগে | seed rate per bigha; fertilizer calculator | Tools |
| Crop economics | ফসল চাষে খরচ ও লাভ হিসাব | crop production cost and profit calculator | Tools |
| Seasonal planning | বাংলাদেশে কোন মৌসুমে কোন ফসল | Bangladesh crop calendar | Crop Calendar / Learn |
| Agricultural jobs | কৃষিশ্রমিক/খামারের চাকরি | farm jobs Bangladesh | Jobs |
| Crop logistics | কৃষিপণ্য পরিবহনের ভাড়া | agricultural transport Bangladesh | Transport |

### Research method

1. Export 12–16 months of Search Console queries/pages/country/device data.
2. Separate Bangla, English and transliterated Bangla queries.
3. Cluster by intent: learn, compare, buy, sell, find buyer, hire, calculate, local.
4. Map each query cluster to one existing canonical page first.
5. Create a new page only when the intent is distinct, the content can be genuinely useful, and AGRIVA has enough first-party information.
6. Validate candidate topics with SERP review, competitor content gaps, seasonality and conversion value.
7. Record the target query, supporting queries, page owner, evidence source, refresh cadence and conversion event in a content brief.

## 7. Analytics & AI visibility measurement

### Current instrumentation found

- GA4 loads only when a valid `NEXT_PUBLIC_GA_MEASUREMENT_ID` exists.
- Automatic page views are disabled; App Router path changes are tracked manually.
- IP anonymization is requested.
- Consent Mode defaults analytics/ad storage to denied and updates after user consent.
- Custom analytics events include seller submission and Marketplace order events, with a documented PII exclusion rule.
- Growth verification reads enabled verification tokens from `site_integrations` for Google Search Console, Bing Webmaster and other providers.
- A regression test covers consent, route pageviews, event PII rules and privacy/cookie policy references.

### Data not available in this audit

- Whether GA4 measurement ID is configured in production.
- Whether GSC/Bing site ownership is verified.
- Whether consented pageviews and ecommerce/conversion events are arriving.
- Search queries, clicks, impressions, CTR, average position and index coverage.
- Bing AI Performance citations/grounding queries.
- ChatGPT referral sessions and conversions.
- Actual production Core Web Vitals field data.

### Measurement plan

| Source | Metrics | Cadence |
|---|---|---|
| Google Search Console | Clicks, impressions, CTR, position, indexed pages, sitemap status, enhancements, query/page/country | Weekly |
| Bing Webmaster Tools | Search performance, crawl/index diagnostics, AI Performance cited pages and grounding queries | Weekly/monthly |
| GA4 | Organic sessions, engaged sessions, seller leads, buyer enquiries, checkout starts, purchases, tool usage | Weekly |
| Server/CDN logs | Googlebot, Bingbot, OAI-SearchBot request volume, status codes, crawl errors | Weekly |
| Core Web Vitals | LCP, INP, CLS field data by template/device | Monthly |
| Manual AI citation panel | Fixed prompt set across ChatGPT Search, Gemini, Perplexity; cited AGRIVA URL, competitor sources, date, market/language | Monthly |

AI citation tracking must distinguish citation visibility from traffic and ranking. Bing AI Performance reports citations and grouped grounding queries for supported Microsoft AI surfaces; it does not represent clicks, ranking or a complete record of all AI answers. ChatGPT referrals should be measured separately in analytics (including the `utm_source=chatgpt.com` referral where present).

### Event taxonomy to verify

- `view_item`, `view_item_list`, `select_item`
- `seller_application_started`, `seller_product_submitted`, `seller_application_completed`
- `buyer_demand_viewed`, `buyer_enquiry_submitted`
- `sell_harvest_started`, `harvest_listing_published`
- `tool_used` with a non-sensitive tool identifier
- `job_application_started`
- `transport_request_submitted`
- `purchase` with validated value/currency and no personal data

Do not send names, phone numbers, addresses, emails, private demand details or other personal information to analytics.

## 8. Implementation roadmap

### Phase 0 — Data access and baseline (before code changes)
- Confirm production domain and canonical host.
- Obtain read-only GSC, Bing Webmaster and GA4 exports/access.
- Export current sitemap URL counts and index coverage.
- Capture a production crawl of the nine protected routes and representative product/article/job pages.
- Record current conversion events and baseline performance.
- No production settings or data are changed.

### Phase 1 — P0 technical and policy hardening
- Add route policy tests for all nine protected routes, distinguishing public/indexable routes from the private `/farms` workspace.
- Add deterministic pagination/threshold tests for crop-disease feed sitemap.
- Add observable sitemap-section failure monitoring.
- Validate canonical URLs, redirects, metadata and noindex on rendered representative pages.
- Confirm OAI-SearchBot/GPTBot policy with the site owner; keep private surfaces blocked.

### Phase 2 — Schema validation and coverage
- Build a page-family schema inventory.
- Add JSON-LD parser and required-field contract tests.
- Add dynamic parity tests for Product/Offer, JobPosting and Article fields.
- Run Schema.org and Google Rich Results validation for eligible types.
- Verify Organization facts and add only owned/verified social references.

### Phase 3 — AEO content quality
- Prioritize high-intent guides from Search Console query clusters.
- Add visible answer-first blocks, citations, expert review and last-reviewed dates.
- Improve buyer/seller workflows with useful, non-sensitive explanatory content.
- Ensure tools provide crawlable explanatory content and results where practical.

### Phase 4 — Marketplace/programmatic SEO
- Define indexability rules per product and listing family.
- Audit thin, duplicate, expired, unavailable and alias product URLs.
- Improve category pages only where active inventory and unique search intent exist.
- Review product feed/Merchant Center diagnostics.
- Add location pages only after local inventory and demand evidence exists.

### Phase 5 — GEO/entity authority
- Verify Organization entity details and public brand consistency.
- Establish author/reviewer profiles and editorial policy.
- Publish original, source-backed agriculture data and methodology.
- Develop legitimate third-party references and expert partnerships.
- Track citations and referral visits separately.

### Phase 6 — Continuous optimization
- Weekly GSC/Bing/GA4 review.
- Monthly AI citation sample and content refresh.
- Quarterly schema, technical crawl and competitor gap review.
- Tie content updates to organic conversions, not only traffic.

## 9. Acceptance criteria

- All nine protected routes remain reachable; no redirect/delete of these routes.
- `/farms` remains private/noindex unless a separately approved public profile product is designed.
- No unproven seller page/component/API deletion.
- Every sitemap URL is canonical, public, indexable and returns the intended status.
- Sitemap section failures are observable and testable.
- Every emitted JSON-LD block parses and matches visible content.
- Product prices, availability and job status are current and truthful.
- Every new AEO answer has visible evidence/source and an accountable reviewer where required.
- No personal or private data leaks into crawlable pages or analytics.
- GSC/Bing/GA4 baselines exist before any claims of traffic or citation improvement.
- Build, lint, typecheck, regression tests and browser QA pass before merge.
- No production deployment, database write, secret change or external account setting change without explicit authorization.

## 10. External policy references

- Google Search Central — AI features and your website: https://developers.google.com/search/docs/appearance/ai-features
- Google Search Central — Generative AI optimization guide: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google Search Central — AI-generated content guidance: https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
- OpenAI — Overview of OpenAI Crawlers: https://developers.openai.com/api/docs/bots
- OpenAI — Publishers and Developers FAQ: https://help.openai.com/en/articles/12627856-publishers-and-developers-faq
- Bing Webmaster Tools — AI Performance: https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c


## 11. P0 baseline — connected production search and analytics data (read-only)

Baseline captured on 2026-12-03 through the connected AGRIVA OpenSEO project. No account settings, site settings, tags, analytics events or production data were changed.

### Property connection

- Google Search Console property: `https://agriva.com.bd/` is visible with site-owner permission and selected for the AGRIVA project.
- GA4 property: `Agriva`, timezone `Asia/Dhaka`, currency `BDT`.
- GA4 measurement health: 1 web stream, 1 web measurement stream, 3 configured key events, 0 reported measurement-health issues, enhanced measurement enabled.
- Bing Webmaster / Bing AI Performance: no connected data source was available to this audit, so no Bing indexing or AI citation claim is made.

### Search Console performance

GSC's last-28-day report returned dates **2026-11-02 through 2026-11-29** (the most recent few days are omitted by Google's reporting lag). Query and page rows are top rows, not a complete export.

Representative query results:
| Query | Clicks | Impressions | CTR | Avg. position |
|---|---:|---:|---:|---:|
| agriva | 12 | 19 | 63.16% | 4.1 |
| black rice seed price in bangladesh | 4 | 22 | 18.18% | 8.2 |
| crop calendar of bangladesh | 3 | 33 | 9.09% | 6.2 |
| ধান চাষ | 2 | 36 | 5.56% | 6.4 |
| কালো ধান বীজ | 1 | 22 | 4.55% | 7.4 |
| টমেটো | 1 | 80 | 1.25% | 8.7 |

Representative page results:
| Page | Clicks | Impressions | CTR | Avg. position |
|---|---:|---:|---:|---:|
| `/blog/black-rice-seed-price-in-bangladesh` | 35 | 536 | 6.53% | 4.6 |
| `/en` | 13 | 35 | 37.14% | 7.6 |
| `/tools/crop-calendar` | 9 | 203 | 4.43% | 7.9 |
| `/blog/dhan-chash-poddhoti` | 8 | 814 | 0.98% | 6.6 |
| `/blog/kalo-dhan-bikri-korbo-kothay` | 6 | 49 | 12.24% | 4.9 |
| `/marketplace` | 5 | 21 | 23.81% | 5.0 |
| `/marketplace/black-rice-seeds` | 5 | 47 | 10.64% | 3.9 |
| `/blog/tomato-cultivation-guide-bangladesh` | 3 | 449 | 0.67% | 7.3 |
| `/blog/coriander-leaf-cultivation-bangladesh` | 2 | 666 | 0.30% | 7.2 |

Opportunity: improve the title/snippet and answer completeness of high-impression, low-CTR guides (rice cultivation, tomato cultivation, coriander cultivation) after reviewing actual SERPs and query/page mapping. Do not rewrite or consolidate these pages solely from the CTR figure.

### Google index inspection of required routes

Inspection checked 10 URLs (homepage plus the nine protected routes) using Google's stored URL Inspection data; it is not a fresh live crawl.

| URL | Google status | Decision |
|---|---|---|
| `/` | Submitted and indexed | Healthy |
| `/marketplace` | Submitted and indexed | Healthy |
| `/sell-harvest` | Submitted and indexed | Healthy |
| `/buyer-demands` | Discovered — currently not indexed | P1 investigation; keep route, no redirect/noindex change |
| `/tools` | Submitted and indexed | Healthy; Breadcrumb rich result detected with an unnamed item |
| `/farms` | Excluded by `noindex` tag | Expected private workspace behavior |
| `/plant-market` | Submitted and indexed | Healthy; Breadcrumb rich result detected with an unnamed item |
| `/jobs` | Submitted and indexed | Healthy |
| `/transport` | Submitted and indexed | Healthy |
| `/blog` | Submitted and indexed | Healthy |

Seven of the eight public required service routes were indexed at inspection time; Buyer Demands was discovered but not indexed. The private Farms workspace is correctly excluded. The two “Unnamed item” breadcrumb detections warrant rendered JSON-LD inspection to confirm whether list items expose both `name` and `item` consistently.

### GA4 organic baseline

GA4 report window: **2026-11-05 through 2026-12-02**, with the property timezone Asia/Dhaka.

- Organic Search sessions: **94**
- Active users: **41**
- Engaged sessions: **64**
- Engagement rate: **68.1%**
- Key events: **0**
- Transactions: **0**
- Purchase revenue: **BDT 0**
- The API returned no previous-period aggregate (`previous: null`), so no trend percentage is reported.
- The three configured key events are `close_convert_lead`, `qualify_lead`, and `purchase`. Their presence in GA4 Admin does not prove events are firing. The zero observed key events require a controlled test conversion and DebugView/Realtime verification before changing event definitions.

Weekly organic sessions in the report were 23, 36 and 35 for ISO weeks 202647, 202648 and 202649 respectively. These are descriptive values, not a statistically meaningful growth claim.

## 12. P1 implementation completed on the audit branch

### Fix: paginate the crop-health sitemap feed

- Replaced the fixed `.limit(1000)` crop-health feed query with the existing shared `fetchAllSitemapRows` pagination helper.
- Added deterministic slug ordering and range pagination.
- Kept the existing failure isolation and server-side log if the optional crop feed section cannot be read.
- This does not expose private data or change database state; it only prevents a public feed sitemap section from silently truncating after 1,000 rows.

### Fix: prevent invalid Plant Market Offer schema

- Plant Market Product schema previously emitted an `Offer` unconditionally, passing through `product.price` even when null, malformed, or negative.
- It now emits `Offer` only when the source price converts to a finite, non-negative number.
- The emitted price is normalized to a number and retains BDT currency; no placeholder price is invented.
- Marketplace already had a corresponding real-price guard and was left unchanged.

### CI regression protection added

- Added `scripts/smoke-seo-p0-p1-validation.mjs`.
- Registered `test:seo-p0-p1-validation` in `package.json` and the CI workflow.
- The new test checks protected route presence, Farms noindex policy, crop-feed pagination, sitemap failure observability, Marketplace and Plant Market Offer guards, required page-family schema contracts, JSON-LD less-than escaping, and TypeScript parse diagnostics.
- This is a source-contract regression test, not a substitute for executing rendered HTML through Google's Rich Results Test or Schema.org Validator.

### Not changed

- No required route, seller page, component, API, migration, schema table, private page policy, or production integration was deleted or redirected.
- No GSC/GA4/Bing configuration, tracking tags, key-event definitions, robots settings or production data were modified.
- Buyer Demands was not forced into the index: the route is preserved and currently indexable in source, but Google has not indexed it. Next step is to inspect the rendered response, internal link prominence, uniqueness and board content freshness, then request reindexing only after technical validation.

## 13. Validation status after code changes

- Source files and CI wiring are committed to the existing cleanup branch.
- On commit `1329af5fbe946d11e3338aafa6ab30d81520443c`, GitHub Actions `Plant Market Release Gate` completed successfully: locked dependency installation, Plant Market release-contract smoke test, TypeScript check and production build all passed.
- The repository-wide `AGRIVA CI` workflow run has not been returned for this commit. Therefore the new `test:seo-p0-p1-validation` script, full lint suite and complete CI matrix are **not yet verified as passing**.
- The new smoke script has been reviewed at source level, but has not yet been executed in this connected GitHub-only session.
- The Vercel status check is failing because the project hit its build rate limit; this is an infrastructure/account limit, not evidence of an application build failure.
- Rendered preview/browser QA and Google's live Rich Results validation remain pending.
- Production baseline reads were read-only. No database writes, release, merge or production deployment was initiated.


## Final audit decision

This initial audit found substantial existing SEO/schema/AEO implementation and several high-value validation/measurement gaps. It does **not** justify deleting routes, seller pages, schema helpers or components. Next changes should be small, test-backed and prioritized by the evidence above, with live search/analytics data reviewed before indexation or content consolidation decisions.


## 14. Follow-up verification — 2026-12-03

### P0 CI execution status
- The latest source commit before this follow-up had a successful GitHub Actions Plant Market Release Gate: dependency installation, Plant Market release smoke, TypeScript and production build passed.
- A repository-wide AGRIVA CI run for the cleanup branch could not be triggered or retrieved through the connected GitHub actions available in this session. No workflow-dispatch action is exposed; the new SEO smoke script and full lint/CI matrix therefore remain unverified.
- Vercel reported a build-rate-limit failure. Treat it as an infrastructure quota issue, not a source build result.
- Do not mark PR #491 merge-ready until the complete CI workflow and new smoke test have a successful run.

### Buyer Demands indexation diagnosis
- Google Search Console URL Inspection on 2026-12-03 still reports `/buyer-demands` as **Discovered — currently not indexed**.
- Google reports the URL in `sitemap.xml` and lists referring URLs from the homepage, `/learn/plant-science`, and `/learn`. This makes a missing sitemap entry or zero internal discovery an unlikely explanation.
- The route source has a self-referencing canonical, no explicit noindex, and useful Bengali explanatory copy describing buyer posts, seller response criteria, posting steps and transaction checks. The interactive demand board fetches live records client-side; its public-list availability and useful server-rendered content density should be tested on the deployed HTML.
- The source sitemap includes `/buyer-demands` as a daily URL. Do not add another duplicate entry.
- Web page fetch was inaccessible in this session, so rendered HTML, response headers, live canonical, robots meta, and server-rendered text could not be independently verified. No indexing request was submitted because the current branch is not deployed and the live response has not been verified.
- Next safe action: deploy only after normal approval/release flow, then verify the production response and request indexing only if the live page is crawlable, self-canonical, indexable, and has meaningful rendered content.

### Breadcrumb / structured-data diagnosis
- Google URL Inspection for `/tools` (last recorded crawl 2026-11-08) and `/plant-market` (last recorded crawl 2026-11-01) reports Breadcrumb rich results as PASS but includes an item named “Unnamed item”.
- The inspected branch source for both routes contains BreadcrumbList ListItems with explicit `position`, `name`, and `item` URL values. `/tools` has AGRIVA and কৃষি টুলস; `/plant-market` has AGRIVA and Plant Market.
- The GSC crawl dates predate this inspection and may represent stale rendered markup. Since live HTML could not be fetched and the branch is not deployed, do not change correct source markup based only on this stale report.
- After release, re-inspect both URLs and test the exact rendered JSON-LD. If “Unnamed item” persists, isolate every BreadcrumbList emitted by the page and identify which list contains the missing name/item before editing.

### Analytics measurement verification
- GA4 property timezone: Asia/Dhaka. Latest complete report returned 2026-11-05 through 2026-12-02.
- Measurement health: one web stream, enhanced measurement enabled, three configured key events (`close_convert_lead`, `qualify_lead`, `purchase`), and zero Admin measurement-health issues.
- GA4 returned zero key-event rows across all channels for the period; organic search overview returned 94 sessions, 41 active users, 64 engaged sessions, 68.1% engagement, zero key events, zero transactions and BDT 0 purchase revenue.
- Configuration is not proof of event firing. No live lead, order or payment was created. Controlled DebugView/Realtime testing still requires a safe test path and must not create real customer transactions.
- GA4 landing-page reporting included `/admin`, `/admin/content-studio`, and `/admin/users` as organic landing pages (12 combined sessions in this report). This is a measurement hygiene signal; confirm admin traffic filtering/exclusion and ensure no personal or sensitive information is sent in analytics.

### AEO / GEO prioritization from first-party data
- The AI visibility tracker is configured for 15 Bengali prompts across crop disease, calculators and agriculture marketplace, but is disabled and has no completed runs. The last skip reason is `INSUFFICIENT_CREDITS`. No observed AI mention or citation rate can be claimed; no paid check was started.
- GSC 2026-11-02 to 2026-11-29 highlights high-impression opportunities:
  - `/blog/dhan-chash-poddhoti`: 814 impressions, 0.98% CTR, avg position 6.6.
  - `/blog/coriander-leaf-cultivation-bangladesh`: 666 impressions, 0.30% CTR, avg position 7.2.
  - `/blog/tomato-cultivation-guide-bangladesh`: 449 impressions, 0.67% CTR, avg position 7.3.
  - `/tools/crop-calendar`: 203 impressions, 4.43% CTR, avg position 7.9.
- Priority is to map query intent to each existing URL, improve answer-first openings and genuinely useful Bangladesh-specific details, add source-backed FAQs only where the content answers them, and refine titles/descriptions against the actual query mix. Do not create near-duplicate pages or publish/modify live content without the required approval.
- GSC and GA4 use different reporting time zones; joined page-opportunity scores are directional and should not be treated as exact attribution.

## 15. Follow-up execution — 2026-12-03

### P0 — full CI and regression tests
- Enabled AGRIVA CI for cleanup/** branch pushes and manual workflow dispatch; renamed the analytics CI step to identify its actual coverage.
- GitHub Actions AGRIVA CI passed on commit 82bf3e9aa43fa1136ea328034b7d640ce8f1431b for both push run 5056 and pull-request run 5057. The quality job completed lint, TypeScript, all 110+ regression steps (including test:analytics-instrumentation and test:seo-p0-p1-validation), and production build. Both isolated Supabase/browser E2E jobs also passed.
- A subsequent source-only hardening added assertions for Buyer Demands SSR/metadata and named Tools/Plant Market breadcrumb entries. GA4 lead events were tightened to aggregate-only parameters (no record ID, crop, district, quantity, contact data or free text). These later commits require the newest workflow run to finish before the PR can be called fully green.
- An earlier isolated local CI replay passed 110 steps and skipped one conditional step; its build collided with a concurrently running Next.js build. This is superseded by the successful full GitHub Actions runs above.

### Buyer Demands — live response and branch SSR
- Production https://agriva.com.bd/buyer-demands returned HTTP 200 during a read-only check, with a self-canonical URL, index, follow, and Bengali explanatory content in the HTML.
- The branch adds visible, server-rendered FAQs covering offer suitability, how a farmer responds, buyer-phone privacy, and marking a demand fulfilled. A branch-local Next.js server returned HTTP 200 and all seven checks passed: title, canonical, robots, primary heading, FAQ heading, offer instructions and privacy answer.
- The live Google URL Inspection result still says Discovered — currently not indexed, and lists the URL in the sitemap plus internal referring URLs from the homepage, /learn/plant-science, and /learn. This is not a missing-sitemap or orphan-page issue. Do not force indexability changes, duplicate the sitemap URL, or expose live/private demand rows just to add server-rendered text.
- No production deploy or Google indexing request was made. Google has not yet crawled the branch change, so an indexing improvement cannot be claimed.

### Breadcrumb / schema
- Read-only fetch of the live production pages /tools and /plant-market returned HTTP 200. Their rendered JSON-LD parses successfully and each BreadcrumbList item has an explicit position, non-empty name and canonical item URL.
- Tools labels: AGRIVA / কৃষি টুলস. Plant Market labels: AGRIVA / Plant Market.
- This resolves the apparent source/rendering concern: GSC's Unnamed item report comes from older stored crawls (2026-11-08 and 2026-11-01), not the current rendered response. No unnecessary schema rewrite was made.
- New source regression assertions now protect these breadcrumb labels and URLs.

### Analytics — safe QA path
- The consent gate remains mandatory: GA4 is not loaded unless the visitor has opted in to analytics. The ?ga_debug=1 query parameter only sets GA4 debug_mode; it does not bypass consent.
- calculator_use is the safe non-conversion event for a consented DebugView test. Do not generate synthetic lead, purchase, order, or payment events.
- Buyer-demand lifecycle events are emitted only after the corresponding successful database action: qualify_lead after a farmer offer is saved, and close_convert_lead after the buyer marks the demand fulfilled. Payloads contain only aggregate event labels/source; they deliberately omit demand IDs, crop, district, quantity, contact information and free text.
- The CI regression test checks the consent gate, debug switch, non-conversion QA event, event placement and payload privacy. No production lead/order/payment was created and no production analytics setting was changed. A real DebugView confirmation still requires the updated branch to be deployed through the normal release process and a consenting tester to open ?ga_debug=1.

### AEO / GEO — query-to-page editorial priorities
GSC query rows for 2026-11-02 to 2026-11-29 confirm that the three high-impression agriculture guides attract distinct intents:
- Rice cultivation: ধান চাষ (36 impressions, avg. position 6.4), ধান চাষ পদ্ধতি (28, 4.4), ধানের মৌসুম কয়টি ও কি কি (42, 7.5), and ধান (99, 9.1). Improve the answer-first opening and a clearly sourced Bangladesh Aman/Boro/Aus season table; include planting method and season timing without repeating generic filler.
- Coriander: ধনেপাতা (69, 10.3), ধনিয়া বীজ বপনের পদ্ধতি (31, 8.7), বিলাতি ধনিয়া পাতা চাষ পদ্ধতি (25, 10.2), and ধনেপাতা চাষ পদ্ধতি (23, 6.0). Clarify common coriander versus bilati coriander (culantro) instead of blending their cultivation needs; add a sourced sowing/germination and pot-growing section.
- Tomato: টমেটো (80, 8.7), টমেটো চাষ পদ্ধতি (33, 7.2), টমেটো গাছ লাগানোর সময় (3, 7.3), plus seasonal variants. Separate winter and summer cultivation timing, seedling care, staking/pruning and locally relevant disease management with source-backed recommendations.
- These are editorial briefs, not fabricated crop advice or published copy. The article bodies are stored in the content_drafts CMS table, not repository source. They were not modified because this pass kept the no-production-DB-write boundary; an editor/agronomist must review and publish evidence-backed article revisions through the normal CMS workflow.
- No AI visibility score is claimed: the connected prompt tracker remains disabled because its last run was blocked by insufficient credits. GEO work here is limited to verifiable entity/schema consistency, answer clarity, and source-backed editorial priorities.

### Release boundary
- All work remains on the existing cleanup branch / draft PR #491.
- No production deploy, merge, database write, migration, secret change, paid AI-visibility run, live customer conversion, or indexing request was made.
- Keep all nine protected routes and the four distinct seller-intent journeys. Keep /farms private/noindex.
