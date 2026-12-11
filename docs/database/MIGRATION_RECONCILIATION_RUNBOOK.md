# Supabase migration reconciliation runbook

## Status

**Audit only — not an authorization to apply migrations.** This document records the current reconciliation evidence and defines the safe next procedure. Do not run this procedure against Production or the existing Staging project.

## Observed baseline (2026-12-11)

| Evidence | Production | Existing staging |
|---|---:|---:|
| Recorded migration entries | 176 | 119 |
| Public tables | 100 | 70 |
| Public tables with RLS enabled | — | 70 |
| Table rows in staging | — | 0 |

The repository `main` branch contains 174 SQL files under `supabase/migrations/`: 27 legacy numbered files (`001`–`027`) and 147 timestamped files.

Production's first 27 history names correspond to the legacy files, but their database versions are assigned timestamps. Production also records `028_admin_bootstrap_product_creation`, which is not present as a migration file in the inspected `main` tree. The current `supabase/README.md` still describes a numeric `001`–`020` path and is stale.

Exact stored-name overlap between the two live histories is 35 entries. Production has 141 names not present in staging; staging has 83 names not present in Production. These are **history identity differences**, not counts of missing or unapplied SQL files. Staging contains split/renamed migrations and many PR199/test/replay entries. Production itself has duplicate stored migration names. Do not use raw counts or name-set differences as a replay plan.

The existing CI local Supabase job is fixture-driven: it starts a local stack with the repository migration directory temporarily moved aside, then applies selected migrations against synthetic fixtures. It does not prove that all repository migrations replay from an empty database.

## Confirmed staging table gap

The current staging project lacks these 30 public tables present in Production:

- `admin_feature_permission_grants`
- `admin_seller_access_controls`
- `bulk_invitations`
- `bulk_item_awards`
- `bulk_item_offers`
- `bulk_public_listings`
- `bulk_quotes`
- `bulk_request_items`
- `bulk_requests`
- `bulk_selections`
- `bulk_wholesalers`
- `buyer_demand_rfq_conversions`
- `crop_health_feed`
- `crop_health_feed_slug_registry`
- `marketplace_order_idempotency`
- `order_sms_outbox`
- `plant_market_product_review_moderation_audit`
- `plant_market_product_review_reports`
- `plant_market_product_reviews`
- `plant_market_seller_public_profiles`
- `product_form_feature_audit`
- `product_form_feature_settings`
- `product_rank_daily_metrics`
- `product_rank_events`
- `product_seed_details`
- `seed_category_content_sections`
- `seed_crop_guides`
- `seo_landing_pages`
- `site_integration_audit`
- `site_integrations`

A table-name match in SQL source is only a lead. It does not establish that the complete dependency chain, policies, indexes, triggers, grants, functions, storage objects, or required data has been reconstructed.

## Read-only provenance evidence added (2026-12-11)

### High-confidence candidate, awaiting independent review

- Repository source: `supabase/migrations/20261130072030_admin_seller_lifecycle_controls.sql`, pinned in the manifest to the inspected `main` commit.
- Production history: version `20261130072030`, stored name `admin_seller_lifecycle_controls`.
- Source content explicitly creates `public.admin_seller_access_controls`, enables RLS, installs an admin-read policy, and revokes client write privileges.
- Production contains `public.admin_seller_access_controls`; the existing Staging project lacks that table and has no corresponding history entry.
- This is a strong source/history correspondence based on version, stored name, and DDL object evidence. Keep the CSV mapping fields **unreviewed** until an independent reviewer verifies the complete file, dependencies, policies, grants, and related function definitions. This is not an instruction to replay the migration.

### Still unresolved — do not infer a source mapping

- Production history `20261120090537 / marketplace_order_integrity_idempotency` has no clearly matching current source filename in the inspected migration tree. The current cart checkout migration contains a different idempotency design/table (`marketplace_checkouts`); do not conflate it with Production's `marketplace_order_idempotency`.
- Production history `20261129202537 / order_sms_outbox` has no matching current source migration file identified. `20261129170000_order_confirmation_sms_template.sql` edits the SMS template setting and does not create the outbox table; it is not a substitute.
- Product-form feature history entries (`product_form_feature_controls`, related policy/index/JWT fixes) have no corresponding current migration source paths identified.
- `admin_feature_permission_grants` and `site_integrations` / `site_integration_audit` remain unresolved at source/version level.

These gaps require trusted historical Git refs or a documented database change record. Do not recreate SQL from live table shape and do not write fabricated migration-history entries.

## Production schema fingerprints captured (metadata only)

A read-only catalog query compared seven of the Production-only tables against the existing Staging project. No table rows or `site_integrations.config` values were read.

| Production table | Schema evidence observed | Staging |
|---|---|---|
| `admin_seller_access_controls` | 9 columns; user/module/scope constraints; RLS enabled; admin-read policy | Absent |
| `admin_feature_permission_grants` | 9 columns; permission-key and self-grant constraints; RLS enabled; authenticated read-own-active / Super Admin write policies | Absent |
| `marketplace_order_idempotency` | buyer + idempotency-key unique constraint; unique order link; product/buyer/order FKs; quantity 1–100; RLS enabled, no policies observed | Absent |
| `order_sms_outbox` | unique event key; buyer/seller event types; pending/processing/sent/dead states; bounded order-id array; RLS enabled, no policies observed | Absent |
| `product_form_feature_settings` | feature-key allowlist; RLS enabled; authenticated read and delegated-admin/Super Admin write policy referencing `admin_feature_permission_grants` | Absent |
| `site_integrations` | provider key, category, JSONB config, enabled flag; RLS enabled; admin write/read plus narrowly enabled public-read policies for verification and Facebook JS SDK | Absent |
| `site_integration_audit` | provider/action/actor/details audit columns; RLS enabled; admin read/insert policies | Absent |

