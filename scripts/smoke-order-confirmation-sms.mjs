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
assert.match(sender, /AbortSignal\.timeout\((?:8000|10000)\)/, "provider request must have a bounded timeout of at most ten seconds");
assert.match(sender, /cache: "no-store"/, "provider request must not be cached");
assert.match(sender, /return false;[\s\S]*catch/, "provider/network failures must fail safely");

for (const path of [
  "app/api/checkout/route.ts",
  "app/api/checkout/cart/route.ts",
]) {
  const route = readFileSync(path, "utf8");
  assert.match(route, /enqueueMarketplaceOrderNotifications/, path + " must enqueue durable Marketplace notifications");
  assert.doesNotMatch(route, /sendOrderConfirmationSms/, path + " must not synchronously call the SMS provider during checkout");
}
const plantRoute = readFileSync("app/api/plant-market/checkout/route.ts", "utf8");
assert.match(plantRoute, /enqueuePlantMarketOrderNotifications/, "Plant Market checkout must enqueue durable notifications");
assert.doesNotMatch(plantRoute, /sendOrderConfirmationSms/, "Plant Market checkout must not synchronously call the SMS provider");
const outbox = readFileSync("lib/sms/order-sms-outbox.ts", "utf8");
assert.match(outbox, /upsert\(events,\s*\{\s*onConflict:\s*"event_key"/, "notification enqueue must be idempotent");
assert.match(outbox, /claim_order_sms_outbox/, "delivery must use the database claim operation");
assert.match(outbox, /attempts >= 8/, "repeated provider failures must reach a dead-letter state");
assert.match(outbox, /ONE9_ORDER_CONFIRMATION_SMS_ENABLED === "true"/, "buyer SMS must remain opt-in and fail-closed");
console.log("Order confirmation SMS gateway and durable outbox safety checks passed.");
