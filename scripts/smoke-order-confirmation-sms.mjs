#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const sender = readFileSync("lib/sms/order-confirmation.ts", "utf8");
assert.match(sender, /ONE9_ORDER_CONFIRMATION_SMS_ENABLED !== "true"/, "SMS must remain fail-closed");
assert.match(sender, /Authorization:.*Bearer/, "API key must be sent in the Authorization header");
assert.doesNotMatch(sender, /console\.(?:log|error).*apiKey/i, "API key must never be logged");
assert.match(sender, /response\.text\(\)/, "provider response body must be inspected");
assert.match(sender, /providerAccepted\(responseBody\)/, "HTTP 2xx alone must not count as provider acceptance");
assert.match(sender, /response\.status/, "failure logs may include HTTP status");
assert.doesNotMatch(sender, /console\.(?:log|error).*responseBody/i, "provider response body must not be logged");
assert.match(sender, /septets <= 306/, "GSM messages must be capped at two segments");
assert.match(sender, /Array\.from\(message\)\.length <= 134/, "Unicode messages must be capped at two segments");
assert.match(sender, /AbortSignal\.timeout\(10000\)/, "provider request must have a bounded timeout");
assert.match(sender, /cache: "no-store"/, "provider request must not be cached");
assert.match(sender, /return false;[\s\S]*catch/, "provider/network failures must fail safely");

for (const path of [
  "app/api/checkout/route.ts",
  "app/api/checkout/cart/route.ts",
  "app/api/plant-market/checkout/route.ts",
]) {
  const route = readFileSync(path, "utf8");
  assert.match(route, /sendOrderConfirmationSms/, path + " must use the shared sender");
}
console.log("Order confirmation SMS gateway safety checks passed.");

const sellerSender = readFileSync("lib/sms/order-confirmation.ts", "utf8");
assert.match(sellerSender, /ONE9_SELLER_ORDER_NOTIFICATION_SMS_ENABLED !== "true"/, "seller SMS must remain independently fail-closed");
assert.match(sellerSender, /export async function sendSellerOrderSms/, "seller SMS must use the shared One9 gateway module");
assert.match(sellerSender, /AbortSignal\.timeout\(10000\)/, "seller SMS request must have a bounded timeout");
assert.match(sellerSender, /providerAccepted\(responseBody\)/, "seller SMS must validate provider acceptance");
const sellerLookup = readFileSync("lib/sms/seller-order-notification.ts", "utf8");
assert.match(sellerLookup, /SUPABASE_SERVICE_ROLE_KEY/, "seller phone lookup must remain server-side");
assert.match(sellerLookup, /auth\.admin\.getUserById/, "seller phone must come from canonical Supabase Auth identity");
assert.match(sellerLookup, /getVerifiedAuthPhone/, "seller SMS must only use an Auth-confirmed phone");
assert.doesNotMatch(sellerLookup, /\.from\("profiles"\)\.select\("phone"\)/, "editable profile phone must never be used for seller SMS");
assert.match(sellerLookup, /\.from\("marketplace_orders"\)/, "Marketplace seller ownership must come from persisted orders");
assert.match(sellerLookup, /\.from\("plant_market_orders"\)/, "Plant Market seller ownership must come from persisted orders");
assert.match(sellerLookup, /sellerGroups\.set\(order\.farmer_id/, "Marketplace cart notifications must be grouped by seller");
assert.doesNotMatch(sellerLookup, /return\s+\{[^}]*phone/i, "seller phone must not be returned to API callers");
for (const [path, expected] of [
  ["app/api/checkout/route.ts", /notifyMarketplaceSeller/],
  ["app/api/checkout/cart/route.ts", /notifyMarketplaceCartSellers/],
  ["app/api/plant-market/checkout/route.ts", /notifyPlantMarketSeller/],
]) {
  assert.match(readFileSync(path, "utf8"), expected, path + " must notify only persisted order sellers");
}
