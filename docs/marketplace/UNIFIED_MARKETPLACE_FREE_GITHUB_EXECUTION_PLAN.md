# AGRIVA Unified Marketplace — Free GitHub Execution Plan

**Decision:** Continue implementation using GitHub Free repository features and GitHub Actions CI. Do not provision paid Supabase branches/projects or consume paid Vercel deployment quota.

## What can proceed at no additional hosted-infrastructure cost

1. Source-code and SQL migration review on feature branches.
2. Unit, static contract, lint, TypeScript and production-build checks in GitHub Actions.
3. Disposable Supabase CLI/Docker stacks inside GitHub Actions runners for migration, RLS, grants, SECURITY DEFINER and synthetic Auth/PostgREST integration tests.
4. Synthetic-only browser E2E against the ephemeral local stack in CI.
5. Documentation, architecture decisions, implementation backlog, test fixtures and rollback plans.
6. PR-based review and merge only after required human approval and passing checks.

## Existing CI evidence

The repository CI already has:
- A Quality job that runs lint, TypeScript, production build and a broad suite of regression checks.
- An isolated Supabase integration job for Auth/PostgREST and security migration validation.
- An authenticated Plant Market seller verification E2E job using synthetic users and a local Supabase stack.

These local CI databases are disposable test environments. They are not a hosted Preview backend and do not establish that Vercel Preview is isolated from Production.

## Work that remains blocked without isolated hosted staging

- Write-capable Vercel Preview tests that submit seller applications, upload identity evidence, create products/orders, moderate records or exercise payments.
- Applying/reconciling migrations against any hosted Supabase project whose environment identity is not confirmed.
- End-to-end validation of hosted Storage, Auth email settings, production-like secrets, payment webhooks or deployment environment mapping.

Do not point Preview to Production as a substitute. Do not use real customer data or identity documents in CI.

## Free execution sequence

### F0 — Source and migration hardening
- Review all release-scope migrations for least-privilege grants, RLS boundaries, SECURITY DEFINER search_path, idempotency and rollback behavior.
- Add catalog-level positive and negative SQL assertions.
- Add static smoke tests for route-to-RPC authorization and cross-market boundaries.

### F1 — CI-only integration
- Run migrations against disposable local Supabase in GitHub Actions.
- Seed synthetic buyer, seller, reviewer and admin identities.
- Test allowed and denied access across users, organizations and Marketplace/Plant Market.
- Run authenticated browser E2E against the local CI stack.
- Preserve logs/screenshots as short-retention CI artifacts, with secrets and PII excluded.

### F2 — PR review and integration
- Keep each feature isolated in a GitHub branch and PR.
- Require successful checks and independent human review for security-sensitive changes.
- Rebase/reconcile legacy Marketplace and Plant Market PRs before considering merges.
- Do not merge or deploy Production without explicit user approval.

### F3 — Hosted release gate (deferred)
When an approved isolated hosted staging environment becomes available, repeat exact-commit Preview QA, verify every Supabase connection target without revealing secrets, and complete independent accessibility/security review. If no hosted staging is funded, keep hosted write QA and Production release blocked rather than weakening isolation.

## Acceptance criteria for the free-work phase

- All source and migration changes are committed to feature branches, never directly to Production.
- GitHub Actions verifies migration behavior on disposable local Supabase.
- Positive and negative authorization tests pass for synthetic roles.
- CI status is recorded against the exact PR head SHA.
- No paid Supabase/Vercel resources are provisioned and no Production state is changed.
- Remaining hosted-environment limitations are explicit in the PR and release checklist.
