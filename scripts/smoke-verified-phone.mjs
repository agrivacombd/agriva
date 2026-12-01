#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const phone = readFileSync("lib/auth/verified-phone.ts", "utf8");
assert.match(phone, /phone_confirmed_at/, "phone is verified only from Supabase Auth confirmation");
assert.match(phone, /normalizeBangladeshE164/, "phone numbers use one shared E.164 normalizer");
assert.match(phone, /return normalizeBangladeshE164\(user.phone\)/, "canonical verified Auth phone must be normalized before notification");

const phoneUi = readFileSync("components/account/PhoneVerificationForm.tsx", "utf8");
assert.match(phoneUi, /auth\.updateUser\(\{ phone: normalized \}\)/, "social and email users add phone to their existing Auth identity");
assert.match(phoneUi, /type: "phone_change"/, "phone change OTP must not create or sign in to a second account");
assert.match(phoneUi, /user\.phone_confirmed_at/, "UI confirms Auth actually verified the new phone");

for (const path of [
  "app/api/checkout/route.ts",
  "app/api/checkout/cart/route.ts",
  "app/api/plant-market/checkout/route.ts",
]) {
  const route = readFileSync(path, "utf8");
  assert.match(route, /getVerifiedAuthPhone\(user\)/, path + " must require a confirmed Auth phone");
  assert.match(route, /PHONE_VERIFICATION_REQUIRED/, path + " must return a stable verification-required error");
  assert.match(route, /enqueue(?:Marketplace|PlantMarket)OrderNotifications/, path + " must enqueue the verified buyer and seller recipients");
}

for (const path of [
  "app/api/identity/applications/route.ts",
  "app/api/seller/products/route.ts",
  "app/api/plant-seller/products/route.ts",
]) {
  const route = readFileSync(path, "utf8");
  assert.match(route, /getVerifiedAuthPhone\(user\)/, path + " must require verified seller contact before application or selling");
}

const sellerNotifications = readFileSync("lib/sms/seller-order-notification.ts", "utf8");
assert.match(sellerNotifications, /auth\.admin\.getUserById/, "seller SMS recipient must come from the canonical Auth identity");
assert.match(sellerNotifications, /getVerifiedAuthPhone/, "seller SMS must only use an Auth-confirmed phone");
assert.doesNotMatch(sellerNotifications, /from\("profiles"\)\.select\("phone"\)/, "unverified editable profile phone must not receive seller SMS");

const dashboard = readFileSync("app/dashboard/page.tsx", "utf8");
assert.match(dashboard, /sellerNeedsPhoneVerification/, "seller dashboard must show a phone reminder");
assert.match(dashboard, /account\/phone/, "seller reminder must link to phone verification");

const checkoutUi = readFileSync("app/checkout/page.tsx", "utf8");
assert.match(checkoutUi, /account\/phone\?next=/, "Marketplace cart checkout must guide buyers to phone verification");
assert.match(checkoutUi, /encodeURIComponent\("\/checkout"\)/, "Marketplace checkout must preserve the return destination during phone verification");
const plantCheckoutUi = readFileSync("components/plant-market/PlantMarketCheckoutClient.tsx", "utf8");
assert.match(plantCheckoutUi, /account\/phone\?next=/, "Plant Market checkout must guide buyers to phone verification");
assert.match(plantCheckoutUi, /encodeURIComponent\("\/plant-market\/checkout"\)/, "Plant Market checkout must preserve the return destination during phone verification");

console.log("AGRIVA verified-phone identity and checkout safety checks passed.");
