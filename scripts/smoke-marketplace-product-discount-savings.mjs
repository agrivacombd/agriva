import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/marketplace/[productId]/page.tsx", "utf8");
assert.match(page, /const discountAmount = !isSample && !packagePriced/);
assert.match(page, /Number\(product\.original_price\) > Number\(product\.price\)/);
assert.match(page, /const discountPercent = discountAmount > 0/);
assert.match(page, /\{discountPercent\}% ছাড়/);
assert.match(page, /আপনি সাশ্রয় করছেন ৳/);
assert.match(page, /discountAmount\.toLocaleString\("en-BD"\)/);
console.log("Marketplace product discount savings smoke checks passed.");
