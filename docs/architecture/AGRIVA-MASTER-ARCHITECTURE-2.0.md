# AGRIVA Master Architecture 2.0
**Status:** Architecture proposal / implementation baseline  
**Date:** 2026-12-02  
**Product:** AGRIVA — Digital Agriculture Platform  
**Release policy:** No production deployment, production database migration, production secret change, or live SMS activation until the complete release gate is green and the owner explicitly approves the one-time production release.

## 1. Product vision and design principles

AGRIVA is a Bangladesh-first digital agriculture ecosystem for farmers, buyers, retail sellers, verified wholesalers, agricultural entrepreneurs, service providers, and administrators. It must feel as straightforward as a familiar social app while preserving marketplace-grade trust, transaction integrity, privacy, and agricultural usefulness.

Principles:
1. **Task-first, not dashboard-first:** people arrive to complete a task, not to learn the platform's internal modules.
2. **Bangla-first and mobile-first:** plain Bangla labels, large touch targets, low-bandwidth layouts, readable typography, clear prices/units, and progressive disclosure. English remains available.
3. **Browse before signup:** account creation and phone verification are requested only when a protected action needs them.
4. **One identity, one shared platform:** one account, profile, notification centre, cart/checkout, order history, help centre, and settings across modules.
5. **Trust by design:** verified seller/wholesaler states, transparent product information, safe payments/COD rules, auditable admin actions, and private identity documents.
6. **No fake growth:** no fabricated reviews, stock, prices, location pages, author credentials, citations, or structured data.
7. **Progressive complexity:** new farmers see simple actions; experienced businesses can open advanced tools.
8. **Free-tier-first operations:** design within GitHub, Vercel, and Supabase free-tier limits where practical; never assume a paid upgrade.

## 2. Experience architecture

### 2.1 Global app shell

A single responsive shell is shared across public and authenticated experiences:
- Header: AGRIVA logo, universal search, language switch, notifications, account entry.
- Mobile bottom navigation: Home, Search, Sell, Orders, Account (context-aware, accessible labels).
- Home feed: useful services, relevant products, crop guidance, buyer demand, local seasonal information, and activity from trusted sources.
- Universal search: products, seeds, plants, harvest, sellers, wholesalers, articles, crop diseases, tools, and services.
- Shared account area: profile, phone verification, addresses, saved items, orders, applications, notification preferences, privacy, help.
- Shared support: contextual help, FAQ, contact/support escalation, report a listing, correction request.

Home feed must not become an unmoderated social network by default. User-generated posts require content type, ownership, moderation policy, abuse reporting, and clear separation from verified editorial advice.

### 2.2 Role-aware journeys

Roles are capabilities, not separate identities. A person may be a farmer and a buyer, or a retailer and a wholesaler.

| Persona | First-level tasks | Advanced capabilities |
|---|---|---|
| Farmer | Sell harvest, find seeds, crop help, weather, prices | Farm records, buyer demand matching, transport, bulk inputs |
| Buyer / household | Search, compare, cart, checkout, track order | Saved lists, repeat order, demand request |
| Retail seller | Apply, list products, manage orders | Staff, inventory, analytics, promotions |
| Plant seller | Apply, list plants, fulfil orders | Botanical catalogue, stock, service areas |
| Wholesaler | Verify business, view RFQs, quote | Team access, quote comparison, invoice/PO |
| Agricultural entrepreneur | Discover tools, services and market opportunities | Business profile, lead and sales management |
| Admin / support | Review, resolve and assist | Role-scoped control centre, approvals, audit and reporting |

The first screen should ask “আপনি কী করতে চান?” only when useful. It must never force a user to choose a permanent role before browsing.

### 2.3 Main navigation and service taxonomy

- **কিনুন:** Marketplace, Plant Market, categories, seller storefronts.
- **বিক্রি করুন:** Sell on Marketplace, Sell Harvest, Plant Market seller.
- **পাইকারি:** Bulk Orders, Custom Order/RFQ, verified wholesalers, quotes, invoices and purchase orders.
- **কৃষি সহায়তা:** AI-assisted preliminary guidance, crop disease, crop calendar, weather, market prices, learning and expert-source content.
- **স্মার্ট টুলস:** seed-rate, fertilizer, land, crop-choice, cost/profit calculators.
- **আমার AGRIVA:** profile, applications, orders, farms, saved items, notifications, settings and support.

