# AGRIVA Unified Marketplace — Implementation Backlog

**Architecture:** Unified  
**Release scope:** All planned core and advanced features  
**Baseline:** main `8b078f9d859dad8abf1e26d0cd0691be9958dd96`  
**Policy:** All implementation begins in feature branches with CI and Preview gates. Production changes require explicit approval.

## Priority definitions

- **P0 — Safety/blocker:** must be resolved before write-capable Preview QA or any release.
- **P1 — Core release:** required for a professional marketplace launch.
- **P2 — Advanced capability:** complete before claiming the full release scope is finished.
- **P3 — Optimization:** scale, analytics and continuous improvement.

## P0 — Environment, security and release foundations

### P0.1 — Environment map and isolation
- Confirm which Supabase project is Production and which project can safely be used as full-schema staging.
- Create or provision an isolated full-schema staging environment only after cost/ownership confirmation if needed.
- Configure branch-scoped Preview Supabase URL and publishable/anon key for every commerce/seller feature branch.
- Verify Preview deployment metadata and runtime target without printing secrets.
- Add a CI guard that fails if write-capable Preview branches point to Production.
- Add documented synthetic accounts/data only; never use real customer identities for QA.

**Acceptance:** PR Preview writes can only reach isolated staging; production domain remains unchanged.

### P0.2 — Database authorization audit
- Inventory all Marketplace and Plant Market tables, policies, grants, RPCs, triggers and Storage policies.
- Review the 5 RLS-enabled/no-policy findings against explicit table grants and intended server-only access.
- Review all 4 anon-callable and 38 authenticated-callable SECURITY DEFINER routines for caller intent, EXECUTE grants, authorization, search_path, input bounds and transaction safety.
- Ensure `rls_auto_enable()` cannot be invoked by anon/authenticated clients while preserving its trigger binding.
- Verify every product, cart, checkout, order, review, moderation, seller-grant, COD, refund and payout write path.
- Add negative tests for cross-user access, cross-organization access, cross-market grants, non-admin calls and expired/revoked grants.
- Review leaked-password protection on the authoritative Auth project with the owner; do not change Auth settings without approval.

**Acceptance:** No unauthorized caller can read/write another user's data or cross market/organization boundaries; security exceptions are documented and tested.

### P0.3 — Seller verification release gate
- Finish #416 review against exact SHA and close any reviewer findings.
- Reconcile #412 architecture documents with current main and merged #406/#410.
- Confirm seller categories and conditional document matrix with product/legal owner.
- Define identity verification claims precisely; NID document upload alone must not be described as government-verified identity.
- Approve lawful basis, consent, retention/deletion, reviewer access, breach response and manual fallback before collecting sensitive identity documents at scale.
- Verify private bucket, applicant ownership, MIME signature, file size/count, signed-link expiry and evidence-access audit.
- Separate Identity Verified, Business/Nursery Verified and Market Seller Access badges.
- Add explicit request-more-information state only with database-supported transition and audit event.

**Acceptance:** Authenticated synthetic applicant/reviewer/non-reviewer tests pass; no raw identity data appears in logs, analytics or public APIs.

### P0.4 — Existing PR and branch reconciliation
- #416: human review and isolated Preview QA.
- #378: compare current branch with main, decide keep/rebase/split, resolve COD fee disclosure, review purchase/review integration and migration state.
- #318: compare against current Admin Control Center, decide whether its Plant Market product manager is still needed, and validate capability checks.
- #405: isolate Preview, verify real provider delivery in non-production, reconcile its notification tables/functions with current main.
- #412: supersede or refresh stale Phase 0 seller-verification docs.
- Do not merge any of these automatically or use an old Preview as evidence for a new SHA.

**Acceptance:** Each PR has an explicit keep/rebase/close decision, exact-head CI, independent review and dependency notes.

## P1 — Core unified marketplace release

### P1.1 — Product and taxonomy contract
- Shared category/subcategory management with distinct Plant Market and General Marketplace taxonomies.
- Product type/category-specific required attributes and validation.
- Product title, bilingual name, description, SKU, unit, price, sale price, inventory, media gallery, condition, origin/source, location, delivery constraints and status.
- Plant-specific attributes: species/common/scientific names, cultivar/variety, plant age/height, pot size, grafted status, growing conditions, season, care instructions, pest/health disclosure and live-plant packaging.
- General product attributes: brand/manufacturer, model/size/weight, warranty/expiry/batch where relevant, source/registration evidence for regulated categories.
- Seller-owned draft/edit workflow; Admin moderation; safe slug/SKU uniqueness; bulk upload/import validation.

