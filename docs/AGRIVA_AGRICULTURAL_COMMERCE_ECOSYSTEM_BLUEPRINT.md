# AGRIVA Agricultural Commerce Ecosystem — Product & Technical Blueprint

**Decision:** AGRIVA is a multi-sided agricultural commerce ecosystem, not a generic product catalogue. The initial ecosystem serves Buyers, Retail Sellers, Farmers, Wholesalers and Admins through one account system and shared commerce capabilities, while preserving domain-specific authorization and product lifecycles.

**Status:** Architecture baseline and delivery contract. This document does not claim that every capability below is already implemented or enabled in production.

## 1. Product vision

Connect the agricultural value chain in Bangladesh:

`Farmer / Producer → Aggregator / Wholesaler → Retail Seller → Buyer`

AGRIVA should also support direct farmer-to-buyer sales, business procurement, institutional/bulk demand, agricultural inputs and Plant Market products where their operational rules differ.

The platform should reduce market friction by providing:
- discoverable, trustworthy supply and demand;
- transparent quantities, grades, availability windows, locations and landed costs;
- verified seller identities and accountable moderation;
- safe ordering, payment/COD reconciliation, delivery and dispute workflows;
- useful market intelligence without exposing private buyer/supplier information;
- mobile-first Bangla UX, with English support where useful.

## 2. Personas, workspaces and permissions

A person may hold more than one business role. A single login does not mean every role has the same permissions. Role activation is explicit, scoped and revocable.

| Persona | Primary jobs | Workspace capabilities |
|---|---|---|
| Buyer (individual/business) | Find products, compare sellers, request bulk quotes, order and track | Search/discovery, saved items, cart, checkout, order history, invoices, returns/disputes, demand/RFQ, notifications |
| Retail Seller | List products, manage stock/prices, fulfil retail orders | Seller onboarding, store profile, product/catalogue, inventory, order processing, shipping, returns, sales/payout reports |
| Farmer / Producer | Publish harvest/supply, discover buyers, plan fulfilment | Farm/producer profile, crop/harvest listings, quantity and harvest windows, buyer-demand matching, offers, collection/transport requests, settlement history |
| Wholesaler | Aggregate supply, quote bulk demand, manage B2B procurement | Verification, supply catalogue, buyer RFQs, invitations, private quotes, fulfilment, procurement lots, delivery and margin reports |
| Admin / Operations | Govern trust, safety, commerce and platform health | Role/capability-scoped queues, seller verification, catalogue moderation, order/payment/delivery exceptions, disputes, audit and analytics |

### Identity and authorization rules
- One AGRIVA account and authentication identity.
- A user can be a buyer and apply for one or more seller capabilities.
- Seller applications, verification evidence and review history use the shared identity foundation.
- Marketplace seller access remains organization/member scoped.
- Plant Market access remains domain/profile scoped.
- Farmer, Retail Seller and Wholesaler permissions are distinct capabilities; do not infer them from a generic `seller` boolean.
- Admin access is server-enforced using existing permission/capability checks; hidden navigation is not authorization.
- Private identity documents and contact details never become public catalogue or RFQ fields.

## 3. Ecosystem modules and user journeys

### A. Buyer commerce
1. Discover by product, crop, category, location, seller verification and availability.
2. Compare price, grade/specification, minimum order, delivery options and seller trust.
3. Buy retail items through existing marketplace checkout.
4. Submit a buyer demand or bulk RFQ when a catalogue listing does not meet the need.
5. Compare approved quotes by total landed cost, quantity, quality, delivery window and terms.
6. Place/confirm order, pay using supported method or COD, track fulfilment and raise a dispute.
7. Review only eligible completed/verified purchases; moderation remains in place.

### B. Retail Seller operations
1. Apply and complete identity/business verification.
2. Create a store and add authorized team members with least-privilege permissions.
3. Publish approved products with truthful descriptions, units, images, stock and prices.
4. Receive orders and accept/reject within policy-defined windows.
5. Pack, dispatch, update delivery state, handle cancellation/returns and reconcile COD.
6. View sales, fees, payout status and operational performance.

### C. Farmer / Producer operations
1. Create a producer/farm profile and add location at an appropriate privacy level.
2. Publish harvest availability with crop, variety, grade, quantity, unit, harvest date/window and pickup/delivery options.
3. Receive matching buyer demand and wholesaler interest without exposing personal phone/address publicly.
4. Confirm price, quantity, quality and collection terms.
5. Track collection, delivery, buyer acceptance and settlement.
6. Access seasonal sales history and demand signals; any agronomic recommendation must be labelled as guidance, not guaranteed outcome.

