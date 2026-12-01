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
  "app/api/plant-market/checkout/route.ts",
]) {
  const route = readFileSync(path, "utf8");
  assert.match(route, /sendOrderConfirmationSms/, path + " must use the shared sender");
}
console.log("Order confirmation SMS gateway safety checks passed.");
