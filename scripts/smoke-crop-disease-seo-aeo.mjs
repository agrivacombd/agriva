import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/crop-disease/page.tsx", "utf8");
const panel = readFileSync("components/crop-disease/CropDiseasePanel.tsx", "utf8");

assert.match(page, /title: "ছবি দিয়ে ফসলের রোগ বিশ্লেষণ/);
assert.match(page, /alternates: \{ canonical: "\/crop-disease" \}/);
assert.match(page, /"@type": "FAQPage"/);
assert.match(page, /"@type": "BreadcrumbList"/);

for (const phrase of [
  "কেমন ছবি দিতে হবে?",
  "নিশ্চিতভাবে ফসলের রোগ নির্ণয় করে?",
  "AI বিশ্লেষণের পর কি সরাসরি কীটনাশক প্রয়োগ করা উচিত?",
  "১–৪টি",
  "প্রাথমিক ধারণা",
  "স্থানীয় কৃষি কর্মকর্তা",
]) {
  assert.ok(page.includes(phrase), `Missing visible AEO guidance: ${phrase}`);
}

assert.match(panel, /প্রতি ছবি সর্বোচ্চ ৫ MB/);
assert.match(panel, /JPG, PNG বা WebP/);
assert.match(panel, /লগইন করুন/);
assert.match(panel, /গোপনীয়তা নীতি/);

const faqQuestions = [...page.matchAll(/question: "([^"]+)"/g)].map((match) => match[1]);
assert.equal(faqQuestions.length, 4, "Expected four visible FAQ/schema entries");
console.log("Crop disease SEO/AEO landing checks passed.");