### D. Wholesaler / B2B operations
1. Apply for wholesaler verification and supply-region/product capabilities.
2. Maintain available lots, grades, quantity bands, dispatch windows and fulfilment capacity.
3. Discover eligible public RFQs or receive account-specific invitations.
4. Submit private quotes; competing wholesalers cannot see one another's quotes or buyer PII.
5. Confirm quote acceptance and fulfilment in an auditable transaction.
6. Manage procurement lots, partial fulfilment, transport and reconciliation.

### E. Admin / Operations
- Seller identity and evidence review.
- Farmer, retail seller and wholesaler capability approvals/suspensions.
- Product/harvest listing moderation and quality complaints.
- Buyer demand/RFQ publication, invitations and quote moderation.
- Order, payment, COD, delivery, refund, payout and dispute queues.
- Role-scoped dashboards, immutable audit history and operational alerts.
- Admin actions require server-side permission checks, reason/confirmation where sensitive, and auditable actor/time/target.

## 4. Shared platform services

Build shared capabilities only where the lifecycle and security semantics are genuinely common:

1. **Identity & trust:** account, profile, seller applications, verification evidence, reviewer history, capability grants.
2. **Catalogue discovery:** taxonomy, search, filters, media, SEO, moderation and availability signals.
3. **Supply & demand:** farmer harvest listings, retail catalogue stock, wholesaler supply, buyer demand and RFQs.
4. **Commerce orchestration:** cart/checkout contracts, order state machine, idempotency, invoices and cancellation.
5. **Money ledger:** payment events, COD reconciliation, fees/commission, refunds, payout liabilities and settlement history.
6. **Fulfilment:** delivery quote, pickup/collection, shipment events, proof of delivery and exception handling.
7. **Communication:** in-app/email/push notifications, preferences, deduplication, retries and outbox.
8. **Trust & support:** reviews, reports, moderation, disputes, returns and support cases.
9. **Intelligence:** demand/supply aggregates, seller performance, market insights and operational metrics with privacy-safe aggregation.
10. **Admin control plane:** navigation, permissions, queues, audit and system health.

## 5. Domain boundaries — do not flatten unlike workflows

- Keep Marketplace and Plant Market product tables, inventory rules, checkout/order lifecycle and RLS boundaries separate until compatibility is proven.
- Keep farmer harvest listings distinct from retail product listings; harvest supply has crop/grade/harvest-window/collection semantics.
- Keep buyer-demand responses distinct from wholesaler RFQ quotes. Farmer responses must never be copied into wholesaler quote tables.
- Keep Marketplace organization-scoped seller grants distinct from Plant Market domain/profile grants.
- A quote acceptance is not automatically a paid order. Confirm stock, terms, delivery and transaction state before creating an order.
- Do not invent inventory, seller verification, ratings, market prices, transport capacity or delivery promises.
- Shared services must call domain-specific policies; shared UI must not create a shared authorization shortcut.

## 6. Canonical lifecycle contracts

### Seller capability
`draft → submitted → under_review → approved | rejected | needs_changes → suspended | revoked`

Each transition must record actor, timestamp, reason and evidence reference. Approval grants only the capability and scope reviewed.

### Listing
`draft → pending_review → active → paused | sold_out | rejected | archived`

Public discovery includes only approved, active listings with valid availability. Farmer harvest listing and retail product listing may share moderation concepts but not required fields.

### RFQ / quote
`draft → pending_review → published/private_invites → quoting → quotes_review → selected | expired | cancelled`

Quotes are private to the buyer, submitting wholesaler and authorized admins. Quote selection must be atomic and idempotent. A selected quote moves to order confirmation, not directly to paid.

### Order and fulfilment
Use explicit, auditable transitions such as:
`pending_confirmation → confirmed → processing → ready_for_dispatch → dispatched → delivered → completed`
with controlled branches for `cancelled`, `delivery_failed`, `return_requested`, `returned`, `refund_pending`, `refunded`, `disputed`.
Exact state mapping must be reconciled against the existing Marketplace and Plant Market order schemas before shared orchestration is implemented.

### Money
Every payment, COD collection, fee, refund and payout must be represented as an idempotent event/ledger entry with currency (BDT), amount precision, source reference and reconciliation status. Never mutate a displayed balance without a corresponding auditable ledger movement.

## 7. Bangladesh-first product requirements