The `admin_feature_permission_grants` → `product_form_feature_settings` policy dependency is now visible in the live catalog and must be represented in any future dependency graph. The two outbox/idempotency tables having RLS enabled but no policies is not by itself proof of a vulnerability; effective table grants and the intended service-role-only access still need verification.

The same catalog review found the following dependent functions and execute boundaries:
- `finalize_marketplace_cod_order_idempotent(...)`: SECURITY DEFINER, fixed `pg_catalog, public, pg_temp` search path; executable by `authenticated` and `service_role`, not `anon`.
- `claim_order_sms_outbox(integer)`: SECURITY DEFINER, fixed `pg_catalog, public, pg_temp` search path; executable by `service_role` only.
- `admin_manage_seller_access(...)`: SECURITY DEFINER, fixed `pg_catalog, public, auth, pg_temp` search path; executable by `authenticated` and `service_role`, not `anon`.
- `private.has_module_access(...)`: SECURITY DEFINER, fixed search path; authenticated/service-role execute, anon denied. A separate public invoker wrapper also exists.
- `audit_product_form_feature_changes()`: SECURITY DEFINER trigger function; service-role execute only; used by the grant and feature-settings audit triggers.

Indexes observed include the buyer/idempotency-key and order uniqueness indexes, pending SMS outbox partial index, seller access scope unique index, and product-feature grant/audit lookup indexes. These are dependencies to fingerprint in a complete replay comparison; this list is not a substitute for the full catalog export.

This catalog comparison is structural evidence only. It does not identify the historical SQL that created the unresolved objects, does not compare every index/trigger/function/grant, and does not authorize rebuilding or replaying them. Never copy configuration values, production data, or secrets into Staging.

## Evidence-backed source candidates from historical PRs and main

A separate `migration-source-candidate-crosswalk.csv` records eight Production-history/source candidates. Important distinctions:

- Four Product Form feature-control migrations (versions `20261023142603`, `20261023142950`, `20261023143034`, `20261023143117`) have exact version/name matches in Production history and matching feature-settings, permission-grant, audit-trigger, index, and final RLS policy evidence. Their SQL source is currently found in PR #21, which is still Draft/Open and unmerged. Treat the PR branch as a candidate historical source, not as the approved canonical migration directory.
- `growth_tracking_center`: Production history `20261107062527`; source `20261107122000_growth_tracking_center.sql` is present on current main and came through merged PR #241. The site-integration tables, baseline RLS policies and indexes match. The filename timestamp and recorded DB version differ, so this is a version-alias candidate pending provenance review.
- `marketplace_order_integrity_idempotency`: Production history `20261120090537`; source `20261120140000_marketplace_order_integrity_idempotency.sql` is in open, unmerged, non-mergeable PR #361. The live `finalize_marketplace_cod_order_idempotent` function definition matches the candidate source body; the idempotency table structure, unique constraints and service-only ACL also align. DB version and source filename timestamp differ.
- `order_sms_outbox`: Production history `20261129202537`; source `20261130100000_order_sms_outbox.sql` is in open, unmerged, non-mergeable PR #435. The live `claim_order_sms_outbox` function definition, table structure/index and service-only ACL align. DB version and source filename timestamp differ.
- `admin_seller_lifecycle_controls`: exact current-main filename/version/name candidate; the table, RLS and admin-read policy exist in Production. Full function-body and dependency review is still required.

These candidates substantially narrow the provenance gaps, but none is silently promoted to a verified source mapping. The crosswalk records the source ref, commit/blob evidence, PR merge state and explicit review disposition. In particular, an open PR's migration file may explain a Production object but is not evidence that the same source commit was historically applied. Resolve that using deployment/audit records or trusted historical commit evidence before changing the source manifest's mapping columns.

## Production-only table source map

Added `production-missing-table-source-map.csv` with one row for each of the 30 Production public tables absent from the existing Staging project. It identifies the candidate table-creation migration, pinned source ref/commit/blob, and relevant follow-up migration family.

Coverage includes:
- Bulk RFQ: initial request/wholesaler/invitation/quote/selection tables, public listings, multi-item offers/awards, and buyer-demand conversion ledger.
- Seed content: category sections, crop guides and product seed details, plus RLS/content/index follow-ups.
- Crop feed: feed and stable-slug registry, plus trigger/search-path follow-ups.
- Plant Market: verified buyer reviews, seller public profiles, review reports and moderation audit.
- SEO landing pages and editorial metadata; product ranking events and daily metrics.
- Product-form feature settings, permission grants and audit tables; site integration and audit tables; admin seller access controls.
- Marketplace order idempotency and order SMS outbox.

