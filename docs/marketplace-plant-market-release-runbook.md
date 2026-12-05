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

## ESLint maintenance decision

- Current baseline: `eslint@9.39.5`, `eslint-config-next@16.4.5`, with Next's resolved React, JSX accessibility and import plugins.
- ESLint 9 reached upstream End of Life on 2026-08-06; ESLint 10 is the current supported major.
- The installed `eslint-config-next@16.4.5` declares ESLint `>=9.0.0`, and `typescript-eslint@8.72.1` declares ESLint 10 compatibility. However, the resolved `eslint-plugin-react@7.37.5`, `eslint-plugin-jsx-a11y@6.10.2` and `eslint-plugin-import@2.32.0` peer ranges stop at ESLint 9.
- Decision: do not force ESLint 10 or bypass peer dependency validation in this release branch. Keep the known-working ESLint 9 configuration temporarily, record the EOL as a maintenance risk, and schedule a separate compatibility upgrade when the Next.js plugin stack officially declares ESLint 10 support (or after a reviewed replacement stack is tested).
- Upgrade acceptance criteria: clean lockfile install without peer overrides, zero lint warnings/errors, full TypeScript and production build, regression suite, and CI on the upgrade branch.

## Database review notes (staging only)

- The four Plant Market review/profile tables exist on staging with RLS enabled. Column-level grants were checked: public review reads exclude buyer/order identifiers and moderation metadata; report and moderation-audit columns are not readable by `anon`.
- Anonymous review submission and moderation are denied by function grants. Admin moderation/report-resolution RPCs are SECURITY DEFINER and callable by authenticated users, so their internal admin authorization checks remain a release-critical verification point.
- Supabase security advisor flags expected SECURITY DEFINER RPC exposure for the public seller-verification, buyer report/submission and admin moderation functions. These warnings are not automatically vulnerabilities; verify each function's authorization and fixed search path before production.
- Performance advisor reports missing indexes for six foreign keys across the review/report/audit tables. Treat as a performance follow-up and review query patterns before adding indexes. Four new indexes are currently reported unused on staging; do not remove them based on low-volume staging statistics alone.
- No production schema, grants, data or deployment was changed during this review.

## Current validation status (last checked: 2026-12-05)

- Current PR head: `59b79e50b85ca76f953dc23ec40bbff96633f2bf`. This head includes the documentation-only authorization recheck; it is the source of truth for release gates.
- All three GitHub Actions workflows pass on this exact head: AGRIVA CI (run 5651), Plant Market Release Gate (run 656), and Plant Market review moderation PostgreSQL integration (run 22).
- AGRIVA CI includes dependency guard, lint, TypeScript, regression suite, production build, authenticated Plant Market seller verification E2E, isolated Supabase Auth/PostgREST integration, and desktop/mobile browser QA.
- The isolated moderation integration test passes synthetic non-admin denial, admin hide/restore/report-resolution success, and report/audit privacy checks. It is not a substitute for runtime authorization tests using separate real staging Supabase JWTs.
- Full dependency audit, including development tooling, reported zero critical/high/moderate/low advisories; production dependency audit reported zero vulnerabilities. Four previous ESLint warnings were removed.
- Staging project `supabase-coral-clock` (`dhqaepsbuwhbynagfxpf`, us-east-1) is ACTIVE_HEALTHY. All four PR migrations are applied; the four related tables have RLS enabled and all six expected RPCs exist.
- Static admin authorization review is positive: both admin moderation RPCs require a non-null `auth.uid()` and `public.is_admin() = true`, use fixed search paths, and have no PUBLIC/anon EXECUTE grant. Actual staging non-admin-denial and admin-success JWT rehearsal remains outstanding.
- ESLint 10 remains intentionally deferred because the currently resolved React, JSX accessibility and import plugins do not declare ESLint 10 peer compatibility. Do not force-install or override peers for this release.
- No Vercel Preview deployment exists for the exact current head. Vercel returned the free daily deployment API limit (`api-deployments-free-per-day`, more than 100 deployments). The READY Preview at `https://agriva-p8g6-git-feat-marketplace-plant-market-mobile-ux-agriva1.vercel.app` is associated with older commit `882ca45bd95d43e9f2dca69ea7bab21360f7acaa`; it must not be represented as current-head validation.
- Public Preview browser smoke QA remains outstanding. Browser Use could not start because the project has insufficient credits, and direct Preview retrieval was unavailable in the current environment. CI desktop/mobile browser QA is green but does not replace public Preview smoke testing.
- Final readiness remains blocked on (1) READY Preview for the exact current head and public buyer/seller/Admin smoke QA, and (2) staging runtime authorization rehearsal using non-admin and admin JWTs.
- PR #564 remains Draft, open and unmerged. No production migration, production deployment or merge has been performed. Explicit approval is required before any production release action.

## Readiness recheck addendum (2026-12-05)