- Bangla-first, mobile-first journeys; usable on low-bandwidth connections and common Android devices.
- District/upazila location fields; public listings show only the least precise location necessary.
- Explicit units and conversions (kg, maund, bag, piece, litre, etc.). Never assume a universal maund conversion; conversion must be configured, displayed and confirmed.
- BDT totals computed server-side using decimal/minor-unit-safe arithmetic.
- Clear retail vs wholesale minimum quantities, grade/quality specification, packaging, loading/unloading, transport and other fees.
- COD only where supported and operationally verified; do not imply cash settlement has occurred before reconciliation.
- Consent-led sharing of buyer/seller phone numbers and addresses; no public PII in search, SSR, metadata, logs or notifications.
- Accessible forms, keyboard operation, visible validation and WCAG 2.2 AA target for critical journeys.

## 8. Delivery roadmap and acceptance gates

### Phase 0 — Inventory and contracts
- Map existing routes, tables, migrations, RLS, RPCs, server actions, APIs, notifications, payment and delivery integrations.
- Map existing capabilities to the personas above; identify duplication and missing workflow edges.
- Produce route/data/permission matrix and event/state contracts.
- No schema changes until ownership and migration history are verified.

### Phase 1 — Trust and role foundation
- Complete seller identity verification and scoped capability grants.
- Add clear role-aware workspace navigation without duplicating account identities.
- Verify positive and negative authorization for buyer, farmer, retail seller, wholesaler and admin.
- Private evidence storage and signed access only.

### Phase 2 — Supply and demand network
- Reconcile Farmer harvest/sell-my-harvest and buyer-demand workflows.
- Complete wholesaler verification, supply matching and RFQ privacy boundaries.
- Add stock/availability freshness and moderation state.
- Validate no unauthorized PII or competing quote disclosure.

### Phase 3 — Unified buyer commerce
- Standardize discovery and product comparison while preserving domain-specific detail pages.
- Reconcile carts, checkout, order IDs/state transitions and idempotency across domains.
- Add invoice, cancellation, returns and buyer support contracts.
- Do not consolidate product/order tables until a compatibility proof and migration plan exist.

### Phase 4 — Fulfilment and financial operations
- Connect pickup, transport, delivery tracking, COD reconciliation, payment events, refund and payout ledgers.
- Add exception queues and auditable reconciliation.
- Live provider tests require isolated non-production credentials and staging.

### Phase 5 — Intelligence and ecosystem scale
- Privacy-safe demand/supply analytics, seller performance and regional insights.
- Better matching and recommendations with explainable ranking inputs.
- Integrations for cooperatives, institutional buyers, logistics providers and other partners only after permission and data-sharing contracts.

### Release acceptance
- Exact-head CI: lint, TypeScript, unit/regression tests, production build.
- Disposable local Supabase integration with migration replay and role/RLS tests.
- Authenticated synthetic E2E for each persona and critical end-to-end journey.
- Negative tests: anonymous access, cross-user reads, cross-seller writes, competitor quote reads, role escalation, expired invitation, replay/double submit, amount tampering and private-file access.
- Desktop/mobile accessibility review and WCAG 2.2 AA sign-off.
- Independent human review for security-sensitive changes.
- Isolated hosted Preview backend proven before write-capable Preview QA.
- Production mapping, migration plan, rollback and explicit approval before any Production change.

## 9. Existing implementation inventory to reconcile (not duplicate)

The repository already contains substantial work for:
- Marketplace catalogue, search, product pages, cart and COD checkout.
- Plant Market catalogue, seller verification workspace, inventory and independent checkout/order lifecycle.
- Seller identity/application foundation and module-access grants.
- Farmer harvest listings, buyer demand board and farmer-demand matching.
- Buyer-demand to wholesaler RFQ draft/conversion and wholesaler supply/engagement workflows.
- Admin Control Center, moderation, audit and operational queues.
- Notifications, payment webhooks, COD/payout reservation and analytics regressions.

These are starting points, not proof that every journey is production-ready. Each module must be mapped to the persona and lifecycle contracts above, then tested against current schema and authorization.

## 10. Non-goals and guardrails

- No generic `role = seller` shortcut across all domains.
- No forced merge of unlike product, inventory, order or permission models.
- No public exposure of buyer phone/address, identity evidence, RFQ quotes or seller-only stock data.
- No real payment, payout, shipping or market-price claims without verified integrations/data.
- No paid Supabase/Vercel resources under the current no-cost instruction.
- No Production DB/schema/Auth/Storage/environment/deployment mutation without explicit user approval.
