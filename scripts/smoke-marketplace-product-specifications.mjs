import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/marketplace/[productId]/page.tsx", "utf8");
const details = readFileSync("components/marketplace/MarketplaceProductDetails.tsx", "utf8");
assert.match(page, /product_attributes/);
assert.match(page, /productAttributes=\{product\.product_attributes\}/);
assert.match(details, /productAttributes\?: Record<string, unknown> \| null/);
assert.match(details, /Object\.hasOwn\(attributeLabels, key\)/);
assert.match(details, /অঙ্কুরোদ্গম হার/);
assert.match(details, /বিক্রেতার দেওয়া listing তথ্য/);
assert.doesNotMatch(details, /order_phone_whatsapp/);
assert.doesNotMatch(details, /price_bdt_per_pack/);
console.log("Marketplace structured product specification smoke checks passed.");
