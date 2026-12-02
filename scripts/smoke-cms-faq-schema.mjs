import assert from "node:assert/strict";
import fs from "node:fs";

const helper = fs.readFileSync("lib/content/article-faq.ts", "utf8");
const page = fs.readFileSync("app/blog/[slug]/page.tsx", "utf8");

assert.match(helper, /extractVisibleFaqFromMarkdown/);
assert.match(helper, /সাধারণ প্রশ্ন/);
assert.match(helper, /questionHeadings\.flatMap/);
assert.match(helper, /cleanText\(section\.slice/);
assert.match(page, /extractVisibleFaqFromMarkdown\(body\)/);
assert.match(page, /visibleFaq\.length >= 2/);
assert.match(page, /"@type": "FAQPage"/);
assert.match(page, /acceptedAnswer: \{ "@type": "Answer", text: answer \}/);
assert.match(page, /faqJsonLd && <script/);
assert.ok(!page.includes('from("content_drafts").select("faq"'), "FAQ schema must come from visible Markdown, not hidden metadata");

console.log("CMS visible FAQ schema smoke checks passed.");