**Acceptance:** Invalid category attributes are rejected server-side; public pages expose complete and truthful product information.

### P1.2 — Seller workspace
- Unified seller dashboard with independent Marketplace and Plant Market access status.
- Seller categories: individual grower, nursery, producer, reseller, shop, dealer/distributor, cooperative and supplier.
- Business/nursery profile, contact, district/upazila/address, optional registration evidence where applicable.
- Product listing, inventory, pricing, orders, customer questions, return requests, reviews and sales summaries.
- Organization ownership/member roles for Marketplace; gardener/nursery domain profile for Plant Market.
- Store profile, public trust badges and seller policies.

**Acceptance:** Seller can only manage products/orders belonging to their authorized market and scope.

### P1.3 — Buyer storefront and discovery
- Unified account, search, category navigation and filters.
- Distinct Plant Market landing/category experience and general Marketplace storefront.
- Search by product/category/brand/price/location/seller; district/upazila filters.
- Product detail with gallery, stock, units, seller profile, delivery estimate, return policy and FAQs.
- Wishlist and recently viewed with account sync when authenticated.
- Product compare where attributes are comparable.
- Accessible responsive UI and bilingual content.

**Acceptance:** Search and filters preserve market context; no Plant Market listing leaks into General Marketplace unless explicitly cross-listed and approved.

### P1.4 — Cart and checkout
- One buyer cart experience with market-aware cart lines.
- Decide whether mixed-market cart is allowed. If allowed, split fulfillment/order groups safely; if not, block mixed carts clearly.
- Server-authoritative price, inventory, quantity, shipping and promotion calculations.
- Atomic stock reservation/decrement and rollback on failure.
- Idempotency keys and duplicate-submit protection.
- COD first; online gateway only after verified provider callback/signature/idempotency tests.
- Transparent shipping, taxes/fees and final total before confirmation.

**Acceptance:** Concurrent checkout cannot oversell; duplicate requests cannot create duplicate orders/charges; no unverified payment is marked paid.

### P1.5 — Orders, delivery and customer service
- Shared order status contract and immutable event timeline.
- Market-specific order/fulfillment adapters retained where necessary.
- Seller confirmation, processing, shipped, delivered, cancelled and return/refund states.
- Address book and delivery instructions.
- Courier integration interface, tracking number/status and manual fallback.
- District/upazila delivery rules, live-plant packaging and serviceability.
- Delivery charge calculation and disclosure before payment.
- Invoice/receipt, order notifications and support/dispute ticket.
- Cancellation and return eligibility/policy per product category.

**Acceptance:** Buyer, seller and Admin see consistent status; every state transition is authorized and audited.

### P1.6 — Admin Control Center
- One navigation shell with Marketplace and Plant Market modules.
- Seller/application queue with market filters, evidence checklist and review history.
- Product moderation, category/taxonomy management and safe bulk actions.
- Buyer, seller, order, payment, COD reconciliation, delivery, refund and complaint workspaces.
- Commission/payout review, promotions, banners and homepage content.
- Role/capability-scoped actions, reason-required sensitive operations and audit logs.
- Search, pagination, filters, export and empty/loading/error states.

**Acceptance:** UI and API/database enforce the same capability; no broad legacy-admin fallback for sensitive actions.

## P2 — Full release / advanced capabilities

### P2.1 — Payments, commissions and payouts
- Payment provider abstraction, verified webhook signature, event replay protection and reconciliation.
- COD collection and seller settlement ledger.
- Commission rules by market/category/seller contract.
- Seller payout profile and beneficiary verification before first payout.
- Payout request, approval, reservation, transfer reference and reconciliation.
- Refund/partial refund and chargeback/dispute ledger.
- MFA/step-up checks for beneficiary and payout changes.

### P2.2 — Reviews, trust and moderation
- Verified-purchase reviews linked to completed orders.
- Product/seller ratings, photos, helpful votes and abuse reporting.
- Admin moderation, fraud/spam detection and appeal.
- Clear trust labels and verification scope.
- No self-assigned verified-purchase flag.

### P2.3 — Notifications and communication
- In-app notifications and preferences.
- Email/SMS/WhatsApp provider abstraction where approved.
- Opt-in Web Push with isolated provider delivery tests, retries, expiry cleanup and rate limits.
- Buyer-seller inquiry thread with privacy controls and abuse reporting.
- Notification outbox and idempotent dispatch.

