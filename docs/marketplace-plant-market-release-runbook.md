# Marketplace + Plant Market coordinated release runbook

Status: **pre-release only**. This document does not authorize a production migration, merge, or deployment.

## Current release inputs

- Pull request: [#564](https://github.com/agrivacombd/agriva/pull/564) (Draft)
- Branch: `feat/marketplace-plant-market-mobile-ux`
- Release scope: Marketplace / Plant Market mobile UX, seller public profiles, verified-buyer reviews, review reporting and Admin moderation.
- Required final source: the latest PR head SHA. Do not deploy an older Preview as if it represented the latest source.
- Production remains unchanged until an explicit release approval is recorded.

## Pre-release gates

- [ ] PR head is reviewed and all required GitHub checks pass on that exact SHA.
- [ ] A Vercel Preview is READY for that exact SHA.
- [ ] Buyer, seller and Admin flows pass on Preview at desktop and mobile widths.
- [ ] Production Supabase schema is reconciled against the migration prerequisites below; do not assume local migration history equals production.
- [ ] A current restorable database backup / recovery point is confirmed.
- [ ] The migration sequence is rehearsed against a production-shaped staging database.
- [ ] Rollback owner, monitoring window and release operator are identified.
- [ ] Explicit approval is obtained before merge, production migration, or production deployment.

## Supabase migration sequence

Apply only after schema reconciliation and staging rehearsal. Keep this order:

1. `20261205150000_public_plant_seller_profile.sql`
   - Adds the privacy-limited public seller verification boolean RPC.
   - Prerequisites: `public.gardener_profiles`, `public.plant_market_products`, and `public.is_admin()` / existing project authorization conventions as applicable.
2. `20261205160000_plant_market_verified_buyer_reviews.sql`
   - Adds verified-buyer review storage, public-column read grants, buyer submission RPC and reviewed-order-item lookup RPC.
   - Prerequisites: `public.plant_market_products`, `public.plant_market_order_items`, `public.plant_market_orders`, `auth.users`, `auth.uid()`, and `public.is_admin()`.
3. `20261205170000_plant_market_seller_public_profiles.sql`
   - Adds seller-controlled public display name and bio with owner-write and active-listing public-read policies.
   - Prerequisites: `auth.users`, `auth.uid()`, and `public.plant_market_products`.
4. `20261205180000_plant_market_review_moderation.sql`
   - Extends reviews with moderation metadata and adds private reports, append-only audit, buyer report RPC and Admin moderation/resolution RPCs.
   - Prerequisites: migration 1600 review table, `auth.users`, `auth.uid()`, and `public.is_admin()`.

The seller-profile migration version must remain unique. Do not reintroduce another migration with version `20261205170000`.

## Preview functional QA matrix

Use dedicated synthetic accounts and synthetic orders/reviews only. Do not use real buyer data.

### Buyer
- [ ] Product detail and published reviews load.
- [ ] Only a buyer with a delivered/completed purchase of that product can submit a review.
- [ ] A buyer cannot review another buyer's order item, review the same order item twice, or review their own seller account.
- [ ] A qualifying buyer can report another buyer's published review.
- [ ] Self-report, non-buyer report and duplicate report are rejected with safe messages.
- [ ] Buyer cannot read report rows or moderation audit data.

### Seller
- [ ] Public profile display name and bio save and render correctly.
- [ ] Public profile exposes no phone, email, address or verification evidence.
- [ ] Only active public products appear on the public seller profile.
- [ ] Seller cannot access Admin moderation routes or actions.

### Admin
- [ ] Admin-only moderation queue loads published, hidden and reported reviews.
- [ ] Admin can hide and restore a review with a reason.
- [ ] Admin can resolve and dismiss an open report.
- [ ] Audit history records actor, action, timestamp and reason.
- [ ] Non-admin cannot read reports/audit or invoke moderation RPCs.

### Commerce and responsive checks
- [ ] Marketplace and Plant Market remain separate in navigation, catalogue, cart and checkout.
- [ ] Cart quantity changes enforce available stock.
- [ ] Checkout, order history and order progress render correctly.
- [ ] Test common mobile viewport and desktop layout; check keyboard focus, labels and overflow.

## Coordinated production release sequence

1. Freeze the exact reviewed PR head SHA and confirm all gates above.
2. Confirm backup/recovery point and maintenance/monitoring owner.
3. Reconcile remote Supabase migration history and schema; stop if any version is already applied with different contents or any prerequisite is missing.
4. Rehearse the ordered migrations on staging using the production-shaped schema.
5. With explicit approval, apply the four migrations in order and verify each migration version and critical grants/RLS/RPC behavior.
6. With explicit approval, merge the PR and deploy the same reviewed application commit to Production.
7. Run production smoke checks with synthetic/test accounts only; do not create fake real orders or reviews.
8. Monitor application errors, auth failures, checkout outcomes, database errors and moderation RPC failures during the agreed observation window.

## Rollback and recovery

- Application rollback: redeploy/promote the last known-good Production deployment using the Vercel deployment history. Confirm the target deployment and project before acting.
- Database recovery: these migrations are additive and include data-bearing tables. Do **not** automatically drop tables, functions, policies or review data as a rollback.
- If a migration fails, stop the release, preserve logs, inspect the exact failing statement and use a forward corrective migration after review.
- If application rollback is needed after successful migrations, prefer rolling back application code while retaining backward-compatible additive schema. Verify the previous application version tolerates the added tables, columns and grants.
- Restore a database backup only under an explicitly approved incident-recovery decision because restoring can discard writes made after the recovery point.
- Record incident time, deployment SHA, migration versions, operator, symptoms and recovery actions.

## Current blockers (last checked)

- Latest-source Vercel Preview creation was rate-limited by Vercel's daily deployment API quota; an older Preview is not an acceptable substitute for latest-source QA.
- Browser Use functional QA is blocked by insufficient Browser Use project credits.
- AGRIVA CI and isolated PostgreSQL moderation integration passed on the previously checked source SHA; rerun checks after any source change.
- No production migration, production deployment or merge has been performed.
