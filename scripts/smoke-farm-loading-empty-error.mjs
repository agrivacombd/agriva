import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const farm = readFileSync("components/farms/FarmWorkspace.tsx", "utf8");
const demands = readFileSync("components/marketplace/BuyerDemandBoard.tsx", "utf8");

assert.match(farm, /আপনার খামারের তথ্য লোড হচ্ছে/, "farm workspace must expose a loading state");
assert.match(farm, /খামারের তথ্য এখন দেখানো যাচ্ছে না/, "farm workspace must explain load failures");
assert.match(farm, /onClick=\{\(\) => void loadWorkspace\(\)\}/, "farm workspace must offer a retry using the existing loader");
assert.match(farm, /এখনো কোনো জমি যোগ করা হয়নি/, "farm workspace must distinguish an empty farm list");
assert.match(demands, /চাহিদা লোড হচ্ছে/, "buyer demand board must expose a loading state");
assert.match(demands, /চাহিদার তথ্য এখন দেখানো যাচ্ছে না/, "buyer demand board must explain load failures");
assert.match(demands, /আবার চেষ্টা করুন/, "buyer demand board must offer retry");
assert.match(demands, /এখনো কোনো চাহিদা পাওয়া যায়নি/, "buyer demand board must distinguish an empty list");
console.log("Farm and buyer-demand loading/empty/error UX regression passed.");