Navigation labels should use familiar Bangla; internal module names should not leak into the user interface.

## 3. Platform domain architecture

Use modular domains with shared platform services. Existing Next.js App Router and Supabase remain the baseline; do not introduce microservices unless measured scale or isolation needs justify them.

### 3.1 Domain modules

1. Identity & Access: Auth, profile, verified phone, role memberships, organizations, staff and grants.
2. Marketplace: catalogue, taxonomy, seller storefront, cart, COD checkout, orders, inventory, fulfilment and returns.
3. Plant Market: botanical catalogue, plant-specific attributes, cart/checkout, seller inventory and delivery.
4. Harvest Exchange: farmer harvest listings, buyer demand, matching, offers and moderation.
5. Wholesale & RFQ: demand brief, invited wholesalers, quotes, comparison, award, invoice and PO.
6. Learning & Knowledge: editorial content, crop guides, disease help, tools and seasonal information.
7. Discovery & Search: universal search, autocomplete, filters, recommendations, canonical URLs and search analytics.
8. Messaging & Notifications: in-app inbox, email where configured, One9 SMS outbox, preferences and delivery status.
9. Admin & Support: seller review, access grants, user support, moderation, audit and platform configuration.
10. Growth & Insights: consented analytics, search demand, SEO performance, conversion funnels and experiments.

### 3.2 Shared platform capabilities

- One profile and identity across modules.
- One notification inbox and preference centre.
- Shared address book and Bangladesh location taxonomy (division/district/upazila/union as available).
- Unified order list with clear source labels (Marketplace / Plant Market / wholesale).
- Unified saved/favourite list.
- Shared support and report/correction flows.
- Reusable upload component with camera, gallery, PDF, progress, retry and draft persistence.
- Reusable form components with autosave, validation, clear error recovery and accessible labels.

### 3.3 Authorization and organization model

- User identity is distinct from organization membership.
- Organization has owner, manager and staff memberships; grants are module- and action-scoped.
- A verified organization may access the relevant seller/wholesale workspace; a personal profile must not silently inherit organization permissions.
- Every write API checks permission server-side; UI hiding is not authorization.
- RLS enforces tenant boundaries for reads and writes.
- Admin elevation is explicit, time-bounded where practical, reason-coded, revocable and audited.
- No user-controlled profile field can self-assign privileged roles.
- Audit logs store allow-listed before/after fields only; never dump full profile rows, NID values, phone secrets, tokens or uploaded document contents.

## 4. Information architecture and URL policy

Keep established URLs where they already have links, traffic or transaction dependencies. New URL structures must be introduced with a route map, canonical policy and 301 redirect plan; never mass-rename slugs without preserving aliases.

### 4.1 Canonical URL families

| Intent | Canonical family | Example |
|---|---|---|
| Home / platform | `/` | `/` |
| Marketplace category | `/marketplace/category/[category-slug]` | `/marketplace/category/seeds` |
| Marketplace product | Existing `/marketplace/[slug]` canonical route | `/marketplace/black-rice-seeds` |
| Plant catalogue/product | Existing `/plant-market/[slug]` | `/plant-market/basor-lota` |
| Harvest selling | `/sell-harvest/` | `/sell-harvest/` |
| Buyer demand | `/buyer-demands/` | `/buyer-demands/` |
| Wholesale | `/bulk-orders/` and `/custom-order/` with one canonical intent per page | `/bulk-orders/` |
| Crop guide | `/crop-guides/[crop-slug]` | `/crop-guides/boro-dhan` |
| Disease guide | `/crop-disease/[crop-slug]/[disease-slug]` where content is substantial | `/crop-disease/tomato/late-blight` |
| Seed / input guide | `/guides/[topic-slug]` or dedicated topical hub | `/guides/black-rice-cultivation` |
| Tools | Existing short tool paths, grouped in navigation | `/seed-rate-calculator` |
| Editorial | Existing `/blog/[slug]` and `/learn/[slug]` with clear distinct intent | `/blog/kalo-dhan-bikri-korbo-kothay` |
| Seller acquisition | Existing `/sell-on-marketplace`, `/sell-on-plant-market` | `/sell-on-marketplace` |
| Local service landing | `/districts/[district-slug]/[service-slug]` only where genuinely useful | `/districts/rajshahi/seed-suppliers` |

