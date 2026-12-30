import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const search = readFileSync("lib/marketplace/search.ts", "utf8");
const marketplace = readFileSync("components/marketplace/MarketplaceCore.tsx", "utf8");

for (const term of [
  "ধানের বীজ", "rice seeds", "paddy seeds",
  "কালো ধানের বীজ", "black rice seeds", "kalo dhan",
  "সবজির বীজ", "vegetable seeds",
  "জৈব সার", "organic fertilizer",
  "কৃষিযন্ত্র", "farm equipment",
]) {
  assert.ok(search.includes(term), "Search synonym missing: " + term);
}
assert.match(search, /normalize\("NFKC"\)/, "Search should normalize Unicode forms");
assert.ok(search.includes('.replace(/[-_]+/g, " ")'), "Search should treat slug separators as spaces");
assert.match(search, /export function matchesMarketplaceSearch/);
assert.match(marketplace, /matchesMarketplaceSearch\(query,/);
assert.match(marketplace, /product\.scientific_name/, "Scientific product names should be searchable");

console.log("Marketplace bilingual search smoke checks passed.");
