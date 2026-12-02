import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/editorial-policy/page.tsx", "utf8");
const blog = readFileSync("app/blog/page.tsx", "utf8");
const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const sitemap = readFileSync("app/sitemap.ts", "utf8");

assert.match(page, /title: "সম্পাদকীয় নীতি ও তথ্য যাচাই \| AGRIVA"/);
assert.match(page, /alternates: \{ canonical: "\/editorial-policy" \}/);
assert.match(page, /robots: \{ index: true, follow: true \}/);
assert.match(page, /"@type": "WebPage"/);
assert.match(page, /"@type": "BreadcrumbList"/);
assert.match(page, /JSON\.stringify\(jsonLd\)\.replace\(\/</);
assert.match(page, /বিশ্বস্ত ও প্রাসঙ্গিক উৎসকে অগ্রাধিকার/);
assert.match(page, /তথ্য, পরামর্শ ও মতামত আলাদা রাখা/);
assert.match(page, /স্থানীয় পার্থক্য ও সীমাবদ্ধতা স্পষ্ট করা/);
assert.match(page, /লেখক ও পর্যালোচকের পরিচয়ে স্বচ্ছতা/);
assert.match(page, /AI সহায়তা ও মানব যাচাই/);
assert.match(page, /সংশোধন ও পাঠকের প্রতিক্রিয়া/);
assert.match(page, /নির্দিষ্ট বিশেষজ্ঞের পর্যালোচিত বলে দাবি করছে না/);
assert.match(page, /href="\/contact-us"/);
assert.match(blog, /href="\/editorial-policy"/, "Blog readers must be able to discover the editorial policy");
assert.ok(sitemap.includes("${base}/editorial-policy"), "Editorial policy must be discoverable in the public sitemap");
assert.equal(packageJson.scripts["test:editorial-policy"], "node scripts/smoke-editorial-policy.mjs");

console.log("Editorial transparency, sourcing, correction and discovery checks passed.");