The generic `/landing/[slug]` route may remain as a CMS fallback, but priority search landing pages should have stable, descriptive route families and clear breadcrumbs. Avoid two URLs targeting the same search intent.

### 4.2 Slug rules

- Lowercase ASCII Latin transliteration, hyphens between words, no spaces, underscores, dates, tracking parameters or keyword stuffing.
- Keep slugs concise, descriptive and stable; include the primary entity/topic, not every synonym.
- One page = one primary search intent. Do not create multiple near-duplicate pages for singular/plural or trivial keyword variants.
- Bengali content may use a Latin transliteration slug while the visible title/H1 and body remain natural Bangla.
- Examples: `kalo-dhan-bikri-korbo-kothay`, `black-rice-seeds`, `boro-dhan-chash-poddhoti`, `basor-lota`, `seed-rate-calculator`.
- On slug changes, write the old slug to `product_slug_history` or a general redirect registry and issue a permanent redirect to the canonical URL.
- Canonical must be same-site and normalized unless a documented syndication exception is approved. Never accept arbitrary user-entered external canonical URLs.
- Query/filter/sort/search-result URLs are noindex or canonicalized according to a deliberate indexation policy.

### 4.3 Local pages and programmatic SEO safeguards

District/upazila pages are allowed only when AGRIVA has real, current, useful local data: relevant products or sellers, actual service coverage, local market context, verified location data, and unique guidance. No doorway pages generated by swapping district names into the same template. Do not expose private seller addresses or exact farmer locations.

## 5. SEO, AEO and GEO architecture

Ranking cannot be guaranteed. The goal is to make every eligible page crawlable, useful, technically sound, trustworthy, and aligned to one real search intent; then measure impressions, clicks, conversions and citations.

### 5.1 Technical SEO baseline

- One absolute canonical URL per indexable page; correct status codes, no redirect chains, no soft 404s.
- Server-rendered, crawlable primary content; meaningful title, meta description, one clear H1, logical H2/H3, visible content and useful internal links.
- XML sitemap index with separate sitemaps for products, plants, articles, guides, tools, categories and approved local pages; only canonical, indexable, published URLs.
- Accurate `lastModified`; no fake freshness updates. Sitemap pagination and large-catalogue batching must be tested.
- Robots rules must not block URLs whose noindex/canonical directives crawlers need to read. Keep private/admin/API areas disallowed where appropriate.
- Correct hreflang for real Bangla and English equivalents, reciprocal alternate URLs and x-default only when meaningful.
- Open Graph / social metadata with real image assets and descriptive alt text.
- 404/410 for genuinely removed pages; 301 for permanent slug/route changes.
- Search filters, internal search results, cart, checkout, account, admin and thin utility states excluded from indexing.
- Monitor Search Console indexing, crawl stats, Core Web Vitals and server errors.

### 5.2 Structured data / Schema.org

Generate JSON-LD from the same validated source data rendered to the user. Schema must never contain claims not visible on the page.

