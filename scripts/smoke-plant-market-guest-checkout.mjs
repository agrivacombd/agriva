#!/usr/bin/env node
// Static security contract for Plant Market guest checkout. The separate
// behavioral session test covers concurrent initialization and retry behavior.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

const session = read("lib/marketplace/guest-checkout-session.ts");
const addToCart = read("components/plant-market/PlantMarketAddToCart.tsx");
const checkoutUi = read("components/plant-market/PlantMarketCheckoutClient.tsx");
const cartApi = read("app/api/plant-market/cart/route.ts");
const checkoutApi = read("app/api/plant-market/checkout/route.ts");
const schema = read("supabase/migrations/20261102161752_plant_market_checkout_and_order_lifecycle.sql");
const guestIdentity = read("supabase/migrations/20261102161707_secure_guest_checkout_identity.sql");
const guestGuards = read("supabase/migrations/20261203090000_plant_market_guest_checkout_buyer_guard.sql");
const publicRead = read("supabase/migrations/20261105180000_split_plant_market_public_read_policy.sql");

assert.match(session, /signInAnonymously\(\)/, "guest checkout creates a Supabase anonymous Auth identity");
assert.match(session, /auth\.getUser\(\)/, "the initialized identity is verified against Auth");
assert.match(session, /pendingBuyer/, "parallel entry points share one initializer");
assert.match(session, /\.finally\(/, "failed initialization is released so a later attempt can retry");
assert.match(session, /auth\.getSession\(\)/, "existing buyer sessions are reused");
assert.match(addToCart, /ensureCheckoutBuyerSession\(\)/, "Plant Market Add to Cart initializes the buyer before calling its API");
assert.match(addToCart, /\/api\/plant-market\/cart/, "Add to Cart uses the authenticated cart API");
assert.match(checkoutUi, /ensureCheckoutBuyerSession\(\)/, "Plant Market checkout initializes a guest buyer before loading the cart");
assert.match(checkoutUi, /\/api\/plant-market\/cart/, "checkout loads only the current buyer's cart");
assert.match(checkoutUi, /\/api\/plant-market\/checkout/, "checkout submits through the server route");
assert.match(checkoutUi, /login\?next=%2Fplant-market%2Fcheckout/, "existing account holders retain a login path");

for (const [name, source] of [["Plant Market cart API", cartApi], ["Plant Market checkout API", checkoutApi]]) {
  assert.match(source, /auth\.getUser\(\)/, name + " verifies the caller with Supabase Auth");
  assert.match(source, /createSupabaseServerClient/, name + " uses the caller's cookie-backed session");
  assert.doesNotMatch(source, /service_role|SUPABASE_SERVICE_ROLE_KEY/i, name + " must not bypass RLS with service role");
}
assert.match(cartApi, /plant_market_add_to_cart/, "cart mutations use the trusted RPC");
assert.match(checkoutApi, /plant_market_finalize_checkout/, "orders use the atomic checkout RPC");
assert.match(checkoutApi, /idempotencyKey/, "the API requires an idempotency key");
assert.match(checkoutApi, /\+8801\[3-9\]/, "the API validates a Bangladesh mobile number");

for (const table of ["plant_market_carts", "plant_market_cart_items", "plant_market_checkouts", "plant_market_orders", "plant_market_order_items"]) {
  assert.match(schema, new RegExp("alter table public\\." + table + " enable row level security", "i"), table + " must have RLS enabled");
}
assert.match(schema, /plant_market_cart_owner_read[\s\S]*?buyer_id=\(select auth\.uid\(\)\)/i, "cart reads are buyer-owned");
assert.match(schema, /plant_market_cart_item_owner_read[\s\S]*?c\.buyer_id=\(select auth\.uid\(\)\)/i, "cart item reads are scoped through the owning cart");
assert.match(schema, /plant_market_order_party_read[\s\S]*?buyer_id=\(select auth\.uid\(\)\) or seller_id=\(select auth\.uid\(\)\)/i, "orders are visible only to buyer, seller or admin");
assert.match(schema, /revoke all on function public\.plant_market_add_to_cart\(uuid,integer\) from public,anon/i, "cart RPC is not executable by public or anon role");
assert.match(schema, /grant execute on function public\.plant_market_add_to_cart\(uuid,integer\) to authenticated/i, "authenticated buyer JWTs may use the cart RPC");
assert.match(schema, /revoke all on function public\.plant_market_finalize_checkout\(jsonb,text\) from public,anon/i, "checkout RPC is not executable by public or anon role");
assert.match(schema, /grant execute on function public\.plant_market_finalize_checkout\(jsonb,text\) to authenticated/i, "authenticated buyer JWTs may use checkout RPC");
assert.match(schema, /pg_advisory_xact_lock/, "cart and checkout operations serialize conflicting requests");
assert.match(schema, /for update of pm/i, "checkout locks products while checking inventory");
assert.match(schema, /if p\.stock<p\.quantity/i, "checkout rejects insufficient stock");
assert.match(schema, /unique\(buyer_id,idempotency_key\)/i, "checkout idempotency is buyer-scoped");
assert.match(schema, /seller_id=\(select auth\.uid\(\)\)/i, "seller order access is ownership-scoped");

assert.match(guestIdentity, /new\.is_anonymous/, "anonymous accounts are identified by Supabase Auth");
assert.match(guestIdentity, /array\['buyer'\]::text\[\]/, "anonymous accounts receive buyer-only role memberships");
assert.match(guestIdentity, /Anonymous accounts cannot change role memberships/, "anonymous accounts cannot self-promote");
assert.match(guestIdentity, /require_guest_checkout_buyer_identity/, "shared buyer-only trigger function exists");
assert.match(guestGuards, /plant_market_checkout_require_guest_buyer[\s\S]*?require_guest_checkout_buyer_identity/i, "Plant Market checkout enforces buyer-only anonymous identity");
assert.match(guestGuards, /plant_market_order_require_guest_buyer[\s\S]*?require_guest_checkout_buyer_identity/i, "Plant Market order rows enforce buyer-only anonymous identity");
assert.match(publicRead, /TO anon[\s\S]*?USING \(status = 'active'\)/i, "public anonymous catalogue access is limited to active plants");
assert.doesNotMatch(publicRead, /security\s+definer/i, "public catalogue RLS does not introduce privileged definer code");

console.log("Plant Market guest checkout, API authentication, buyer-only identity, atomic RPC and RLS contracts passed.");
