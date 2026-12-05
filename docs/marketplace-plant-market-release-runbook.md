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
- [x] The four-migration sequence has been applied and schema/RPC/RLS presence verified on staging project `supabase-coral-clock` (`dhqaepsbuwhbynagfxpf`).
- [ ] Application-level buyer, seller and Admin functional rehearsal completes against the latest-source Preview.
- [ ] Rollback owner, monitoring window and release operator are identified.
- [ ] Explicit approval is obtained before merge, production migration, or production deployment.

## Supabase migration sequence

Apply only after schema reconciliation and staging rehearsal. Keep this order:

1. `20261205145003_public_plant_seller_profile.sql`
   - Adds the privacy-limited public seller verification boolean RPC.
   - Prerequisites: `public.gardener_profiles` and `public.plant_market_products`.
2. `20261205145008_plant_market_verified_buyer_reviews.sql`
   - Adds verified-buyer review storage, public-column read grants, buyer submission RPC and reviewed-order-item lookup RPC.
   - Prerequisites: `public.plant_market_products`, `public.plant_market_order_items`, `public.plant_market_orders`, `auth.users`, `auth.uid()`, and `public.is_admin()`.
3. `20261205145013_plant_market_seller_public_profiles.sql`
   - Adds seller-controlled public display name and bio with owner-write and active-listing public-read policies.
   - Prerequisites: `auth.users`, `auth.uid()`, and `public.plant_market_products`.
4. `20261205145017_plant_market_review_moderation.sql`
   - Extends reviews with moderation metadata and adds private reports, append-only audit, buyer report RPC and Admin moderation/resolution RPCs.
   - Prerequisites: migration 1600 review table, `auth.users`, `auth.uid()`, and `public.is_admin()`.

These four migration versions are aligned with the versions recorded by the staging Supabase project. Keep each version unique and do not restore the superseded `20261205150000`, `20261205160000`, `20261205170000`, or `20261205180000` filenames.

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
4. Staging migration rehearsal completed on `supabase-coral-clock`; before release, complete application-level buyer, seller and Admin rehearsal against the latest-source Preview.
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

## Current validation status (last checked)

- Latest dependency-remediation commit: `d824854134dee3751f54f064fa884905ca5fa012`.
- The previous commit `99ec671317d02f856e74c9127d2b8005fe430783` passed AGRIVA CI, the isolated PostgreSQL moderation integration and the Plant Market Release Gate. Its Vercel Preview reached READY and completed a successful Next.js production build; it is not the latest source after the dependency remediation.
- The Vercel Preview build reported one critical and one high development-tooling advisory: `cross-spawn@7.0.6` and `minimatch@11.0.1`. Production dependency audit reported zero vulnerabilities. The branch now overrides these to patched `cross-spawn@7.1.2` and `minimatch@11.0.10`; verify with a fresh full dependency audit and CI before release.
- Browser Use public-web QA could not start because the Browser Use project has insufficient credits. The repository CI's isolated Supabase Auth/PostgREST desktop/mobile browser QA and authenticated Plant Market seller verification E2E passed on the previous commit; rerun on the dependency-remediation head.
- A Preview must be READY for the exact latest commit before marking the Preview gate complete.
- Staging only: all four migrations applied successfully; four tables have RLS enabled and all six expected RPCs exist. No production migration, production deployment or merge has been performed.