| Page type | Schema candidates | Rules |
|---|---|---|
| Site-wide | Organization, WebSite | Stable @id graph; verified business identity and logo; SearchAction only if site search is functional and correctly parameterized |
| Breadcrumbs | BreadcrumbList | Match visible breadcrumb hierarchy and canonical URLs |
| Marketplace / plant product | Product + Offer; ProductGroup only for real variants | Actual price/currency, availability, condition, seller/brand when known, image, SKU/GTIN only if real; ratings only from genuine eligible reviews |
| Category / catalogue | CollectionPage, ItemList | Include only visible products and real item URLs |
| Editorial article | Article or BlogPosting | Headline, image, dates, author, publisher, mainEntityOfPage; author identity and review details must be real |
| How-to guide | Article/WebPage plus appropriate visible steps | Do not promise HowTo rich results; use only semantically accurate properties |
| FAQ section | FAQPage when questions and answers are visible | No fabricated FAQs; Google rich-result display is not guaranteed |
| Calculator / tool | WebApplication or SoftwareApplication where accurate | Name, description, application category and operating system only when supported |
| Real business/service location | LocalBusiness subtype where applicable | Real staffed location, address, opening hours and phone; do not mark every seller as a branch |
| Service landing | Service / WebPage | Actual service, provider and geographic scope only |

- Centralize JSON-LD builders and validation; escape serialized data safely.
- Avoid duplicate/conflicting Organization, Product, Breadcrumb and FAQ graphs.
- Add automated schema tests for required fields, URL consistency, price/availability accuracy and absence of hidden/misleading data.
- Validate with Schema.org Validator and Google Rich Results Test during release QA; structured data makes a page eligible, not guaranteed to display enhanced results.

### 5.3 AEO — Answer Engine Optimization

Every high-intent landing page should answer the query immediately:
- A concise direct answer near the top (roughly 40–70 words where suitable).
- Clear definition and who the answer applies to.
- Step-by-step instructions, comparison tables, costs/units and practical examples where relevant.
- Explicit Bangladesh context, crop season, local units and date/region limitations.
- Questions phrased naturally as headings; answers must be visible and complete.
- Cite primary/authoritative sources (e.g. relevant Bangladesh government agriculture agencies, research institutes, official market data) and link directly to them.
- State what is uncertain and when a farmer should consult a local agriculture officer.
- Use descriptive tables/lists, not keyword-stuffed FAQ blocks.
- Include “last reviewed” and reviewer/author only when real and maintained.

### 5.4 GEO — Generative Engine Optimization

- Maintain a consistent AGRIVA entity description, official URL, logo, contact details and verified social profiles across the site.
- Build topical authority through connected crop, seed, plant, disease, tool, marketplace and local-service topic clusters.
- Publish original, attributable information, transparent methodology, useful data tables and first-party explanations.
- Provide author/reviewer bios only for real people with relevant experience; never fabricate credentials.
- Keep critical facts in crawlable HTML, not only client-side widgets or images.
- Make pages easy to quote: concise answer, clear headings, units, source links, update dates and stable URLs.
- Keep important pages internally linked from hubs and relevant products/services.
- A `llms.txt` file may be evaluated as optional machine-readable documentation, but it is not a substitute for crawlable pages or a guaranteed ranking/citation lever.
- Track AI referrals/citations where measurable; do not claim that any schema or file guarantees inclusion in AI answers.

### 5.5 Search intent and keyword map

Before creating a page:
1. Identify audience, exact intent (informational, commercial, transactional, local), primary query and close variants.
2. Map one primary intent to one canonical URL.
3. Check current AGRIVA URLs to prevent cannibalization.
4. Define conversion action: buy, contact, calculate, compare, submit demand, apply or learn.
5. Add internal links to the next helpful step.
6. Define success metric and source of truth.

Keyword research must prioritize Bangladesh/Bangla query language, spelling variants, farmer vocabulary, local units and seasonality. Do not blindly translate English keywords.

### 5.6 Landing-page content contract

An indexable SEO landing page must pass all of these:
- Unique title, description, H1 and search intent.
- Direct answer and genuinely useful original body.
- Clear audience, geography, crop/variety/product context and limitations.
- Evidence/source links for factual agricultural claims.
- Relevant imagery with descriptive alt text and rights to use it.
- Related internal links and a useful next action.
- Visible FAQ only when it adds real value.
- Accurate author/reviewer and publish/update dates.
- Canonical, index/follow state, breadcrumb and appropriate JSON-LD.
- No duplicate, thin, placeholder, auto-spun or keyword-stuffed content.
- Editorial status: draft → fact check → SEO/AEO review → approve → publish → monitor → update/unpublish.

