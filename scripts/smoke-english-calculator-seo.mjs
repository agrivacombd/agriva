import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const fertilizer = await readFile("app/en/fertilizer-calculator/page.tsx", "utf8");
const seed = await readFile("app/en/seed-rate-calculator/page.tsx", "utf8");

for (const [name, source, expectedCanonical, faqHeading] of [
  ["English fertilizer calculator", fertilizer, "/en/fertilizer-calculator", "Fertilizer calculator FAQs"],
  ["English seed rate calculator", seed, "/en/seed-rate-calculator", "Seed rate calculator FAQs"],
]) {
  assert.match(source, /"@type": "FAQPage"/, name + " must emit FAQPage JSON-LD");
  assert.match(source, /"@type": "BreadcrumbList"/, name + " must emit BreadcrumbList JSON-LD");
  assert.ok(source.includes(faqHeading), name + " must render visible FAQs");
  assert.ok(source.includes(expectedCanonical), name + " must retain its self canonical");
  assert.match(source, /\.map\(\(\[question, answer\]\) => <section key=\{question\}><h3>\{question\}<\/h3><p>\{answer\}<\/p><\/section>\)/, name + " visible FAQ must share the JSON-LD source");
  assert.match(source, /"bn-BD":\s*"\/(fertilizer|seed-rate)-calculator"/, name + " must retain Bengali hreflang");
}

console.log("English calculator visible FAQ, FAQPage and BreadcrumbList schema smoke test passed.");
