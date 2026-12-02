#!/usr/bin/env node
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";

const read = (path) => readFileSync(path, "utf8");
const sitemap = read("app/sitemap.ts");
const buyerDemandPage = read("app/buyer-demands/page.tsx");
const toolsPage = read("app/tools/page.tsx");
const plantMarketPage = read("app/plant-market/page.tsx");
const robots = read("app/robots.ts");
const layout = read("app/layout.tsx");
const marketplaceProduct = read("app/marketplace/[productId]/page.tsx");
const plantProduct = read("app/plant-market/[slug]/page.tsx");
const blogArticle = read("app/blog/[slug]/page.tsx");
const jobSeo = read("lib/jobs/seo.ts");
const jobPage = read("app/jobs/[slug]/page.tsx");
const ci = read(".github/workflows/ci.yml");
const pkg = JSON.parse(read("package.json"));

const protectedRoutes = [
  "marketplace", "sell-harvest", "buyer-demands", "tools", "farms",
  "plant-market", "jobs", "transport", "blog",
];
for (const route of protectedRoutes) {
  assert.ok(existsSync(`app/${route}/page.tsx`), `Protected route /${route} must remain present`);
}

// Sitemap coverage: every database-backed collection, including crop health,
// must use the shared range pagination instead of PostgREST's default row cap.
assert.match(sitemap, /async function fetchAllSitemapRows/);
assert.match(sitemap, /SITEMAP_PAGE_SIZE = 1000/);
assert.match(sitemap, /from\("crop_health_feed"\)[\s\S]*?\.order\("slug", \{ ascending: true \}\)[\s\S]*?\.range\(from, to\)/,
  "Crop-health sitemap must be deterministically paginated");
assert.doesNotMatch(sitemap.match(/from\("crop_health_feed"\)[\s\S]*?;\n\s*\}/)?.[0] ?? "", /\.limit\(1000\)/,
  "Crop-health sitemap must not silently truncate at 1,000 rows");
assert.match(sitemap, /Promise\.allSettled/);
assert.ok(sitemap.includes("Sitemap section ${name} unavailable"),
  "Optional sitemap section failures must be observable in logs");

// Private My Farm workspace remains reachable in navigation but not indexable.
const farmPage = read("app/farms/page.tsx");
assert.match(farmPage, /index:\s*false/);
assert.match(robots, /"\/farms"/);

// Marketplace Offer schema already guards invalid prices; Plant Market must do so too.
assert.match(marketplaceProduct, /hasRealPrice\s*=.*Number\.isFinite\(Number\(product\.price\)\)/);
assert.match(marketplaceProduct, /priceCurrency:\s*"BDT"/);
assert.match(plantProduct, /hasValidOfferPrice\s*=\s*numericPrice !== null && Number\.isFinite\(numericPrice\) && numericPrice >= 0/);
assert.match(plantProduct, /offers:\s*hasValidOfferPrice\s*\?/,
  "Plant Market must omit Offer when the source price is null, invalid or negative");
assert.match(plantProduct, /priceCurrency:"BDT",price:numericPrice/);
assert.match(plantProduct, /availability:Number\(product\.stock\)>0\?/);