## 6. AGRIVA SEO landing-page CMS and publishing workflow

Extend the existing `seo_landing_pages` concept instead of creating a parallel ungoverned CMS.

Required fields:
- Identity: title, slug, locale, page type, topic cluster, audience and intent.
- SEO: meta title/description, focus query, secondary query set, canonical (validated), index/follow, OG image/alt, robots override with permission.
- Content: hero, direct answer, body blocks, tables, steps, FAQs, source citations, author, reviewer, published/reviewed/updated dates.
- Linking: parent hub, breadcrumbs, related pages, product/category/service references and CTA.
- Schema: controlled schema type and validated structured fields, not arbitrary unreviewed JSON.
- Governance: draft/review/approved/published/paused states, version history, approval identity, change log and scheduled review date.
- Quality gates: missing metadata, duplicate slug/query mapping, too-short/thin content, missing source, broken internal link, invalid canonical, absent image alt, unsupported schema and conflicting indexation.

Admin should preview the final rendered page and schema before publishing. Publishing should be reversible and audited.

## 7. Search, discovery and marketplace experience

- One search entry across all public catalogue/content domains with tabs or filters: All, Products, Plants, Harvest, Sellers, Wholesale, Guides, Tools.
- Bangla/English spelling normalization, common transliteration and synonym dictionary; typo tolerance should not return misleading products.
- Search suggestions should show category/entity context, not just raw strings.
- Filters use human terms and visible selected chips; sorting is transparent.
- Empty states offer alternatives: remove filter, browse category, post a buyer demand or ask support.
- Search pages should not be indexable by default; canonical category/landing pages carry SEO value.
- Product cards clearly show name, unit, price, stock/availability, seller verification, delivery notes and CTA.
- Product detail includes trustworthy specifications, actual images, seller identity level, stock, delivery, returns/help and related products.
- Plant products include botanical and care attributes only where seller/admin verified.
- Marketplace and Plant Market share cart/checkout patterns while retaining separate catalogue rules and source labels.

## 8. Trust, onboarding and transaction safety

### 8.1 Seller onboarding
Four-step application with Basic and Verified Business pathways; save draft, autosave, camera/gallery/PDF upload, per-file progress, retry, later evidence upload, resubmission, tracking, status notifications and admin correction requests. Avoid asking for unnecessary documents at the first step.

### 8.2 Private evidence
- Private Storage bucket; user-folder ownership enforced by RLS.
- Validate declared upload size and actual stored object size, MIME/type, extension and quota.
- No public bucket or permanent public URLs for NID/trade-license evidence.
- Signed URLs short-lived and issued only after server-side permission checks.
- Admin evidence access is reason-coded and audited.
- Delete/retention policy documented; never copy sensitive document content into audit logs.

### 8.3 Orders and payments
- Guest browsing and appropriate guest checkout; verified phone before actions requiring reliable delivery contact.
- Server-authoritative price, stock, seller, shipping and COD checks.
- Idempotent checkout keys for retries; atomic inventory/order finalization.
- Order tracking reuses existing session and never creates anonymous users just to view a page.
- SMS is asynchronous, idempotent and fail-safe: SMS failure must not undo a valid order.
- Notify only the buyer and the seller(s) who actually own items in that order.
- One9 OTP hook validates provider response; order SMS uses durable outbox, bounded retries, dead-letter handling and privacy-safe logs.
- Production SMS worker remains disabled until explicit release activation and tested secrets/config.

### 8.4 Wholesale
RFQ lifecycle: draft → published/invited → quotes received → compared → awarded/declined → invoice/PO → fulfilment/closed. Buyer can compare price, quantity, unit, lead time, delivery, validity and seller verification. Private RFQs use expiring, revocable invitation links. Quotes and issued documents are immutable/versioned; changes create a new revision.

## 9. Admin Control Center

