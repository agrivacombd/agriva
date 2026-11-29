# AGRIVA Unified Marketplace — Implementation Backlog

**Decision:** Unified Marketplace; full planned release scope. Execute no-cost source and CI work on GitHub Free. No paid Supabase project/branch, Vercel quota purchase, hosted environment mutation, Production migration, merge, or deployment is authorized by this backlog.

## P0 — Release safety and security

### P0.1 Confirm environment identity and isolation
- Confirm the authoritative Production Supabase project and the intended target for each Vercel environment without decrypting or exposing credentials.
- Verify every public and server-side Supabase connection family for Preview and Production.
- Do not perform write-capable Preview QA while Preview may share Production credentials.
- Existing editorial staging is incomplete and is not an acceptable full Marketplace/Plant Market staging target.

### P0.2 Resolve migration drift on disposable local Supabase first
- Replay and validate repository security migrations against disposable local Supabase in GitHub Actions.
- Cover SECURITY DEFINER execute grants, fixed search_path, trigger-only helper isolation, RLS, storage policies and role boundaries.
- Keep the five server-only RLS tables without broad client policies unless a reviewed product requirement proves client access is needed.
- Do not apply candidate migrations to a hosted database until environment identity and an isolated target are verified.

### P0.3 Complete exact-head CI and synthetic QA
- Run Quality (lint, TypeScript, regression suite and production build).
- Run local Supabase Auth/PostgREST integration, migration assertions and positive/negative authorization tests.
- Run authenticated Plant Market seller-verification browser E2E using synthetic users and disposable local Supabase.
- Run desktop/mobile browser QA and retain artifacts/logs.
- Record results against the exact PR head SHA; a local CI pass is not hosted Preview approval.

### P0.4 Human review and accessibility
- Obtain independent human review for seller-verification and security-sensitive PRs.
- Complete WCAG 2.2 AA review for critical seller application, Admin review and commerce journeys.
- Resolve all blocking findings and record evidence before merge.

## P1 — Reconcile and finish existing feature PRs

### P1.1 Seller identity and application flow — PR #416
- Review district/upazila validation, identity evidence requirements, private storage, API authorization and Admin signed-link review.
- Verify positive and negative synthetic-user cases.
- Resolve review comments and obtain independent approval before merge.

### P1.2 Plant Market conversion — PR #378
- Reconcile wishlist, recently viewed, customer reviews/moderation, combo cart and COD checkout against current main and the unified commerce contract.
- Keep delivery fee disclosure explicit; do not represent estimated delivery as guaranteed.
- Decide and document whether wishlist/recently-viewed remain browser-local or need account sync.
- Validate review ownership, pending moderation, verified-purchase integrity, private photo storage and checkout idempotency.
- Validate the review migration locally; Production migration remains separately gated.

### P1.3 Plant Market Admin catalog — PR #318
- Reconcile with merged Admin Control Center and current seller verification permissions.
- Validate server-side search/pagination, product status transitions, moderation notes and verified-seller publish guard.
- Add/retain positive and negative authorization regression tests.
- Keep Marketplace product data and authorization separate.

### P1.4 Marketplace engagement and wholesaler onboarding — PR #405
- Validate notification deduplication, user preferences, buyer-demand matching, wholesaler approval and inquiry privacy.
- Validate push subscription Origin checks, endpoint allowlist, outbox claim/retry/cleanup and secret rejection.
- Mock provider tests are not proof of live Web Push delivery.
- Live provider delivery requires isolated hosted staging and non-production VAPID/dispatch secrets; do not use Production credentials.

### P1.5 Legacy seller-verification documentation — PR #412
- Reconcile against merged PRs #406 and #410 and the current unified architecture.
- Remove stale claims about open/unfinished Admin functionality.

## P2 — Unified commerce architecture

- Keep one AGRIVA account and shared buyer/seller identity foundation.
- Keep Marketplace and Plant Market application decisions and grants distinct.
- Keep separate product tables, inventory rules and authorization/RLS boundaries.
- Define shared cart/checkout/order contracts only after compatibility and transaction-boundary review.
- Define shared payment orchestration, COD reconciliation, commission/refund/payout ledger and invoice contract.
- Define delivery orchestration with market-specific constraints and transparent fees.
- Unify notifications, moderation, support, analytics and Admin navigation without widening permissions.

## P3 — Hosted release gates (deferred under GitHub-Free-only instruction)

- Establish a full-schema isolated hosted staging target only if a genuinely free, approved option exists; otherwise keep this gate blocked.
- Configure branch-scoped Vercel Preview variables only after the isolated backend is verified.
- Complete authenticated hosted Preview QA, upload/storage review, accessibility sign-off and independent security review.
- Prepare a separate Production migration/deployment plan with rollback and monitoring.
- Obtain explicit user approval before any Production mutation, migration, merge or deployment.

## No-cost execution acceptance criteria

- All source changes are isolated in feature branches and reviewed through PRs.
- Local disposable Supabase migration/security tests and synthetic E2E pass on exact PR heads.
- CI artifacts and failure logs are retained.
- No paid resource is provisioned; no Production data, schema, secrets, Auth, Storage, Vercel environment or deployment is changed.
- All hosted, human-review and release blockers remain explicitly documented until evidence closes them.


## P2.1 Agricultural Commerce Ecosystem persona contracts

See [AGRIVA Agricultural Commerce Ecosystem Blueprint](../AGRIVA_AGRICULTURAL_COMMERCE_ECOSYSTEM_BLUEPRINT.md).

- Buyer: discovery, comparison, retail checkout, demand/RFQ, order tracking, invoice, return/dispute.
- Retail Seller: organization-scoped onboarding, store/team, catalogue, stock, order fulfilment, COD and payout reconciliation.
- Farmer/Producer: farm profile, harvest supply (crop/grade/quantity/window), buyer matching, collection and settlement.
- Wholesaler: verified supply capability, private RFQ quoting, procurement/fulfilment and B2B reporting.
- Admin: capability-scoped verification, moderation, commerce exceptions, disputes, audit and analytics.
- One account; explicit, scoped, revocable capabilities. Never collapse distinct seller permissions into a generic seller flag.
- Preserve Marketplace vs Plant Market product/order/RLS boundaries; preserve farmer demand responses vs wholesaler RFQ quotes.
- Shared commerce contracts must be proven compatible before any schema/table consolidation.

## P2.2 Ecosystem implementation sequence

1. Route/schema/API/RPC/permission inventory for all five personas.
2. Role-aware navigation and seller capability foundation.
3. Farmer supply + buyer demand + wholesaler RFQ end-to-end lifecycle.
4. Unified buyer discovery and safe cross-domain checkout/order orchestration.
5. Delivery, COD/payment ledger, refund/payout reconciliation.
6. Trust, support, analytics and privacy-safe matching.
7. Persona-specific synthetic authenticated E2E, negative authorization tests and accessibility sign-off.

Acceptance criteria are in the ecosystem blueprint. Blueprint is an architecture contract, not a claim that every feature is already shipped.