// Buyer Demands must retain crawlable server-rendered explanatory content without exposing live/private RFQs.
assert.ok(buyerDemandPage.includes("ক্রেতার চাহিদা বোর্ড সম্পর্কে সাধারণ প্রশ্ন"), "Buyer Demands must render its visible FAQ heading");
assert.match(buyerDemandPage, /"@type": "FAQPage"/, "Buyer Demands must publish FAQPage structured data for its visible FAQ");
assert.match(buyerDemandPage, /acceptedAnswer: \{[\s\S]*?"@type": "Answer"/, "Buyer Demands FAQ schema must include answers");
assert.match(buyerDemandPage, /JSON\.stringify\(buyerDemandFaqJsonLd\)\.replace\(\/</, "Buyer Demands FAQ JSON-LD must escape HTML-sensitive characters");
assert.match(buyerDemandPage, /কৃষক কীভাবে নিজের প্রস্তাব পাঠাবেন/);
assert.match(buyerDemandPage, /ক্রেতার ফোন নম্বর কি সবার জন্য দেখা যায়/);
assert.ok(buyerDemandPage.includes('canonical: "/buyer-demands"'), "Buyer Demands must declare its self-canonical URL");
assert.doesNotMatch(buyerDemandPage, /robots:\\s*\\{[^}]*index:\\s*false/);

// Breadcrumbs must carry both a visible label and a canonical item URL.
for (const [name, source, labels] of [
  ["Tools", toolsPage, ["AGRIVA", "কৃষি টুলস"]],
  ["Plant Market", plantMarketPage, ["AGRIVA", "Plant Market"]],
]) {
  assert.match(source, /"@type": "BreadcrumbList"/, name + " must emit BreadcrumbList");
  assert.ok(source.includes("position: 1, name:") || source.includes("position: 1,\n    name:"), name + " first breadcrumb needs a name");
  assert.ok(source.includes("position: 2, name:") || source.includes("position: 2,\n    name:"), name + " second breadcrumb needs a name");
  assert.ok(source.includes("item: siteUrl +") || source.includes("item: base"), name + " breadcrumb items need canonical URLs");
  for (const label of labels) assert.ok(source.includes(label), name + " breadcrumb must name " + label);
}

// Schema coverage and safe JSON-LD serialization contracts.
for (const [name, source, required] of [
  ["root layout", layout, ['"@type": "Organization"', '"@type": "WebSite"', 'replace(/</g, "\\\\u003c")']],
  ["Marketplace product", marketplaceProduct, ['"@type": "Product"', '"@type": "BreadcrumbList"', 'JSON.stringify(jsonLd).replace(/</']],
  ["Plant Market product", plantProduct, ['"@type":"Product"', '"@type":"BreadcrumbList"', 'JSON.stringify(schema).replace(/</']],
  ["blog article", blogArticle, ['"@type": "Article"', '"@type": "BreadcrumbList"', 'replace(/</g', '>AGRIVA</span>']],
  ["job detail", jobPage, ['buildJobPostingJsonLd', 'buildJobBreadcrumbJsonLd', 'safeJsonLd']],
  ["job schema helper", jobSeo, ['"@type": "JobPosting"', '"@type": "BreadcrumbList"', 'function safeJsonLd']],
]) {
  for (const fragment of required) {
    assert.ok(source.includes(fragment), `${name} must retain schema/serialization contract: ${fragment}`);
  }
}
assert.match(jobSeo, /JSON\.stringify\(value\)\.replace\(\/</,
  "Job schema serializer must escape HTML-sensitive less-than characters");

// Exercise the same JSON serialization safety contract used by the pages.
const serialized = JSON.stringify({ name: "</script><script>alert(1)</script>" }).replace(/</g, "\\u003c");
assert.doesNotMatch(serialized, /</, "Serialized JSON-LD must not contain raw less-than characters");
assert.equal(JSON.parse(serialized).name, "</script><script>alert(1)</script>",
  "Escaped JSON-LD must remain valid JSON and preserve the original text");
for (const [name, source] of [
  ["app/layout.tsx", layout],
  ["app/marketplace/[productId]/page.tsx", marketplaceProduct],
  ["app/plant-market/[slug]/page.tsx", plantProduct],
  ["app/blog/[slug]/page.tsx", blogArticle],
  ["lib/jobs/seo.ts", jobSeo],
]) {
  const result = ts.transpileModule(source, {
    fileName: name,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    reportDiagnostics: true,
  });
  assert.equal(result.diagnostics?.length || 0, 0, `${name} must parse`);
}

assert.equal(pkg.scripts["test:seo-p0-p1-validation"], "node scripts/smoke-seo-p0-p1-validation.mjs");
assert.ok(ci.includes("test:seo-p0-p1-validation"), "CI must run P0/P1 SEO and schema validation");
console.log("SEO P0/P1 sitemap, protected-route, Product/Offer, JSON-LD safety and schema contracts passed.");
