import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../lib/seo/landing-page.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const seo = await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));

const canonical = seo.resolveLandingCanonical("black-rice-guide", null);
assert.equal(canonical, "https://agriva.com.bd/landing/black-rice-guide");
assert.equal(
  seo.resolveLandingCanonical("black-rice-guide", "https://evil.example/phishing"),
  canonical,
  "off-site CMS canonical must fall back to AGRIVA's own canonical URL",
);
assert.equal(
  seo.resolveLandingCanonical("black-rice-guide", "https://agriva.com.bd/guides/black-rice"),
  "https://agriva.com.bd/guides/black-rice",
);
assert.equal(
  seo.resolveLandingCanonical("black-rice-guide", "/guides/black-rice?utm_source=spam"),
  canonical,
  "canonical URLs must not carry tracking query parameters",
);
assert.equal(
  seo.resolveLandingCanonical("black-rice-guide", "javascript:alert(1)"),
  canonical,
  "unsafe canonical protocols must be rejected",
);

assert.equal(seo.isSafeLandingCanonical("https://evil.example/landing", "https://agriva.com.bd"), false);
assert.equal(seo.isSafeLandingCanonical("/guides/black-rice", "https://agriva.com.bd"), true);
assert.equal(seo.isSafeLandingCtaUrl("/marketplace"), true);
assert.equal(seo.isSafeLandingCtaUrl("https://agriva.com.bd/contact"), true);
assert.equal(seo.isSafeLandingCtaUrl("//evil.example/path"), false);
assert.equal(seo.isSafeLandingCtaUrl("javascript:alert(1)"), false);
assert.equal(seo.isSafeLandingCtaUrl("http://evil.example"), false);

const faq = seo.normalizeLandingFaq([
  { question: "দাম কত?", answer: "বিক্রেতার বর্তমান মূল্য দেখুন।" },
  { question: "", answer: "প্রশ্ন নেই" },
  { question: "অসম্পূর্ণ", answer: " " },
  null,
]);
assert.equal(faq.length, 1, "only complete visible FAQ entries may enter structured data");

const graph = seo.buildLandingPageStructuredData({
  slug: "black-rice-guide",
  title: "কালো ধানের গাইড",
  metaDescription: "কালো ধানের বীজ ও চাষের তথ্য",
  faq,
});
assert.equal(graph["@context"], "https://schema.org");
assert.equal(graph["@graph"].filter((item) => item["@type"] === "WebPage").length, 1);
assert.equal(graph["@graph"].filter((item) => item["@type"] === "BreadcrumbList").length, 1);
assert.equal(graph["@graph"].filter((item) => item["@type"] === "FAQPage").length, 1);
assert.equal(graph["@graph"].find((item) => item["@type"] === "WebPage").url, canonical);
assert.equal(graph["@graph"].find((item) => item["@type"] === "FAQPage").mainEntity.length, 1);

const adminApi = readFileSync(new URL("../app/api/admin/seo-pages/route.ts", import.meta.url), "utf8");
assert.match(adminApi, /isSafeLandingCanonical/);
assert.match(adminApi, /Canonical must use AGRIVA/);
const page = readFileSync(new URL("../app/landing/[slug]/page.tsx", import.meta.url), "utf8");
assert.match(page, /resolveLandingCanonical/);
assert.match(page, /robots:\s*\{\s*index:\s*!page\.noindex,\s*follow:\s*true/);
assert.match(page, /isSafeLandingCtaUrl/);
assert.match(page, /Breadcrumb/);
assert.match(page, /safeJsonLd/);
assert.match(page, /function InlineMarkdown/);
assert.match(page, /target="_blank" rel="noopener noreferrer"/, "external citations must open safely");
console.log("Landing page canonical, CTA, FAQ and structured-data safety checks passed.");