- Rechecked staging admin authorization functions directly. Both `admin_moderate_plant_market_product_review` and `admin_resolve_plant_market_product_review_report` are owned by `postgres`, use SECURITY DEFINER with fixed `search_path = pg_catalog, public, auth, pg_temp`, and explicitly reject a null `auth.uid()` or callers for whom `public.is_admin()` is not true. Their EXECUTE ACL grants authenticated and service_role; no PUBLIC/anon EXECUTE grant is present.
- Traced `public.is_admin()` to `private.is_admin()`. The private helper is SECURITY DEFINER with fixed `search_path = pg_catalog, public, pg_temp` and checks `public.profiles.id = auth.uid()` plus `profiles.role = 'admin'`. The authenticated role has no EXECUTE grant on the private helper; the public wrapper is the callable entry point.
- Verified authenticated and anon roles do not have UPDATE privilege on either `profiles.id` or `profiles.role`. The profile self-update RLS policy is constrained to the caller's own id. This supports the intended role-based admin gate and blocks direct role self-promotion through the checked column grants/policy.
- This is a positive static authorization review, not a full runtime negative/positive test with separate non-admin and admin JWTs. Retain a staging authenticated non-admin denial test and a legitimate admin success test in the final release rehearsal.
- Latest Supabase security advisor still reports broad project-level SECURITY DEFINER exposure and other unrelated lints. The two reviewed moderation RPCs are not executable by anon and contain explicit admin checks; do not mass-change unrelated functions as part of this release. Review the full advisor findings separately.
- Public Preview browser QA was retried and remains blocked: Browser Use returned `insufficient_credits`. No page-level smoke result is claimed. CI desktop/mobile browser QA remains green on the previously verified exact SHA, but does not replace public Preview QA.
- No database writes, DDL, grants, production changes, merge or deployment were performed during this recheck.
- Because this addendum changes the PR head, re-run required CI and obtain a READY Preview for the new exact head before considering the readiness gates complete.


## Final readiness recheck (2026-12-06)

This section supersedes the older "Current validation status" and "Readiness recheck addendum" snapshots above for the exact source SHA recorded below. Earlier entries are retained as historical evidence.

### Exact source and Preview

- PR #564 remains **Draft, open, and unmerged**.
- Branch: `feat/marketplace-plant-market-mobile-ux`.
- Rechecked source SHA: `5b6831bab5da0c1c163f7317b7466f9d70a6f117` (`ui: improve Plant Market hero text width and spacing`).
- Vercel Preview deployment `dpl_2TLmQEZEkAzW3aA3ifvpvNNDuC8T` is **READY** for that exact SHA. Preview URL: https://agriva-p8g6-git-feat-marketplace-plant-market-mobile-ux-agriva1.vercel.app
- Plant Market Home: https://agriva-p8g6-git-feat-marketplace-plant-market-mobile-ux-agriva1.vercel.app/plant-market

### Exact-head automated validation

All of the following pull-request workflow runs for the source SHA above completed successfully:

- AGRIVA CI: run 47568981705 — PASS. Its quality, isolated local Supabase Auth/PostgREST integration, and authenticated Plant Market seller verification E2E jobs all completed successfully.
- Plant Market Release Gate: run 47568981702 — PASS.
- Plant Market review moderation PostgreSQL integration: run 47568981619 — PASS.
- Plant Market Preview Browser Smoke: run 47568981770 — PASS. The workflow checks `/marketplace` and `/plant-market` at mobile 390x844 and desktop 1440x1000, including HTTP status, title/body visibility, horizontal overflow and browser page errors; it captures screenshots.
- Push-triggered Plant Market Preview Browser Smoke: run 47568978256 — PASS.

### Staging authorization evidence and limitation

- The user ran `npm.cmd run test:plant-market-staging-jwt` locally against the staging project. Final output reported `status: passed`, non-admin moderation denied, non-admin report resolution denied, admin hide/restore allowed, admin report resolution allowed, and cleanup of two temporary auth users plus eight temporary database rows.
- GitHub Staging JWT workflow run 47568978263 is marked successful as a workflow, but its actual JWT rehearsal step was **skipped** because the three `STAGING_SUPABASE_*` Actions secrets were not configured. Do not describe that workflow as an executed JWT test. The successful local rehearsal is the runtime JWT evidence.
- No staging secrets were added to GitHub Actions.

### ESLint maintenance

- ESLint 10 remains intentionally deferred. The installed plugin stack's declared peer ranges do not consistently include ESLint 10. Do not force-install ESLint 10 or bypass peer checks in this release.
- Keep the current working ESLint 9 setup for this PR. Track a separate reviewed ESLint 10/plugin-stack compatibility upgrade with clean lockfile install, lint, TypeScript, regression, production build and CI acceptance criteria.

### Final release-readiness checklist

Engineering validation for the exact PR head is green, but this does **not** authorize or complete a Production release.