This is a **table-origin candidate map**, not a full migration-to-schema crosswalk. A table may be altered by later migrations, functions, triggers, policies, grants, cron, storage and other dependencies. Several source candidates are from open, unmerged PRs (#21, #361, #435); their contents are evidence leads only and must not be copied into main or replayed without historical source-of-record verification. The source map intentionally does not change the source-pinned manifest relationship fields, which remain unknown/unreviewed.

The table-source map is guarded by `validate:production-table-source-map` and five Node regression tests in CI. They enforce the exact 30-table inventory, unique table names, complete source ref/commit/blob fields, and candidate-only dispositions; they do not execute SQL or assert that any candidate was historically applied.

## Read-only dependency map for the 30 Production-only tables

Added `production-missing-table-dependency-map.csv`, built from Production foreign-key metadata, live trigger definitions, targeted routine definitions, migration SQL and a read-only check of the existing Staging project. It records FK/schema prerequisites, live functions/triggers, candidate migration families and current Staging blockers for each of the 30 tables. The companion validator and five Node regression tests require all 30 unique table rows, populated dependency evidence and an explicitly unverified disposition; CI runs both.

Notable dependencies confirmed:
- Bulk RFQ tables depend on one another in a defined order; buyer-demand conversion additionally depends on existing `buyer_demands`.
- Crop health feed depends on `crop_disease_detections`, `storage.objects`, two feed trigger functions and the `crop-health-feed` Storage bucket. That bucket is present in Production but absent in Staging.
- Product seed details depends on both `products` and `seed_crop_guides`; the latter is absent in Staging.
- Verified reviews depend on existing Plant Market order-item/product tables, while report/audit tables depend on the review family.
- Ranking daily metrics depend on ranking events; ranking routines also read marketplace order sources and require separate cron/extension review.
- Existing Staging has zero Auth users, so FK existence does not provide test identities or realistic role/ownership fixtures.

The dependency map is read-only evidence, not a replay script. It does not establish exact historical source provenance, prove all dynamic SQL dependencies, or certify the target Staging project as production-equivalent.

## Required provenance manifest

Before any remote migration, create a reviewed machine-readable manifest with one row per Production history entry and one row per repository migration file. Required fields:

- repository path and immutable Git blob SHA;
- repository commit SHA;
- SQL file checksum;
- Production history version and stored name, if any;
- Staging history version and stored name, if any;
- canonical migration identity;
- relationship: exact / renamed / split / merged / duplicate / DB-only / source-only / unknown;
- dependency identities and required extensions/roles;
- objects created or changed (tables, columns, constraints, indexes, policies, triggers, functions, grants, storage, cron);
- whether the SQL is safe to replay, and the evidence for that decision;
- reviewer and approval record.

Unknown provenance must remain **unknown**. Do not auto-map based only on similar names, timestamps, or table names. The source CSV is a source-pinned inventory of all 174 repository files. A companion point-in-time `migration-history-snapshot.csv` now records every exact Production history entry (176 rows) and Staging history entry (119 rows), with source relationships intentionally left unknown/unreviewed except the unresolved Production-only `028_admin_bootstrap_product_creation` row. The two files together are the starting inventory; they do not yet map every source file to its Production/Staging history identity. Resolve the Production-only `028_admin_bootstrap_product_creation` history entry from trusted Git history or a documented database change record; do not reconstruct or invent its SQL.

## History snapshot validation

The history snapshot validator checks exact row counts for the captured 2026-12-11 inventory, 14-digit versions, per-environment version uniqueness, stored names, and the one known unresolved Production-only entry. CI also runs regression tests for duplicate versions, missing history rows, malformed headers, and unsupported source mappings. This is a point-in-time snapshot: re-export and update it after any later remote migration; never use the fixed counts as a live database assertion.

## Safe disposable replay plan

1. Pin the exact source commit and export the complete migration directory with checksums.
2. Identify the supported bootstrap path, required Supabase extensions, roles, Auth schema assumptions, and storage/cron dependencies. The legacy `001`–`027` files are not assumed to be a fresh clean replay until proven.
3. Build a manifest in dependency order. Preserve original SQL; any compatibility adaptation must be isolated, reviewed, and traceable.
4. Start a brand-new disposable local Supabase/Postgres instance with no connection string or credentials for either remote project.
5. Apply the manifest from an empty database, stopping on the first error. Never skip or reorder a failing migration merely to make the run pass.
6. Repeat from a second empty instance to prove deterministic replay.
7. Compare expected schema fingerprints: tables/columns/types, constraints, indexes, RLS enabled state and policies, triggers, functions/signatures/definitions, grants, extensions, storage buckets, and scheduled jobs.
8. Run existing targeted regression suites plus negative authorization tests and application integration tests.
9. Produce a reviewed diff against Production's intended schema. Explain every difference; do not copy Production data.
10. Only after a separate approval, prepare a staging-only migration plan with backup/restore evidence and rollback/forward-fix strategy. Production migration and deployment require separate explicit approval.

## Hard safety rules

- Never run `supabase db reset`, `db push`, SQL Editor DDL, or migration-history edits against Production.
- Do not replay the full migration directory on the existing staging project.
- Do not insert fabricated rows into `supabase_migrations.schema_migrations` to make histories look aligned.
- Do not copy Production data, Auth users, secrets, or service-role keys into staging.
- Keep online payments disabled pending the separate SSLCommerz security and sandbox gate.
- No test orders, outbound SMS, paid tests, or customer-facing side effects without explicit approval.
- A passing disposable replay does not itself authorize a remote schema change.

## Exit criteria

This audit phase can move to an implementation-ready staging plan only when:
- every Production history entry and source migration has a provenance disposition;
- all 30 missing tables and their complete dependency/object sets are mapped;
- the DB-only `028` history entry is resolved;
- two clean disposable replays pass deterministically;
- schema/RLS/function/grant fingerprints and security negative tests pass;
- backup/restore and rollback/forward-fix plans are reviewed.

Until then, status remains **NO-GO for remote migrations**.


## Disposable full-chain replay workflow (added 2026-12-12)

A dedicated GitHub Actions workflow, `.github/workflows/migration-clean-replay.yml`, now exercises the repository migration chain against a fresh local Supabase stack. It is separate from the existing fixture-driven integration job.

Safety controls:
- Runs on a GitHub-hosted ephemeral runner; no Supabase project link is created and no remote credentials are injected.
- A preflight step fails closed if remote-capable variables (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_URL`, `DATABASE_URL`, `POSTGRES_URL`, or `POSTGRES_PRISMA_URL`) are present.
- Uses the explicit `supabase db reset --local --yes` target after starting the disposable local stack; Storage is included because migrations may reference `storage` objects/buckets.
- Always attempts to stop the local stack and uploads the local migration-history output as an artifact.

Compatibility handling:
- Supabase CLI expects timestamped migration filenames, while the source tree contains 27 legacy `001`–`027` files.
- The workflow creates a disposable copy and maps only those filenames to deterministic `20200101000001`–`20200101000027` versions, preserving numeric order and SQL bytes. The repository source files and provenance manifest are not renamed or modified.
- The 147 timestamped source migrations retain their original versions. The workflow verifies that exactly 174 staged SQL files exist and rejects unsupported names or duplicate staged versions before replay.
- This synthetic version mapping is only a local test harness convention. It does not assert or alter the historical Production migration versions.

The first workflow run is pending at the time of this edit. A green run will demonstrate that this pinned source tree replays on the selected disposable Supabase CLI/stack version; it will not establish Production/Staging history equivalence, historical provenance, schema parity, or permission to migrate either remote project. A failed run must be diagnosed at the first failing migration; do not skip or silently reorder it.


### First clean-replay blocker: legacy migration 013

The first full-chain attempt staged all 174 files successfully, started the disposable Supabase stack, then stopped at `013_inventory_commission_orders.sql` (temporary CLI version `20200101000013`). Its source contains `CREATE POLICY IF NOT EXISTS`, which PostgreSQL rejects with SQLSTATE 42601. The later `018_policy_syntax_repair.sql` does not repair this specific `commission_owner_read` statement.

Read-only catalog checks show that the `commission_owner_read` policy currently exists in both Production and existing Staging with the expected reseller/farmer/admin SELECT predicate. This proves the live schema contains the policy; it does **not** prove which exact historical SQL created it or how the recorded 013 migration was applied. The provenance mapping remains unknown/unreviewed.

For diagnostic continuation only, the replay workflow now applies a narrowly scoped **local-copy-only** compatibility overlay to the staged copy: it removes the unsupported `IF NOT EXISTS` clause from that one policy creation statement. The original repository file, source-pinned manifest, Production, and existing Staging are not changed. The workflow records this exception in an artifact. Any later green run must be described as a replay with this one documented overlay—not an exact byte-for-byte clean replay—and the original source defect remains open for historical provenance resolution.


### Second clean-replay blocker: legacy migration 020

After the first local-only syntax overlay, the disposable replay advanced through migration 019 and stopped in `020_farm_finance.sql`. The final `farm_sales_owner_delete` statement is written as `DROP POLICY IF EXISTS ... ON public.farm_sales FOR DELETE USING (...)`; `FOR DELETE USING` belongs to `CREATE POLICY`, not `DROP POLICY`, so PostgreSQL rejects the statement.

Read-only catalog evidence shows Production has a `farm_sales_owner_delete` DELETE policy with `auth.uid() = owner_id`, while existing Staging does not. This suggests a schema difference, but does not prove how the Production policy was created. The source/history mapping remains unreviewed.

The disposable replay overlay now makes a second narrowly scoped local-copy correction: it converts that malformed statement to the apparent intended `CREATE POLICY` statement. The original migration file and remote projects remain untouched. This is recorded alongside the 013 overlay. Subsequent replay results must continue to be labelled as a replay with documented local overlays, not an exact replay of the source tree.


### Third clean-replay blocker: missing historical product category compatibility migration

With the two local policy corrections applied, the disposable replay advanced to `20261024001000_stable_marketplace_taxonomy.sql` and failed because `public.products.category` did not exist in the fresh schema. The current base migration `001_agriva_core.sql` creates `products` without that column. The current 174-file source tree has no standalone migration corresponding to Production's recorded `product_seo_fields_compat` history entry.

Read-only catalog inspection confirms `products.category` exists in both Production and existing Staging. The Production migration history records `product_seo_fields_compat` before `stable_marketplace_taxonomy`; this recorded history name is not itself proof of the exact original SQL source. This is a source/provenance gap, not a reason to infer that the source migration is safe to reconstruct or replay remotely.

For diagnostic continuation only, the local replay overlay now adds `products.category text` to the disposable schema immediately before the taxonomy migration. It is explicitly labelled a bootstrap approximation, not a reconstructed migration. The original 174 source files and manifest remain unchanged. Any green run with these three overlays will be a compatibility-assisted replay and cannot establish exact source replay or remote schema parity.


### Replay harness correction: literal newline in local-only overlay

The next attempt reached the taxonomy migration but failed before SQL execution because the workflow's Python overlay wrote the two-character escape sequence `\\n` literally into the staged SQL file instead of inserting line breaks. This was a harness-escaping defect, not a database migration finding. The workflow script was corrected in commit `64c82a3` to emit actual newline characters. The source migration and all remote projects remain unchanged. The corrected workflow run has not yet been observed; do not treat this attempt as a replay result.


### Fourth clean-replay blocker: missing private.is_admin dependency and live-environment divergence

After the previous local-only overlays, the replay advanced through the migrations up to `20261030183610_green_exchange_reconcile.sql` and failed when its policy referenced `private.is_admin()`: the fresh replay database had no `private` schema at that point.

Read-only catalog inspection found the following live state:

- Production `private.is_admin()`: SECURITY DEFINER SQL function checking `profiles.id = auth.uid()` and `role = 'admin'`; search path is `pg_catalog, public, pg_temp`. Its ACL permits `authenticated` and `service_role`; `anon` is denied.
- Staging `private.is_admin()`: a different wrapper calling `public.is_admin()`; its ACL is owner-only, and `authenticated` lacks schema USAGE and function EXECUTE.
- Production `public.is_admin()` is itself a wrapper around `private.is_admin()`; Staging `public.is_admin()` contains the direct role-check implementation. Thus the two projects have materially different function layering and grants.

For diagnostic replay only, the workflow now creates `private.is_admin()` with the exact inspected Production function body and authenticated/service_role grants in the disposable local database immediately before the first policy dependency. This is a local bootstrap approximation, not a verified historical migration reconstruction. It deliberately does not alter either remote project or claim that Staging is equivalent to Production. The original migration sources remain unchanged.


### Fifth clean-replay blocker: missing legacy product image_url column

After the four documented local-only compatibility overlays, the disposable replay advanced to `20261105140000_marketplace_product_image_gallery.sql` and failed because `public.products.image_url` did not exist. The migration adds `image_urls` and backfills it from the pre-existing `image_url` column; however, the current base migration `001_agriva_core.sql` does not create `image_url`.

Read-only catalog inspection confirms Production currently has both `products.image_url text` and `products.image_urls text[]`, while the existing Staging project has neither. This confirms another Production/Staging/source-replay divergence, but does not identify the historical SQL or commit that introduced `image_url`.

For diagnostic continuation only, the disposable replay workflow adds `products.image_url text` to its local staged copy immediately before the gallery migration. This is a compatibility bootstrap, not a reconstructed historical migration and not evidence of a safe remote schema change. The source migration files and both remote projects remain unchanged. Any subsequent successful replay must be described as a compatibility-assisted replay with all documented overlays; it cannot establish exact source replay or Production schema parity.


### Sixth clean-replay blocker: duplicate source migration timestamp

The compatibility-assisted replay passed the previously documented SQL/schema gaps and then stopped while registering `20261105180000_prevent_resuming_sold_out_harvest.sql` and `20261105180000_split_plant_market_public_read_policy.sql`: both source files use the same 14-digit Supabase migration version, so the second insert into `supabase_migrations.schema_migrations` fails with a duplicate primary key.

This is a source filename/version collision, not a remote database failure. The replay workflow now stages timestamped migrations in deterministic chronological order and assigns a unique +1-second local-only version where needed; it emits `agriva-replay-version-map.csv` so every staged version is traceable to its unchanged source filename. Legacy 001-027 files retain their separate deterministic 2020 mappings. Original migration filenames and SQL bytes are not changed. A green run under this mapping would still be a compatibility-assisted diagnostic replay, not an exact production history reconstruction.


The first run of the duplicate-version remapper itself exposed a harness edge case: one timestamped source filename has an extended numeric prefix, so strict 14-digit parsing failed before staging completed. The mapper now normalizes the first 14 digits for its disposable CLI version and records the normalization in the version-map CSV. This was a replay-harness parsing failure, not a migration SQL or remote database failure; the updated workflow still requires a fresh successful CI/replay run before the remapper is considered validated.


A second remapper attempt reached the timestamp parser but a source prefix did not form a valid wall-clock hour after normalization. To avoid treating migration versions as real calendar timestamps, the disposable mapper now uses the normalized 14-digit numeric prefix as an ordered identifier and increments numerically to preserve deterministic order and uniqueness. The source filename and SQL remain unchanged; every remap is recorded. This remains a local-only harness mapping, not a change to canonical migration history.


### Seventh clean-replay blocker: missing pre-existing Marketplace SEO columns

The compatibility-assisted replay next reached `20261106120000_add_seller_product_seo_fields.sql` and failed because `public.products.seo_title` was absent. The migration's own comments explicitly say those Marketplace SEO columns are reused rather than created by this file.

Read-only `information_schema.columns` inspection confirms Production has `products.seo_title`, `seo_description`, `seo_keywords`, and `brand`; existing Staging has none of these columns. The current 174-file source replay also has no earlier migration creating them. Production and Staging both contain the corresponding later Plant Market SEO fields, but that does not identify the missing Marketplace migration's original source or version.

For diagnostic continuation only, the disposable workflow now adds these four columns to the staged copy immediately before the seller SEO comments. The array column uses the live Production shape (`text[] NOT NULL DEFAULT '{}'`). This is a compatibility bootstrap, not a reconstructed historical migration. No remote schema was changed, and the original source migration remains unchanged. Any successful replay remains compatibility-assisted and cannot establish exact source replay or Production/Staging parity.


### Eighth clean-replay blocker: missing products.deleted_at soft-delete column

The replay passed the seller SEO migration after the local-only SEO bootstrap, then failed in `20261113233000_product_behavior_rankings.sql`. Its public marketplace ranking function filters `p.deleted_at IS NULL`, but the fresh source replay did not create that column.

Read-only catalog inspection confirms Production has `public.products.deleted_at timestamptz`; the existing Staging project does not. This is another confirmed Production/Staging/source-replay schema difference. It does not establish which historical migration introduced the column.

For diagnostic continuation only, the disposable workflow adds `products.deleted_at timestamptz` immediately before the ranking migration. The original SQL file remains unchanged. This is not a reconstructed migration and is not permission to alter Staging or Production. Any successful run remains compatibility-assisted, not exact source replay or proof of schema parity.


### Ninth clean-replay blocker: missing public.rls_auto_enable() event-trigger function

The disposable replay advanced through 20261128160000_admin_p0_permission_hardening.sql and failed at its final statement, which revokes browser-role execution on public.rls_auto_enable(). The function is absent from the fresh replay database, so PostgreSQL cannot resolve the function signature.

Read-only catalog inspection found a material live-environment difference:

- Production has public.rls_auto_enable() and an enabled ensure_rls event trigger (ddl_command_end) bound to it.
- The existing Staging project has neither the function nor the event trigger (confirmed by schema-wide function and event-trigger existence checks).
- The inspected Production catalog therefore proves that this function is operationally bound to a DDL event trigger in Production; Staging is not equivalent. It does not identify the historical migration/source commit that created either object.

No local compatibility bootstrap has been added for this blocker. Reconstructing the function and trigger from live behavior without verified source provenance could silently change security behavior in the replay. The next step is to identify the authoritative creation source and compare the function body, trigger definition, ownership, and ACLs. Until then, clean replay remains blocked. No remote project was changed.


### Correction to ninth blocker: Staging does not contain the function

A second, schema-wide catalog query corrected the initial Staging interpretation. Production has `public.rls_auto_enable()` (zero arguments), owned by `postgres`, `SECURITY DEFINER`, with `search_path = pg_catalog`; it is bound to the enabled `ensure_rls` event trigger for `ddl_command_end`. Production ACL inspection shows `anon` and `authenticated` cannot execute it; `service_role` can. Its body enables RLS on newly created tables in `public` and logs exceptions.

The existing Staging project does **not** contain any function named `rls_auto_enable` in any schema, and has no `ensure_rls` event trigger. This supersedes the earlier preliminary note that Staging had the function but no trigger. The disposable replay failure is therefore consistent with a Production-only inherited database object omitted from the repository's current migration source set. GitHub code/commit search and spot checks of `001_agriva_core.sql`, `database/schema.sql`, and `supabase/README.md` found no authoritative creation source; this is not proof that no historical source ever existed.

The migration `20261128160000_admin_p0_permission_hardening.sql` only revokes API execution on the pre-existing function; it does not create the function or event trigger. No local bootstrap is added: reproducing a Production-only SECURITY DEFINER event-trigger function without its reviewed source would mask provenance drift and could alter RLS enforcement semantics. The source and trigger definition still need an authoritative migration or signed-off baseline restoration plan before replay can proceed.


#### Production event-trigger definition and security review note

Read-only `pg_get_functiondef` and `pg_event_trigger` inspection captured the live Production definition. `ensure_rls` is enabled (`evtenabled = O`, origin), fires on `ddl_command_end`, and is restricted by `evttags` to `CREATE TABLE`, `CREATE TABLE AS`, and `SELECT INTO`. Its owner is `postgres`. `public.rls_auto_enable()` is a zero-argument `RETURNS event_trigger`, `SECURITY DEFINER`, with `search_path = pg_catalog`. It scans `pg_event_trigger_ddl_commands()` and enables RLS on newly created table/partitioned-table objects only when `schema_name = 'public'`; it logs successes. Importantly, the per-table block catches `WHEN OTHERS` and only raises a log message, so an RLS-enable failure is swallowed rather than aborting the DDL transaction. That behavior deserves explicit security review before anyone restores or recreates the trigger. The function is not a substitute for table-specific RLS policies; enabling RLS without policies can deny access.

The Production ACL check remains: `anon` and `authenticated` lack EXECUTE; `service_role` has EXECUTE. The event-trigger owner is `postgres`. No event-trigger definition or function was copied into a remote database or into the replay overlay.


#### Historical repository cross-check: PR #410

The merged PR #410 changed-file inventory includes `20261128160000_admin_p0_permission_hardening.sql` and related tests, but no migration that creates `public.rls_auto_enable()` or `ensure_rls`. Its migration's only interaction with the event-trigger function is the final `REVOKE ALL` statement. The PR description itself explicitly says the revoke preserves an existing trigger binding. This is strong corroboration that the object was inherited from a pre-existing Production database baseline by 2026-11-29, rather than created by the current Admin P0 migration family. It still does not establish who/what originally created it or whether the original SQL exists in another repository, dashboard history, backup, or older deleted branch. Do not classify it as a proven migration or synthesize it from catalog output alone.


#### Supabase migration-history name scan

A read-only query of `supabase_migrations.schema_migrations` in both connected projects found no recorded migration name containing `rls_auto_enable` or `ensure_rls`. Production's RLS/security-related migration-name entries include search-path hardening, RLS init-plan optimization, security advisor hardening, seed RLS refinement, bulk RFQ security hardening, crop-health-feed RLS, and the later `harden_security_definer_api_grants`; none identifies creation of this event-trigger function. Staging's similarly named history also has no event-trigger creation entry. This is a migration-name scan, not proof that no SQL migration under an unrelated name or manual dashboard operation created it. Production has the object; Staging and fresh source replay do not. Historical PR #410 independently confirms the function was treated as pre-existing by 2026-11-29.


#### PR #410's explicit Production baseline statement

The merged PR #410 description is stronger than a generic historical reference: it records `rls_auto_enable()` among Production's anon-callable SECURITY DEFINER findings, identifies it as the event-trigger function, and explicitly says migration `20261128160000`'s EXECUTE revocation had **not** been applied to Production at the time of that audit. Combined with the live Production catalog showing the function and `ensure_rls` trigger, this establishes that the object existed in Production before that migration's rollout. The PR does not identify the creation migration or source, so the original provenance remains unresolved. Do not treat the PR's synthetic migration fixture as proof that the trigger is part of a clean source replay.


#### CI fixture is not the missing historical trigger migration

`scripts/test-admin-p0-migrations-fixture.sql` defines a minimal stub `public.rls_auto_enable()` (`RETURNS event_trigger`, body `BEGIN NULL; END;`) solely so the Admin P0 grant-revocation migration can be exercised in a synthetic fixture. The fixture does not recreate Production's `ensure_rls` event-trigger binding or its real body. It therefore explains why the targeted migration test can pass despite the clean replay failure, but it is not authoritative provenance and must not be promoted into a real database migration. The clean-replay blocker remains unresolved.


#### Replay #36 confirmation (2026-12-11)

The disposable replay triggered after the fixture clarification again reaches `20261128160000_admin_p0_permission_hardening.sql` and fails at statement 8 because `public.rls_auto_enable()` is absent (`SQLSTATE 42883`). This confirms the fixture clarification did not change the underlying replay outcome. Replay run `48855765521`; the uploaded diagnostic artifact contains the local migration history, local-only adaptations and version map. No remote credentials were used and no remote database was contacted. AGRIVA CI run `48855763736` and Preview Browser Smoke run `48855764187` were still running at the time this note was written; no green result is claimed for them.


#### Follow-up run status

The replay workflow triggered from the `10a7e4c` runbook update (`48855983266`) also completed with failure at the same `public.rls_auto_enable()` missing-function revoke; no later migration was reached. The prior AGRIVA CI run `48855763736` and Preview Browser Smoke run `48855764187` were cancelled after the subsequent PR update superseded their head. Fresh runs for commit `10a7e4c` are `AGRIVA CI 48855983242` and `Plant Market Preview Browser Smoke 48855983465`; both were still in progress at this check. Do not carry forward any pass claim from the cancelled runs.


#### Verified CI and replay outcome for commit `24d9478` (2026-12-11)

For PR head `24d9478c27933fec60a5b3e0eebecde8c4f16ae8`, AGRIVA CI run `48856355870` completed successfully: quality, Local Supabase Auth + PostgREST integration, and authenticated Plant Market seller verification E2E all passed. Preview Browser Smoke run `48856355827` also completed successfully, including the real-browser smoke job. Separately, disposable clean replay `48856355993` failed at the same missing `public.rls_auto_enable()` reference in `20261128160000_admin_p0_permission_hardening.sql`. These results are not contradictory: targeted integration/quality/browser checks passed, but a full clean replay of the migration set did not. The replay remains blocked pending authoritative provenance for the Production event-trigger function; no synthetic trigger/function was introduced. No remote database was modified.


#### Exact Production function definition captured (read-only, 2026-12-12)

A direct read-only `pg_get_functiondef` query on Production project `dhqaepsbuwhbynagfxpf` recovered the complete function definition. The catalog query also verified the owner, SECURITY DEFINER flag, function settings, and role EXECUTE privileges.

```sql
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;
```

Production catalog facts:
- Function owner: `postgres`; `prosecdef = true`; `proconfig = {search_path=pg_catalog}`.
- EXECUTE: `anon=false`, `authenticated=false`, `service_role=true`.
- Event trigger `ensure_rls`: enabled (`evtenabled=O`), event `ddl_command_end`, tags `CREATE TABLE`, `CREATE TABLE AS`, `SELECT INTO`, owner `postgres`, bound function `public.rls_auto_enable()`.
- Staging existence check: `has_function=false`, `has_event_trigger=false`.

Security/reliability observation: the per-object `WHEN OTHERS` handler logs but swallows any RLS-enable failure. A DDL operation can therefore complete even if this automatic RLS-enable attempt fails. This must be explicitly reviewed; it is not evidence that the resulting table has an RLS policy. Enabling RLS without suitable policies may deny application access.

The event-trigger catalog was inspected through `pg_event_trigger` metadata; the PostgreSQL instance does not expose a `pg_get_event_triggerdef(oid)` function, so no fabricated trigger DDL is recorded here. The exact function body is captured above, while the trigger metadata and binding are recorded separately. No SQL was applied to Production or Staging. This capture is a live-baseline evidence artifact, not proof of the historical source commit and not an instruction to recreate the trigger during replay.


#### Disposable replay-only restoration of the inherited RLS event-trigger baseline

After capturing the exact live Production function body and trigger metadata, the disposable replay workflow now stages a clearly labeled local-only baseline file immediately before `20261128160000_admin_p0_permission_hardening.sql`:

`20261128155959_local_only_production_rls_baseline.sql`

This test-only file restores the catalog-captured `public.rls_auto_enable()` body and the observed `ensure_rls` event-trigger tags/binding, with the observed owner context and role ACLs recreated by the disposable local migration runner. The subsequent repository migration then exercises its actual REVOKE statement against that inherited object.

Important boundaries:
- The file is generated only inside the GitHub Actions runner's disposable local Supabase migration directory; it is not committed under `supabase/migrations/` and is not applied to either remote Supabase project.
- It is recorded in the replay adaptation artifact as diagnostic baseline scaffolding, not as an authoritative source migration or a claim that historical provenance has been recovered.
- The original 174 repository migration SQL files remain unchanged.
- The function's exception-swallowing behavior is faithfully reproduced for replay parity, not endorsed. Its security/reliability review remains open.
- This should let the replay move past the inherited-function REVOKE and reveal subsequent clean-replay incompatibilities. A successful replay, if achieved, proves only that the repository migrations plus explicitly documented disposable baseline overlays apply in the local test environment; it does not prove Production/Staging parity or authorize a remote migration.

Workflow change commit: `4efc9292c4ef5fe52e46b3ba2e961e4a176c2bf7`. Fresh CI/replay results must be checked before this adjustment is considered validated.


#### Additional inherited Admin routines required by the next replay migrations

The first replay after adding the RLS baseline passed `20261128160000_admin_p0_permission_hardening.sql` and then stopped at `20261128180000_admin_bulk_operations_audit.sql`, statement 0: `ALTER FUNCTION public.admin_create_agri_product(jsonb)` failed because the function was absent from the clean replay.

Read-only Production `pg_get_functiondef` and ACL inspection recovered these three inherited routines:

| Function | Return | Owner / security | EXECUTE ACL |
|---|---|---|---|
| `public.admin_create_agri_product(jsonb)` | `public.products` | postgres; SECURITY DEFINER; search_path `pg_catalog, public, pg_temp` | anon=false, authenticated=true, service_role=true |
| `public.bulk_create_multi_request(text,text,text,text,jsonb)` | uuid | postgres; SECURITY DEFINER; search_path `pg_catalog, public, pg_temp` | anon=false, authenticated=true, service_role=true |
| `public.bulk_is_admin()` | boolean | postgres; STABLE SECURITY DEFINER; search_path `pg_catalog, public, pg_temp` | anon=false, authenticated=true, service_role=true |

Behavioral summary from the captured definitions:
- `admin_create_agri_product` requires an authenticated admin, validates required product fields/price/stock/commission, creates a pending agricultural product and writes an admin audit event.
- `bulk_create_multi_request` requires authentication, validates buyer type/visibility/address and 1–20 item payloads, applies per-user rate limits, inserts the request plus line items, and returns the request UUID.
- `bulk_is_admin` checks whether `auth.uid()` has the admin profile role.

A read-only Staging catalog query returned no matching functions. These objects therefore form another Production-inherited baseline gap, not an existing Staging baseline. The original creation source remains unresolved: default-branch code search and commit search did not locate these function names. This absence of search results is not proof that no deleted branch, older repository state, or manual SQL source exists.

A first attempt to embed this second fixture directly inside the workflow's inline Python heredoc broke the heredoc boundary; that edit was reverted by commit `652751c3fca3da83c71fed5cdc4cb58179886683`. The safer replacement stores the SQL separately at `scripts/fixtures/local-only-inherited-admin-routines.sql` (commit `8a534307e4595deb02c26a53d80cad2da82784a8`) and updates the replay workflow to copy it into the disposable staged migration directory as `20261128165959_local_only_inherited_admin_routines.sql` (workflow commit `49a683c0208e671d2c5b0fa9d6278f447e5bf3e3`). The workflow path filter now includes `scripts/fixtures/**`; the source migration directory remains separately preserved under the runner temp directory.

The fixture is not stored under repository `supabase/migrations/`, and is not applied to either remote project. It is diagnostic baseline scaffolding, not recovered source provenance. A fresh replay is currently running; until it completes, the fixture and subsequent migration compatibility remain unvalidated.

#### Production-recorded marketplace order idempotency migration source match

The disposable replay advanced past the inherited RLS and Admin routines, then failed in `20261201180352_harden_security_definer_api_grants.sql` because `public.marketplace_order_idempotency` was absent from the current 174-file source replay.

Fresh read-only Production catalog/history evidence:
- `supabase_migrations.schema_migrations` contains version `20261120090537`, name `marketplace_order_integrity_idempotency`.
- Production has `public.marketplace_order_idempotency`; Staging does not.
- Production table has the exact columns in PR #361's candidate migration: `id`, `buyer_id`, `idempotency_key`, `product_id`, `quantity`, `shipping_address`, `order_id`, `created_at`.
- Production constraints/indexes match the candidate: PK on id, unique buyer/key, unique order_id, FKs to profiles/products/marketplace_orders with RESTRICT, and quantity 1–100 check.
- RLS is enabled; no policies exist; table ACL is postgres + service_role only (no anon/authenticated).
- Production's `finalize_marketplace_cod_order_idempotent(uuid,integer,jsonb,text,text,text)` and `set_marketplace_order_status(uuid,text)` definitions match the corresponding candidate function bodies in PR #361, including fixed `pg_catalog, public, pg_temp` search_path and authenticated-only API execution (anon denied).

This corrects the earlier assumption that the PR #361 idempotency migration was not applied to Production. The database migration history and live catalog prove the migration name/version was recorded and the candidate behavior/schema is present. The current PR #361 file is a strong source match, but its current filename timestamp `20261120140000` differs from the Production-recorded version `20261120090537`; the exact originally applied Git blob is not yet pinned. Do not claim byte-identical original source provenance until that historical blob is recovered.

A diagnostic fixture now preserves the PR #361 candidate SQL at `scripts/fixtures/local-only-marketplace-order-integrity.sql` (source candidate blob `7b1c402b1ecb58a1df4b7dfc6d708bfe030bb749`). The clean replay workflow copies it into the runner's disposable migration directory as `20261120090537_marketplace_order_integrity_idempotency.sql`; it is never placed under repository `supabase/migrations/` and never applied to Production or Staging. This restores the recorded Production baseline for replay parity, not a new remote migration. The fixture remains subject to fresh CI replay validation.

The candidate PR #361 itself remains open and non-mergeable/stale. Do not merge it as a shortcut: its application changes and test fixture limitations still require separate review, including the Admin transition matrix, idempotency payload identity, and real-finalizer integration coverage.
