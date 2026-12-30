import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/marketplace/[productId]/page.tsx", "utf8");
const details = readFileSync("components/marketplace/MarketplaceProductDetails.tsx", "utf8");
for (const field of ["product_type", "crop_suitability", "composition", "safety_information", "origin_district", "packaging_details"]) assert.match(page, new RegExp(field));
for (const prop of ["productType", "cropSuitability", "composition", "safetyInformation", "originDistrict", "packagingDetails"]) assert.match(page, new RegExp(prop + "=\\{product\\."));
assert.match(details, /coreAttributes\.map/);
assert.match(details, /value\.slice\(0, 240\)/);
assert.match(details, /এগুলো বিক্রেতার দেওয়া listing তথ্য/);
console.log("Marketplace core product specification smoke checks passed.");
