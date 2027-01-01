# Cloudflare R2 product-image migration

This migration is deliberately separate from deployment. It copies public Marketplace and Plant Market image objects to the configured R2 bucket, verifies every new public URL by downloading it and comparing SHA-256, and only then updates product image fields. It never deletes the old Supabase Storage objects.

## Current inventory (read-only audit)

- `public.products`: 32 rows with primary image URLs.
- `public.plant_market_products`: 7 rows; 6 have primary image URLs.
- Public image references: 68 unique URLs (62 in `product-images`, 6 in `plant-product-images`).
- Marketplace `image_variants` includes main/card/thumbnail URLs; those public URLs are included in the migration.
- One private `product-image-originals` source path is intentionally retained in Supabase for rollback and future source-image workflows. It is not a public delivery URL.

## Prepare local credentials

Do not put credentials in GitHub or send them in chat.

1. Pull the Vercel Production environment into a local-only file:
   `vercel env pull .env.local --environment=production`
2. Add `SUPABASE_URL=https://dhqaepsbuwhbynagfxpf.supabase.co` to `.env.local` if it is not already present.
3. Add the Supabase `service_role` key as `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`. Get it from the Supabase project API settings. Keep this file private and never commit it.
4. Confirm `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME=agriva-product-images`, and `R2_PUBLIC_URL=https://assets.agriva.com.bd` are present in the local file.

## Run

From the repository root:

```bash
npm install
npm run migrate:product-images:r2
```

The first command is a dry run and does not upload or update anything. Review the counts. Only when the inventory looks correct, run:

```bash
npm run migrate:product-images:r2 -- --apply
```

Apply mode downloads each original public object, uploads it to R2 using the preserved seller/object path, verifies the public R2 URL and content hash, writes a local JSON backup of the affected database fields, then updates the Marketplace and Plant Market rows. If a row update fails, it attempts to restore all rows already changed.

## After migration

- Check the public image URLs and the Marketplace / Plant Market product pages.
- Test one Seller Marketplace upload, one Plant Market seller upload, and Admin image add/edit.
- Keep the original Supabase Storage objects and the JSON backup until all checks pass and a rollback window has elapsed.
- Do not delete the old buckets or change Supabase Storage policies as part of this migration.