### P2.4 — Promotions and merchandising
- Coupons, bundles, volume discounts, campaign banners and featured products.
- Promotion eligibility, usage caps, start/end time and audit.
- Plant Market seasonal collections and nursery campaigns.
- Search ranking with transparent business rules and abuse monitoring.

### P2.5 — Returns, disputes and seller quality
- Category-specific returns and live-plant damage/DOA rules.
- Evidence upload and private case files.
- Dispute timeline, reason codes, SLA and escalation.
- Seller performance metrics based on reliable transaction data.
- Risk-based re-verification and suspension/reinstatement.

### P2.6 — Analytics and reporting
- Sales, orders, conversion, stock, cancellations, refunds and seller performance.
- Plant Market vs General Marketplace segmentation.
- Cohort and repeat purchase reports.
- Admin exports with PII minimization and permission checks.
- Consent-aware analytics; no identity document data in analytics.

## P3 — Scale and optimization
- Search indexing and typo/synonym support.
- Catalog caching and image transformation/CDN strategy.
- Inventory alerts and low-stock automation.
- Database query/index review based on real workload.
- Observability, error budgets, audit retention and backup restore drills.
- Load tests for search, product listing, checkout and Admin queues.
- SEO structured data, canonical pages, sitemap and Core Web Vitals.

## Release validation matrix

Every release candidate must pass:
1. Lint, TypeScript and production build.
2. Unit, API contract and regression tests.
3. Migration replay from clean database and upgrade from supported baseline.
4. RLS/Storage tests for anon, buyer A/B, seller A/B, Marketplace organization members, Plant Market sellers, reviewer, non-reviewer and Super Admin.
5. Cross-market and cross-organization negative authorization tests.
6. Checkout concurrency, stock integrity, idempotency, payment webhook and refund tests.
7. Authenticated browser E2E on desktop and mobile using synthetic accounts.
8. WCAG 2.2 AA automated and manual keyboard/screen-reader review.
9. Exact-SHA Vercel Preview with isolated Supabase.
10. Independent human review and documented sign-off.
11. Production migration preflight, backup/rollback plan and explicit user approval.
12. Post-release smoke tests, monitoring and rollback readiness.

## Production authorization boundary

This backlog does not authorize Production schema changes, data updates, Storage policy changes, Auth configuration changes, secret rotation, PR merges or deployments. Each such action needs a separately reviewed plan and explicit user approval.

## P0.5 — Confirmed Preview isolation and migration drift gate

**Current verified blockers:**
- Generic Vercel Preview and Production targets both have Supabase connection variable families configured.
- The seller-verification and unified-marketplace audit branches lack complete branch-scoped database overrides.
- The full-schema candidate Supabase project has only its default branch; no isolated dev branch was found.
- Its migration history does not include the latest repository hardening migrations dated 2026-11-29.
- On that candidate, `rls_auto_enable()` remains callable by anon/authenticated despite being bound to a DDL event trigger; the current repository migration already contains the intended revoke.
- Twelve authenticated-callable SECURITY DEFINER functions on that candidate still have public-first search paths. The existing repository hardening migration is designed to correct them.
- Five RLS-enabled internal tables with zero policies have no anon/authenticated direct table grants; retain this isolation and do not add broad policies.

**Tasks:**
1. Verify Production Supabase project identity and Vercel target mapping without decrypting secrets.
2. Select an existing complete isolated staging environment or request a user-approved cost quote for a full-schema Supabase branch/project.
3. Set branch-scoped Preview values for every Supabase URL/key and direct-DB variable family; ensure elevated keys are staging-only.
4. Add a Preview preflight check that fails closed if a branch is missing an explicit staging project reference or if its configured Supabase URL does not match that reference.
5. Reconcile migration history with repository migrations on isolated staging; do not infer Production identity from project names.
6. Run the existing hardening migration and regression SQL on isolated staging.
7. Add catalog assertions for trigger-only function privileges, SECURITY DEFINER search_path, intended public RPC grants and internal table direct grants.
8. Document exact staging project ref, branch, migration version and CI evidence (never secret values).

**Acceptance:** A Preview build cannot be used for write-capable QA unless all backend connections are demonstrably isolated from Production. The hardening migration passes on isolated staging, all authorization regression tests pass, and the Production target is separately confirmed. Any branch/project provisioning cost must be quoted and explicitly approved first.
