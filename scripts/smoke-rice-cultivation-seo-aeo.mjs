import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lessons = readFileSync("lib/learn/lessons.ts", "utf8");
const reader = readFileSync("components/learn/LessonReader.tsx", "utf8");
const page = readFileSync("app/learn/[slug]/page.tsx", "utf8");

assert.match(lessons, /slug: "rice-cultivation"/);
assert.match(lessons, /ধান চাষের পরিকল্পনা করতে হলে আগে এলাকার উপযোগী মৌসুম ও জাত নির্বাচন/);
assert.match(lessons, /বোরো, আউশ ও আমন ধানের রোপণের সময় কি একই\?/);
assert.match(lessons, /ধানের জমিতে কত সার দিতে হবে\?/);
assert.match(lessons, /ধানের রোগ বা পোকা দেখা দিলে কী করবেন\?/);
assert.match(lessons, /https:\/\/brri\.gov\.bd\//);
assert.match(lessons, /https:\/\/dae\.gov\.bd\//);
assert.match(reader, /সাধারণ প্রশ্ন ও উত্তর/);
assert.match(reader, /সরকারি ও প্রাথমিক তথ্যসূত্র/);
assert.match(page, /"@type":"FAQPage"/);
assert.match(page, /lesson\.faqs\.map/);
assert.match(page, /lesson\.faqs\?\.length/);

const faqCount = (lessons.match(/\{ question: "/g) || []).length;
assert.ok(faqCount >= 4, "Expected at least four rice FAQs");
console.log("Rice cultivation AEO, visible FAQ, source links and JSON-LD checks passed.");
