# AGRIVA Unified Marketplace — Phase 0 Audit Report

**Audit date:** 2026-11-29  
**Architecture decision:** Unified Marketplace  
**Release scope:** Full planned release  
**Repository baseline:** `main` at `8b078f9d859dad8abf1e26d0cd0691be9958dd96`  
**Scope:** Plant Market + General Marketplace, seller/buyer onboarding, catalog, checkout, orders, payments, delivery, Admin, security, CI and deployment.  
**Change boundary:** Read-only audit. No database mutation, secret decryption, PR merge, or Production deployment performed.

## 1. Executive summary

AGRIVA already contains substantial marketplace infrastructure. The correct strategy is to integrate and harden the existing systems, not build a second marketplace or duplicate identity/order/payment subsystems.

The target is one account and shared commerce foundation with two independent product domains:
- **General Marketplace:** existing marketplace catalog, organization-scoped sellers, buyer demands/RFQ, cart, checkout, orders, commissions and payment workflows.
- **Plant Market:** dedicated plant/nursery catalog and plant-specific attributes, seller access, cart, checkout, orders and plant-care content.
- **Shared platform services:** authentication, buyer/seller profiles, address book, notifications, order/payment primitives where compatible, delivery orchestration, reviews, Admin RBAC, audit, analytics and support.

A key architectural constraint is already present: the two product domains have separate product tables and market authorization semantics. They should share the account and service layer without collapsing their distinct product, inventory, seller-eligibility or RLS boundaries.

## 2. Verified repository and pull request state

Repository:
- `agrivacombd/agriva`, public, default branch `main`.
- Current audited main SHA: `8b078f9d859dad8abf1e26d0cd0691be9958dd96`.
- Next.js 16.4.5, React 19.3.1, TypeScript 5.7.3, Supabase JS 2.57.4.
- Existing scripts cover marketplace, Plant Market, COD cart, seller verification, Admin permissions, security and browser workflows.

Relevant PRs:
- **#410 — Admin Control Center:** merged to main. Older Phase 0 seller-verification documentation in #412 incorrectly described it as still open; documentation must be reconciled against current main.
- **#406 — Admin application management:** merged. Reuses the shared application review path and provides separate Marketplace Seller Applications queue; Plant Market remains in the Identity Verification queue.
- **#416 — Plant Market seller location and identity evidence:** open, unmerged; head `d2dc287333868f332c2a83a690ad0306726f5d10`. GitHub CI run `46256892954` completed successfully. Quality job, authenticated Plant Market seller verification E2E, and local Supabase Auth/PostgREST integration all passed. Exact-commit Vercel Preview is READY at `https://agriva-p8g6-3fv19fxze-agriva1.vercel.app`. No PR reviews are recorded yet. Do not merge before human review and Preview environment isolation.
- **#378 — Plant Market conversion/reviews/combos/delivery:** open, unmerged. Includes wishlist, reviews, moderation, combos and Plant Market checkout. Its description explicitly says delivery fee is not included, wishlist/recently viewed are browser-local, and its customer-review migration has not been applied to Production.
- **#318 — Plant Market Admin product management:** open Draft, unmerged. Adds listing management and moderation controls for `plant_market_products`; requires CI, Preview and authorization validation.
- **#405 — Marketplace engagement, notifications and wholesaler onboarding:** open Draft, unmerged. Real push delivery is not verified. Its release notes warn that global Preview Supabase credentials point to Production and require branch-scoped isolated staging configuration before Preview QA.
- **#412 — Seller verification Phase 0 docs:** open Draft, based on an older main SHA. It contains useful seller-verification architecture, requirements, permissions, migration plan and risk register, but must be reconciled with the merged #406/#410 changes and the wider unified-marketplace scope.

## 3. Existing data architecture observed

The full AGRIVA-shaped Supabase project visible to the connected account contains 80+ public tables, including:
- Shared account and seller access: `profiles`, `organizations`, `organization_members`, `module_access_applications`, `user_module_grants`, `gardener_profiles`, `module_access_application_events`.
- General Marketplace: `products`, `product_categories`, `product_subcategories`, `carts`, `cart_items`, `marketplace_orders`, `marketplace_checkouts`, `marketplace_order_idempotency`, `buyer_demands`, `buyer_demand_responses`, `bulk_requests`, `bulk_quotes`, `bulk_item_offers`, `bulk_item_awards`.
- Plant Market: `plant_market_products`, `plant_market_carts`, `plant_market_cart_items`, `plant_market_checkouts`, `plant_market_orders`, `plant_market_order_items`, `garden_plants`, `garden_care_tasks`.
- Commerce/support: `payment_transactions`, `cod_collection_events`, `commission_ledger`, `reseller_commissions`, `transport_bookings`, `transport_quotes`, `admin_audit_log`.

All listed public tables reported RLS enabled in the inspected full-schema project. This is not proof that every policy is correct; policies, grants, RPCs, triggers and storage policies still require table-by-table review.

