#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const layout = read("app/layout.tsx");
const pixel = read("components/analytics/MetaPixel.tsx");
const helper = read("lib/meta-pixel.ts");
const consent = read("components/analytics/GoogleAnalytics.tsx");
const direct = read("components/marketplace/CheckoutButton.tsx");
const productPage = read("app/marketplace/[productId]/page.tsx");
const productView = read("components/analytics/MetaProductView.tsx");
const cart = read("app/checkout/page.tsx");

assert.match(layout, /<MetaPixel \/>/, "MetaPixel must be mounted in the root layout");
assert.match(pixel, /NEXT_PUBLIC_META_PIXEL_ID/, "Pixel ID must be optional, never hardcoded");
assert.match(pixel, /fbq\('consent', 'revoke'\)/, "Pixel must default to denied before init");
assert.match(pixel, /(!allowed && !ready)/, "A loaded Pixel should remain mounted after consent revocation");
assert.match(pixel, /hasMarketingConsent\(\)/, "Pixel must load only after consent");
assert.match(pixel, /agriva:consent-changed/, "Consent updates must be synchronized in same tab");
assert.match(pixel, /trackMetaEvent\("PageView"\)/, "PageView must track navigation");
assert.match(consent, /window\.dispatchEvent\(new Event\("agriva:consent-changed"\)\)/, "Consent change notification missing");
assert.match(helper, /if \(!hasMarketingConsent\(\)/, "Events must respect marketing consent");
assert.match(helper, /eventID: eventId/, "Deduplicated events must carry stable event IDs");
assert.match(helper, /eventName === "Lead" \|\| eventName === "Purchase"/, "Lead and Purchase must require stable event IDs");
assert.match(helper, /eventId.length <= 128/, "Meta event IDs must be capped at 128 characters");
assert.match(helper, /"Lead"/, "Lead must be an allowed standard event for COD order requests");
assert.match(direct, /trackMetaEvent\("Lead",[\s\S]*?confirmedId\)/, "Direct COD order request must emit a deduplicatable Lead after server confirmation");
assert.match(cart, /trackMetaEvent\("Lead",[\s\S]*?confirmedOrderId\)/, "Cart COD order request must emit a deduplicatable Lead after server confirmation");
assert.doesNotMatch(direct, /trackMetaEvent\("Purchase"/, "COD order creation must not be reported as a completed Purchase");
assert.doesNotMatch(cart, /trackMetaEvent\("Purchase"/, "Cart COD order creation must not be reported as a completed Purchase");
assert.match(productPage, /<MetaProductView productId=\{product\.id\}/, "Marketplace product page must mount Meta ViewContent tracking");
assert.match(productView, /trackMetaEvent\(\s*"ViewContent"/, "Product view tracker must emit ViewContent after consent and Pixel readiness");
assert.match(pixel, /agriva:meta-pixel-ready/, "Pixel readiness must notify deferred conversion trackers");
assert.match(direct, /const confirmedId = String\(data\.orderId \|\| ""\)/, "Direct COD must normalize the server-confirmed order ID");
assert.match(direct, /marketplace_order_placed/, "Direct COD must retain the order-placed analytics event");
assert.match(cart, /setConfirmed\(true\)/, "Cart COD must retain its order confirmation flow");
assert.doesNotMatch(helper, /params\.phone|params\.email|params\.name|params\.address/, "Do not pass PII into Meta events");
console.log("Meta conversions static regression checks passed.");