One consistent control centre with role-based modules:
- User, seller and organization search.
- Seller application review, correction request, approval, rejection and resubmission.
- Basic/Verified seller state and module grants, with expiry/revoke.
- Organization, owner/manager/staff membership and scoped permissions.
- Marketplace/Plant Market product and order oversight.
- RFQ, quote, invoice/PO and harvest moderation.
- SMS outbox health and delivery failures (no OTP or full phone exposure).
- SEO CMS, redirects, schema preview, publishing approvals and search performance.
- Help/support tickets, reports, audit logs and platform settings.
- Backup/restore status, monitoring and release checklist.

Sensitive actions require confirmation, reason and audit event. No global super-admin capability should be granted through ordinary seller/profile editing.

## 10. Data, API and infrastructure boundaries

- Next.js App Router remains the user-facing application and server API/BFF.
- Supabase Auth is the identity provider; Postgres is the transactional source of truth; RLS is mandatory tenant boundary; Storage is private by default.
- Domain logic belongs in tested server-side service modules or database RPCs where atomicity is required.
- RPCs use least privilege, fixed search_path, input validation and explicit grants.
- Public read models expose only published/active fields; private account/admin/evidence data stays behind server-side authorization.
- Search indexes and analytics are derived data, not transaction source of truth.
- Scheduled jobs are idempotent, bounded and disabled by default until their environment is configured.
- No secret in client bundles, logs, repository, screenshots or docs.
- Use caching only for public, non-personalized data; invalidate after relevant writes. Never cache private user/organization responses publicly.

## 11. Performance, accessibility and low-bandwidth UX

Targets (release budgets, not current measured claims):
- Core Web Vitals at the 75th percentile: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1.
- Mobile-first image sizing, modern formats, lazy loading below the fold, fixed dimensions and no layout shifts.
- Server-render important content; minimize client JS and third-party scripts.
- Paginate large catalogues and admin tables; avoid unbounded queries.
- WCAG 2.2 AA direction: keyboard access, visible focus, contrast, form labels, error summaries, semantic headings and screen-reader status.
- Large touch targets, simple language, clear loading/success/error states, retry and offline-friendly read experience.
- Test slow 3G/low-end Android layouts and Bangla font rendering.

## 12. Measurement and growth

Measure useful outcomes, not vanity pageviews:
- Search: query, result click, no-result, filter usage and search-to-action.
- Commerce: product view, add-to-cart, checkout start, order success, cancellation and repeat purchase.
- Seller: application start/completion, correction rate, approval time, first listing and first fulfilled order.
- Wholesale: RFQ created, invited, quote received, comparison and award.
- Content: indexation, impressions, CTR, engaged visits, assisted conversions and content freshness.
- Privacy: analytics consent, data minimization, retention and opt-out.
- Connect Search Console and analytics only through approved credentials; no fabricated or estimated GSC data.

## 13. Testing and release gates

Every module needs unit/static tests, API authorization tests, local Supabase integration tests, browser E2E and mobile/responsive checks where applicable.

SEO release checks:
- Crawl representative pages and validate status, canonical, robots, hreflang, title, description, H1, internal links and sitemap inclusion.
- Validate JSON-LD for product, article, breadcrumbs, organization and tool pages.
- Check 301 redirect map, no loops, no broken old URLs, no duplicate canonical targets.
- Run accessibility, performance and mobile checks.
- Verify Search Console sitemap and indexing only after the approved production release.

Platform release checks:
- Clean CI; no known critical/high security issue left unexplained.
- RLS and role boundary tests pass.
- Authenticated seller upload E2E passes with actual private bucket and all evidence files.
- Checkout idempotency, inventory, order ownership and notification outbox tests pass.
- Backup restore drill succeeds and checksum is verified.
- Admin audit and least-privilege review passes.
- Production environment variables and Edge Function secrets are documented and manually reviewed.
- No production migration/secret/worker activation until a separate explicit release approval.
- One consolidated production deployment after all PRs are reviewed, ordered and merged.

## 14. Implementation roadmap

### Phase A — Architecture and baseline
- Adopt this architecture as the single source of truth.
- Inventory routes, open PRs, migrations, duplicate features, stale branches and CI.
- Build route/slug/canonical/redirect registry and module ownership map.
- Define design tokens, navigation taxonomy and shared component contracts.

