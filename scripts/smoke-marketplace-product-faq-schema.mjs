import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/marketplace/[productId]/page.tsx", import.meta.url), "utf8");
assert.match(page, /const faqs = \[/, "product FAQs must be authored in one shared data source");
assert.match(page, /const faqJsonLd = \{[\s\S]*?"@type": "FAQPage"/, "FAQPage JSON-LD must be generated from visible FAQs");
assert.match(page, /mainEntity: faqs\.map\(\(faq\) => \(\{/);
assert.match(page, /name: faq\.question/);
assert.match(page, /text: faq\.answer/);
assert.match(page, /JSON\.stringify\(faqJsonLd\)/, "FAQ schema must be rendered as JSON-LD");
assert.match(page, /faqs\.map\(faq => \(/, "the same FAQs must remain visible to users");
assert.match(page, /<details key=\{faq\.question\}/, "FAQ content must be rendered accessibly");
console.log("Marketplace product visible FAQ and JSON-LD parity checks passed.");
