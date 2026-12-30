import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261231050000_marketplace_verified_product_reviews.sql", "utf8");
const lookupMigration = readFileSync("supabase/migrations/20261231051000_marketplace_reviewed_order_lookup.sql", "utf8");
const adminMigration = readFileSync("supabase/migrations/20261231052000_marketplace_review_admin_read_and_action_guard.sql", "utf8");
const reportResolutionMigration = readFileSync("supabase/migrations/20261231053000_marketplace_review_report_resolution.sql", "utf8");
const component = readFileSync("components/marketplace/MarketplaceProductReviews.tsx", "utf8");
const page = readFileSync("app/marketplace/[productId]/page.tsx", "utf8");
const orderTracking = readFileSync("components/orders/OrderTracking.tsx", "utf8");

assert.match(migration, /order_id uuid not null unique references public\.marketplace_orders/);
assert.match(migration, /v_order_buyer is distinct from v_buyer/);
assert.match(migration, /v_status not in \('delivered','completed'\)/);
assert.match(migration, /grant select\(id,product_id,rating,review,created_at\)/);
assert.match(migration, /revoke all on public\.marketplace_product_reviews[^;]+from anon,authenticated/);
assert.match(migration, /revoke all on function public\.submit_marketplace_product_review[^;]+from public,anon/);
assert.match(migration, /admin_moderate_marketplace_product_review/);
assert.match(migration, /marketplace_product_review_moderation_audit/);
assert.match(lookupMigration, /where r.buyer_id=v_buyer and r.order_id=any/);
assert.match(adminMigration, /grant select on public\.marketplace_product_review_reports/);
assert.match(adminMigration, /p_action is null/);
assert.match(reportResolutionMigration, /p_status not in \('resolved','dismissed'\)/);
assert.match(reportResolutionMigration, /where id=p_report_id and status='open'/);
assert.match(component, /যাচাইকৃত ক্রয়/);
assert.match(component, /select\("id,rating,review,created_at", \{ count: "exact" \}\)/);
assert.doesNotMatch(component, /buyer_id|order_id/);
assert.match(page, /<MarketplaceProductReviews productId=\{product\.id\} \/>/);

assert.match(orderTracking, /get_my_marketplace_reviewed_orders/);
assert.match(orderTracking, /submit_marketplace_product_review/);
assert.match(orderTracking, /selected.status === "delivered" \|\| selected.status === "completed"/);
assert.match(orderTracking, /p_order_id: selectedOrderId/);
console.log("Marketplace verified product review smoke checks passed.");
