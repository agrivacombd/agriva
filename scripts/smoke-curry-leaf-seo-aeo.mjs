import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/plant-market/[slug]/page.tsx", import.meta.url), "utf8");
assert.ok(page.includes("isCurryLeaf"), "curry leaf product detection should be present");
assert.ok(page.includes('"@type": "FAQPage"'), "FAQ structured data should be present");
assert.ok(page.includes("Murraya koenigii"), "scientific name should be present");
assert.ok(page.includes("কারিপাতা গাছ: পরিচিতি, ব্যবহার ও চাষের সম্পূর্ণ নির্দেশিকা"));
assert.ok(page.includes("কারিপাতা গাছ লাগানোর নিয়ম"));
assert.ok(page.includes("পাতা সংগ্রহ ও গাছ সুস্থ রাখার উপায়"));
assert.ok(page.includes("কারিপাতা গাছ সম্পর্কে সাধারণ জিজ্ঞাসা (FAQ)"));
assert.ok(page.includes("JSON.stringify(faqSchema).replace(/</g"), "JSON-LD must escape less-than characters");
assert.ok(page.includes('aria-labelledby="curry-leaf-faq"'));
assert.ok(page.includes('href="/plant-market"'), "landing content should link back to Plant Market");
assert.ok(page.includes("plant_market_products"), "landing content must remain attached to the live product record");
console.log("Curry leaf SEO/AEO landing-page regression checks passed.");
