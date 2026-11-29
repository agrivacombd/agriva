#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const read = (path) => readFileSync(path, "utf8");
const sender = read("lib/sms/order-confirmation.ts");
assert.match(sender, /ONE9_ORDER_CONFIRMATION_SMS_ENABLED !== "true"/, "Buyer SMS must remain fail-closed");
assert.match(sender, /ONE9_SELLER_ORDER_NOTIFICATION_SMS_ENABLED !== "true"/, "Seller SMS must remain independently fail-closed");
assert.match(sender, /Authorization:.*Bearer/, "API key must be sent in Authorization header");
assert.doesNotMatch(sender, /console\.(?:log|error).*apiKey/i, "API key must never be logged");
assert.match(sender, /providerAccepted\(responseBody\)/, "HTTP 2xx alone must not count as provider acceptance");
assert.match(sender, /septets <= 306/, "GSM messages must be capped at two segments");
assert.match(sender, /Array\.from\(message\)\.length <= 134/, "Unicode messages must be capped at two segments");
assert.match(sender, /AbortSignal\.timeout\(10000\)/, "provider request must have a bounded timeout");
assert.match(sender, /cache: "no-store"/, "provider request must not be cached");

for (const [path, helper] of [
  ["app/api/checkout/route.ts", /enqueueMarketplaceOrderNotifications/],
  ["app/api/checkout/cart/route.ts", /enqueueMarketplaceOrderNotifications/],
  ["app/api/plant-market/checkout/route.ts", /enqueuePlantMarketOrderNotifications/],
]) {
  const route = read(path);
  assert.match(route, helper, path + " must enqueue order notifications");
  assert.doesNotMatch(route, /sendOrderConfirmationSms\(/, path + " must not bypass the durable outbox");
}

const outbox = read("lib/sms/order-sms-outbox.ts");
assert.match(outbox, /from\("order_sms_outbox"\)\.upsert/, "outbox writes must be idempotent");
assert.match(outbox, /auth\.admin\.getUserById/, "worker must resolve the recipient from canonical Auth identity");
assert.match(outbox, /getVerifiedAuthPhone/, "worker must only send to Auth-confirmed phones");
assert.match(outbox, /sendOrderConfirmationSms/, "worker must dispatch buyer confirmations");
assert.match(outbox, /sendSellerOrderSms/, "worker must dispatch seller notifications");
assert.match(outbox, /attempts >= 8/, "worker must bound retry attempts");
assert.match(outbox, /2 \*\* Math\.min\(attempts, 10\)/, "worker must use exponential backoff");
assert.match(outbox, /ignoreDuplicates: true/, "duplicate checkout callbacks must not enqueue duplicate SMS");
assert.doesNotMatch(outbox, /phone:\s*phone|recipient_phone\s*:/, "outbox must not persist recipient phone numbers");

const migration = read("supabase/migrations/20261130100000_order_sms_outbox.sql");
assert.match(migration, /enable row level security/i, "outbox must have RLS enabled");
assert.match(migration, /revoke all on public\.order_sms_outbox from public, anon, authenticated/i, "outbox must be inaccessible to browser roles");
assert.match(migration, /for update skip locked/i, "concurrent workers must claim disjoint jobs");
assert.match(migration, /grant execute on function public\.claim_order_sms_outbox\(integer\) to service_role/i, "only service role may claim jobs");

const workerRoute = read("app/api/cron/order-sms-outbox/route.ts");
assert.match(workerRoute, /CRON_SECRET/, "worker endpoint must require a secret");
assert.match(workerRoute, /secret\.length < 32/, "worker secret must have at least 256 bits of text entropy");
assert.match(workerRoute, /timingSafeEqual/, "worker authorization must use timing-safe comparison");
assert.match(workerRoute, /processOrderSmsOutboxBatch/, "worker endpoint must process the outbox");

const adminQueue = read("app/admin/order-sms/page.tsx");
assert.match(adminQueue, /requireAdminPage\("dashboard.read"\)/, "SMS queue must be protected by the admin authorization boundary");
assert.match(adminQueue, /SUPABASE_SERVICE_ROLE_KEY/, "admin queue must read private outbox server-side");
assert.doesNotMatch(adminQueue, /recipient_user_id|phone_number|recipient_phone/i, "admin queue must not display recipient identity or phone fields");
assert.match(read("app/admin/page.tsx"), /\/admin\/order-sms/, "SMS queue must be discoverable from the admin control center");

const schedule = read(".github/workflows/order-sms-outbox.yml");
assert.match(schedule, /cron: "\*\/5 \* \* \* \*"/, "outbox worker must be scheduled every five minutes");
assert.match(schedule, /secrets\.CRON_SECRET/, "worker schedule must use a repository secret");

const sellerLookup = read("lib/sms/seller-order-notification.ts");
assert.match(sellerLookup, /auth\.admin\.getUserById/, "legacy seller lookup must remain server-side");
assert.match(sellerLookup, /getVerifiedAuthPhone/, "seller notification must only use Auth-confirmed phones");
assert.doesNotMatch(sellerLookup, /\.from\("profiles"\)\.select\("phone"\)/, "editable profile phone must never be used for seller SMS");

console.log("Order SMS gateway, durable outbox, recipient privacy and retry safety checks passed.");
