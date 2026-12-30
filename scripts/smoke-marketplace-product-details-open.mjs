import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("components/marketplace/MarketplaceProductDetails.tsx", "utf8");
assert.match(source, /defaultOpen\?: boolean/);
assert.match(source, /<details open=\{defaultOpen\}/);
assert.match(source, /title="পণ্যের পরিচিতি"[^>]*defaultOpen/);
console.log("Marketplace product intro default-open smoke checks passed.");