- [x] Exact-head Vercel Preview is READY.
- [x] Exact-head desktop/mobile Preview Browser Smoke workflow passed.
- [x] Exact-head AGRIVA CI passed, including production build, local Supabase integration and seller verification E2E.
- [x] Exact-head Plant Market Release Gate passed.
- [x] Exact-head review moderation PostgreSQL integration passed.
- [x] Staging schema/migration/RLS/RPC review completed; four PR migrations are applied to staging.
- [x] Runtime staging JWT authorization rehearsal passed locally with separate non-admin and admin identities.
- [x] ESLint 10 compatibility decision documented; upgrade deferred rather than forced.
- [ ] Human product-owner review of the final Preview and approval of the release scope.
- [ ] Production Supabase schema/migration-history reconciliation and verification of a current restorable backup/recovery point.
- [ ] Identify release operator, rollback owner and monitoring/observation window.
- [ ] Obtain explicit approval before any merge, Production migration or Production deployment.

### Release decision

**Status: engineering pre-release checks passed; Production release remains NOT AUTHORIZED / NOT EXECUTED.** The remaining unchecked items are production-specific or require product-owner approval. Do not merge PR #564, apply migrations to Production, change Production data/configuration, or deploy Production without the user's explicit approval. If any documentation-only commit is added after this snapshot, rerun the required exact-head CI and Preview gates before treating the new head as release-validated.



### 2026-12-06 follow-up: exact-head CI and Preview access

- Exact PR head `1761722d29f6898a99234bd808c0cfb7aced170c` passed AGRIVA CI (run 47580063420), Plant Market Release Gate (run 47580063405), review moderation PostgreSQL integration (run 47580063456), and the push-triggered browser smoke job (run 47580057402).
- Inspection of the browser-smoke job logs showed the tested Vercel alias returned a page titled `Login – Vercel` on both mobile and desktop. The existing smoke assertions accepted any non-empty page with enough text, so that run is not valid evidence that the application UI was tested.
- Hardened `scripts/preview-browser-smoke.mjs` to fail when Vercel authentication/protection content is returned or when the page has no heading. This follow-up is committed separately; all exact-head checks must rerun on the new head.
- Vercel deployment creation for the current PR head was retried and returned HTTP 402 `api-deployments-free-per-day`, with a 24-hour retry window. The only READY Preview still points to older commit `f3065c9e14368b9200f5bda9be3945774730d728`; it is not current-head validation.
- Supabase production account access is not connected in this session, so production schema/migration reconciliation and backup confirmation cannot be performed here. No production database or deployment changes were made.
- Production readiness remains blocked on an accessible READY Preview for the latest exact head, genuine Buyer/Seller/Admin UI rehearsal, production schema and backup checks, release/rollback/monitoring ownership, and explicit release authorization.


### 2026-12-06 follow-up: protected Preview smoke remediation

- Latest checked source before this follow-up was `9cb560d495e78394f967b3f4ef8df4842b6062a6`. On that head, Plant Market Release Gate and review moderation PostgreSQL integration passed; AGRIVA CI was still running when inspected. Preview Browser Smoke failed because the branch alias served Vercel SSO content, not the application.
- Confirmed Vercel project SSO protection is enabled for `all_except_custom_domains`. Kept project-wide protection enabled; no weakening of deployment security was made.
- Created a Vercel automation-bypass secret scoped for GitHub Actions Plant Market Preview browser smoke. The value is intentionally not stored in the repository or this runbook. Add it as the GitHub repository Actions secret named `VERCEL_AUTOMATION_BYPASS_SECRET` before rerunning the smoke workflow.
- Updated `.github/workflows/plant-market-preview-browser-smoke.yml` to send the bypass header for the readiness request, use an optional `PLANT_MARKET_PREVIEW_URL` repository variable, and fail with a clear setup message when the secret is missing.
- Updated `scripts/preview-browser-smoke.mjs` to pass the same bypass header to Chromium for both mobile and desktop requests.
- Vercel Preview creation was retried against exact source `9cb560d495e78394f967b3f4ef8df4842b6062a6`; Vercel again returned HTTP 402 `api-deployments-free-per-day` with `retryAfter=86400`. The existing READY deployment is stale (commit `f3065c9e14368b9200f5bda9be3945774730d728`) and cannot validate this branch head.
- Staging Supabase project `dhqaepsbuwhbynagfxpf` is ACTIVE_HEALTHY. The staging JWT GitHub workflow completed, but the actual JWT rehearsal step was skipped because repository Actions staging credentials are not configured. Production Supabase project access remains unavailable through the connected accounts; no Production schema, migration, backup or restore-point claim is made.
- CI and Preview checks must rerun on the resulting documentation/workflow/script head after the repository secret is added and Vercel quota permits a fresh Preview.
- Remaining release gates: fresh exact-head Preview deployment; genuine Buyer/Seller/Admin UI rehearsal; staging JWT rehearsal through configured credentials or a documented local run; Production schema/migration-history and restorable-backup verification; named release operator/rollback owner/monitoring window; product-owner approval.
- No merge, Production deployment, Production migration, Production data/configuration change, or production security-setting change was performed.
