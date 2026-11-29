# Product slug history migration rollback plan

Target migration: `supabase/migrations/20261129180000_product_slug_history_and_redirects.sql`

Status: NOT applied to Production. This plan is a review artifact, not authorization to run the migration.

## Change inventory

The migration is additive:
- Creates `public.product_slug_history` and its index.
- Enables RLS and adds public SELECT-only policy.
- Creates `public.record_product_slug_change()`.
- Adds INSERT/UPDATE slug triggers to `public.products` and `public.plant_market_products`.

It does not intentionally rewrite existing product rows, prices, inventory, orders, seller records, or moderation state.

## Pre-deployment checks

1. Confirm a fresh encrypted logical backup artifact exists and its SHA-256 has been verified outside GitHub.
2. Complete the isolated restore drill; record its run URL and result. A PostgreSQL-only drill does not recover Supabase Auth, Storage objects, project configuration, Edge Functions, or secrets.
3. Confirm the migration has not already been applied by checking Supabase migration history.
4. Inspect current trigger names and functions on both product tables; ensure the migration's trigger names do not replace unrelated behavior.
5. Run migration-specific SQL tests in a non-production environment: unique slug reservation, concurrent slug claims, old-slug lookup, RLS read-only behavior, and 308 redirect behavior.
6. Confirm the application can tolerate the history table being absent if a rollback is needed.

## Rollback decision

Preferred recovery for a failed deployment is to roll the application back to the last known-good Vercel deployment while preserving the database migration. This avoids destructive DDL and retains redirect history.

Only consider database rollback if all of these are true:
- The application has been rolled back.
- No slug change has been recorded since this migration was applied.
- No current product slug is dependent on an alias created by this migration.
- The migration owner explicitly approves losing the redirect history table.

## Database rollback SQL (destructive to redirect history)

Run only after the preconditions above have been verified and with a fresh backup available:

```sql
BEGIN;
DROP TRIGGER IF EXISTS products_record_slug_change ON public.products;
DROP TRIGGER IF EXISTS plant_market_products_record_slug_change ON public.plant_market_products;
DROP FUNCTION IF EXISTS public.record_product_slug_change();
DROP TABLE IF EXISTS public.product_slug_history;
COMMIT;
```

This rollback removes all recorded old-slug aliases. Any URL that relied on a 308 redirect from the history table will stop resolving through that redirect. Do not execute this rollback if any aliases have been created or if there is uncertainty; restore application compatibility and leave the additive migration in place instead.

## Production gate

No Production migration or deployment is permitted until:
- Backup workflow succeeds and artifact exists;
- The encrypted artifact checksum is independently verified;
- Restore drill succeeds, with its PostgreSQL-only limitations recorded;
- This rollback plan is reviewed;
- User explicitly authorizes the Production migration/deployment.

Do not place credentials, decrypted SQL, or personal data in this document or workflow logs.