### Phase B — Foundation and trust
- Finish seller onboarding, private evidence uploads, admin review and seller access lifecycle.
- Finish unified phone verification and One9 OTP/order notification outbox.
- Finish organization owner/manager/staff permissions and verified wholesaler workspace.
- Finish guest checkout, idempotency, order lifecycle and shared orders.

### Phase C — Commerce and ecosystem
- Marketplace/Plant Market shared experience and product data quality.
- Sell Harvest, Buyer Demands, RFQ, wholesale quotes, invoices/PO and transport flows.
- Unified notifications, saved items, support and settings.

### Phase D — User experience
- Home feed, role-aware shortcuts, universal search, simple mobile navigation and progressive onboarding.
- Low-bandwidth, accessibility, empty states, help and recovery flows.
- Admin Control Center consistency across all routes.

### Phase E — SEO/AEO/GEO growth system
- Audit every existing indexable URL and map search intent.
- Improve technical SEO, sitemap, robots, canonical, hreflang, redirects and schema.
- Upgrade SEO landing CMS and page quality gates.
- Create priority landing pages only from validated keyword/topic map and verified content.
- Build topic clusters, internal links, source citations, author/reviewer and update workflow.
- Measure Search Console and conversion outcomes after launch.

### Phase F — Reliability and launch readiness
- Security/RLS review, performance and accessibility.
- Backup/restore drill, observability, quota and cost review.
- Complete E2E and regression suites.
- Consolidate migrations and PRs in dependency order.
- Prepare one production release checklist and rollback plan.
- Deploy only after explicit owner approval.

## 15. Initial repo audit observations (2026-12-02)

These are observations from the current `main` branch, not assumptions about future implementation:
- Existing Next.js routes already cover Marketplace, Plant Market, blog, learn, tools, weather, crop disease, harvest, buyer demands, bulk/custom order, jobs and generic SEO landing pages.
- `app/sitemap.ts` already dynamically includes active products, plants, published landing pages, articles, jobs and approved exchange listings; it should be audited for section coverage, last-modified accuracy, limits and failure visibility.
- `app/robots.ts` already allows OAI-SearchBot and public routes while excluding sensitive route families; keep crawl policy intentional and test it.
- `app/layout.tsx` already emits Organization and WebSite JSON-LD; centralize and de-duplicate schema generation as route coverage expands.
- `app/landing/[slug]/page.tsx` currently renders a generic WebPage plus optional FAQPage schema. It needs richer content contracts, safe canonical validation, internal links, authorship/sources, page-type-specific schema and editorial quality gates before it can be the primary SEO landing-page engine.
- Plant Market product pages already expose botanical fields and product schema; the current botanical schema improvement is tracked separately.
- Marketplace product pages already support human-readable slugs and slug-history redirects; extend this pattern rather than breaking existing URLs.
- Several open Draft PRs cover onboarding, private uploads, admin seller controls, verified wholesaler, start hub, organization permissions, phone verification/outbox and botanical schema. They must be reconciled on current main, tested and dependency-ordered; stale PRs must not be merged blindly.

## 16. Definition of “ready for one production release”

AGRIVA is ready only when:
1. Every approved module in this architecture is implemented or explicitly deferred by the owner.
2. No open release-blocking CI/E2E/security failure remains.
3. All database migrations are reviewed, ordered and tested against a disposable local/test database.
4. SEO landing pages have unique intent, source-backed content, valid canonicals, schema and internal links.
5. Core user journeys work on low-end mobile: browse, search, buy, sell, verify, track, request quotes and get help.
6. Admin can safely operate seller, organization, content and support workflows.
7. Backups restore successfully and rollback steps are ready.
8. Environment, SMS, scheduled jobs and analytics are configured and reviewed.
9. Owner explicitly approves the consolidated production release.

**Non-goal:** guaranteeing first-page rankings or AI citations. AGRIVA will build the strongest controllable technical, editorial, trust and user-experience foundations, then improve from measured search and conversion data.
