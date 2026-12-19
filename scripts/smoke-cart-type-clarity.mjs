import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const marketplaceCart = readFileSync("app/cart/page.tsx", "utf8");
const plantMarketCart = readFileSync("app/plant-market/cart/page.tsx", "utf8");
const headerCart = readFileSync("components/site/HeaderCartLink.tsx", "utf8");

assert.match(marketplaceCart, /এটি সাধারণ Marketplace-এর কার্ট/);
assert.match(marketplaceCart, /কার্ট লোড করা যায়নি/, "failed cart loads must not look like an empty cart");
assert.match(marketplaceCart, /onClick=\{\(\) => void load\(\)\}/, "cart load failure must offer a retry action");
assert.match(marketplaceCart, /const \[loadError, setLoadError\] = useState\(false\)/, "cart load errors must be tracked separately from an empty cart");
assert.match(marketplaceCart, /href="\/plant-market\/cart"/, "marketplace cart must link to the plant market cart");
assert.match(plantMarketCart, /শুধু গাছ, চারা ও বাগানের পণ্যের কার্ট/);
assert.match(plantMarketCart, /href="\/cart"/, "plant market cart must link to the marketplace cart");
assert.match(plantMarketCart, /দুই কার্টের পণ্য ও অর্ডার আলাদা থাকে/);
assert.match(headerCart, /Marketplace কার্ট দেখুন/, "header cart must identify which cart it opens");
assert.match(headerCart, /href="\/cart"/, "header cart must preserve its existing marketplace destination");
console.log("Marketplace and Plant Market cart distinction regression passed.");