The existing seller architecture should be reused:
- `module_access_applications` as application workflow source.
- `user_module_grants` as seller permission source.
- `organizations` for Marketplace business identity and organization scope.
- `gardener_profiles` for Plant Market profile/verification.
- `module_access_application_events` for append-only history.
- `admin_review_module_application` as transactional Admin decision path.
- Existing private `identity-verification` Storage bucket.

Marketplace access is organization-scoped; Plant Market access is global. Keep these separate in API and database enforcement.

## 4. Supabase environment and security findings

The connected Supabase account lists:
- `supabase-coral-clock`: ACTIVE_HEALTHY; full AGRIVA-shaped schema and 160 migration records. This appears to be the primary/full-schema candidate, but the Production mapping must be confirmed against Vercel's configured integration by an authorized project owner. Do not assume the project name proves environment.
- `agriva-editorial-staging`: ACTIVE_HEALTHY; only a small editorial + bulk-RFQ subset (19 migrations and 12 public tables). It is **not** a complete Marketplace/Plant Market staging database and must not be used for full commerce QA without an explicit schema-alignment plan.
- `agriva-identity-approval-test`: INACTIVE.
- `agriva-guest-checkout-e2e`: INACTIVE.

Security Advisor on the full-schema candidate reported:
- 5 RLS-enabled tables with no policies: `buyer_demand_rfq_conversions`, `crop_health_feed_slug_registry`, `marketplace_order_idempotency`, `product_rank_daily_metrics`, `product_rank_events`. Review actual table grants and intended access; do not add broad policies just to silence the Advisor.
- 4 anon-callable SECURITY DEFINER routines: `get_green_impact_metrics()`, `get_ranked_marketplace_products(...)`, `get_ranked_plant_market_products(...)`, `rls_auto_enable()`. The first three may be intentional public read RPCs; verify their output and search_path. The event-trigger helper must not be callable by anon/authenticated clients.
- 38 authenticated-callable SECURITY DEFINER routines. This is a review queue, not proof that every routine is exploitable. Inventory intended callers, explicit EXECUTE grants, authorization predicates, search_path, transaction semantics and input validation.
- Performance Advisor reported RLS init-plan warnings, unindexed foreign keys, unused indexes and multiple permissive policies. Review with workload/query evidence; do not blindly remove indexes or combine policies.

The editorial staging project separately reports 11 authenticated-callable SECURITY DEFINER functions and leaked-password protection disabled. Those findings apply to that staging project only and must not be represented as Production findings.

## 5. Vercel and Preview deployment findings

- Vercel project: `agriva-p8g6`, Next.js, domains include `agriva.com.bd` and `www.agriva.com.bd`.
- SSO protection is enabled for non-custom deployment URLs.
- Current Production-target deployment observed: READY, main SHA `8b078f9d859dad8abf1e26d0cd0691be9958dd96`.
- PR #416 exact-SHA Preview is READY and tied to the expected branch/head SHA.
- No branch-scoped Preview environment variables were found for `feat/plant-market-seller-location-identity-docs`.
- Existing #405 release notes explicitly warn that global Preview Supabase credentials point to Production. Therefore, do not perform write-capable Preview QA (submit applications, upload evidence, create products/orders, moderate, or test payment) until a dedicated branch-scoped isolated Supabase target is configured and verified.
- Never decrypt or expose Vercel secrets as part of this audit.

## 6. Architecture decision

Adopt a **Unified Marketplace**:
1. One AGRIVA account, login, buyer identity and seller identity.
2. Shared seller application/evidence foundation and shared Admin review infrastructure.
3. Independent Marketplace and Plant Market application decisions and grants.
4. Separate product domains and domain-specific catalog attributes.
5. Shared catalog primitives where compatible (category metadata, media pipeline, search, moderation contracts), without forcing both product models into one table.
6. Shared cart/checkout/order service contract only after a compatibility audit; keep separate order tables/transactions until a safe migration path is proven.
7. Shared payment orchestration, COD reconciliation, refund ledger and invoice contract.
8. Delivery orchestration with product/plant-specific shipping constraints and transparent fees.
9. Shared notifications, review moderation, customer support and analytics.
10. One Admin Control Center with capability-scoped modules, market filters and auditable actions.

## 7. Critical release gates

- Confirm the authoritative Production Supabase project and map every Vercel environment/branch to its intended database without reading secrets.
- Establish a full-schema isolated staging environment. Current editorial staging is insufficient.
- Reconcile the old #412 documentation with current main.
- Review the full SECURITY DEFINER and RLS Advisor findings by intended behavior; fix P0 authorization issues first.
- Complete #416 human review and authenticated QA only after Preview isolation.
- Reconcile #378 and #318 before implementing duplicate Plant Market cart/review/Admin functionality.
- Define the unified commerce contract and explicitly document which legacy flows remain separate.
- No Production migration, secret change, Auth setting change, merge or deployment without a separate reviewed change plan and explicit user approval.

## 8. Audit limitations

This is a read-only integration and metadata audit. No live checkout/payment was made; no real customer data was inspected; no secrets were decrypted; no Production schema, data, Storage, Auth or Vercel configuration was changed. The exact Production Supabase project identity and the full live application behavior still need owner confirmation and isolated authenticated QA.
