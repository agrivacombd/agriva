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

const qualitySource = readFileSync(new URL("../lib/seo/landing-page-quality.ts", import.meta.url), "utf8");
const qualityCompiled = ts.transpileModule(qualitySource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const quality = await import("data:text/javascript;base64," + Buffer.from(qualityCompiled).toString("base64"));
const longBody = [
  "## পরিচিতি",
  "এই কৃষি গাইডে বাংলাদেশের কৃষকদের জন্য বীজ নির্বাচন, জমির প্রস্তুতি, পরিচর্যা, সেচ, সার ব্যবস্থাপনা এবং ফসল সংগ্রহের ব্যবহারিক পরামর্শ দেওয়া হয়েছে। স্থানীয় মাটি, মৌসুম, জাত এবং আবহাওয়ার পার্থক্য বুঝে সিদ্ধান্ত নেওয়া জরুরি।",
  "## করণীয়",
  "চাষ শুরু করার আগে বীজের উৎস ও জাত যাচাই করুন। জমির অবস্থা অনুযায়ী স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন। প্রয়োজনীয় তথ্য নথিভুক্ত রাখুন এবং ফলাফল দেখে পরবর্তী মৌসুমের পরিকল্পনা করুন। নিয়মিত পর্যবেক্ষণ করলে রোগবালাই ও পানির অপচয় কমাতে সহায়তা পাওয়া যায়।",
  "[BRRI তথ্যসূত্র](https://brri.gov.bd/) এবং [AGRIVA বীজের তালিকা](/marketplace/category/seeds) দেখুন।",
].join("\n");
const qualityInput = {
  title: "কালো ধানের বীজ নির্বাচন ও চাষের গাইড",
  slug: "black-rice-seed-guide",
  meta_title: "কালো ধানের বীজ নির্বাচন ও চাষের গাইড | AGRIVA",
  meta_description: "বাংলাদেশে কালো ধানের বীজ নির্বাচন, জাত যাচাই, জমি প্রস্তুতি, পরিচর্যা ও ফসল সংগ্রহের ব্যবহারিক নির্দেশনা এবং নির্ভরযোগ্য তথ্যসূত্র পড়ুন।",
  hero_description: "কালো ধানের বীজ কেনার আগে জাত, উৎস ও এলাকার উপযোগিতা যাচাই করুন। এই গাইডে প্রয়োজনীয় ধাপগুলো সহজভাবে দেওয়া হয়েছে।",
  body_markdown: longBody,
};
assert.equal(quality.landingPageReadyForReview(qualityInput), true);
assert.equal(quality.landingPageReadyForReview({ ...qualityInput, body_markdown: longBody.replace("[BRRI তথ্যসূত্র](https://brri.gov.bd/)", "BRRI") }), false);
assert.equal(quality.landingPageReadyForReview({ ...qualityInput, noindex: true, meta_title: "", meta_description: "", hero_description: "", body_markdown: "শুধু ত্রিশ শব্দের মতো সংক্ষিপ্ত লেখা দিয়ে noindex draft-ও পরীক্ষা করা যায় এবং প্রয়োজনীয় তথ্য এখানে রাখা হয়েছে। ব্যবহারকারী যেন সহজে পরবর্তী পদক্ষেপ বুঝতে পারেন সেটিও অত্যন্ত গুরুত্বপূর্ণ। প্রয়োজনে সহায়তা নিন।" }), true);
const adminApi = readFileSync(new URL("../app/api/admin/seo-pages/route.ts", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/landing/[slug]/page.tsx", import.meta.url), "utf8");\nconst framePage = readFileSync(new URL("../app/photo-frame-maker/[slug]/page.tsx", import.meta.url), "utf8");
const normalizedSources = seo.normalizeLandingSources([
  { label: "BRRI", url: "https://brri.gov.bd/" },
  { label: "Unsafe", url: "javascript:alert(1)" },
  { label: "", url: "https://example.com/" },
]);
assert.equal(normalizedSources.length, 1);
assert.deepEqual(seo.normalizeRelatedLandingUrls(["/marketplace", "//evil.example", "javascript:alert(1)", "/account?secret=1"]), ["/marketplace"]);
const extendedSchema = seo.buildLandingPageStructuredData({
  slug: "black-rice-seed-guide",
  title: "কালো ধানের গাইড",
  pageType: "guide",
  locale: "bn-BD",
  primaryKeyword: "কালো ধানের বীজ",
  authorName: "Test Author",
  sourceLinks: normalizedSources,
});
assert.equal(extendedSchema["@graph"].filter((item) => item["@type"] === "Article").length, 1);
assert.equal(extendedSchema["@graph"].find((item) => item["@type"] === "Article").author.name, "Test Author");
assert.equal(extendedSchema["@graph"].find((item) => item["@type"] === "Article").citation.length, 1);
const seoMigration = readFileSync(new URL("../supabase/migrations/20261202140000_expand_seo_landing_page_editorial_metadata.sql", import.meta.url), "utf8");
assert.match(seoMigration, /page_type/);
assert.match(seoMigration, /search_intent/);
assert.match(seoMigration, /source_links/);
assert.match(seoMigration, /GRANT SELECT/);
const seoAdminUi = readFileSync(new URL("../app/admin/seo-pages/seo-pages-client.tsx", import.meta.url), "utf8");
assert.match(seoAdminUi, /Page type/);
assert.match(seoAdminUi, /Search intent/);
assert.match(seoAdminUi, /তথ্যসূত্র/);
assert.match(seoAdminUi, /author_name/);
assert.match(adminApi, /secondary_keywords/);
assert.match(adminApi, /source_links/);
assert.match(adminApi, /related_urls/);
assert.match(adminApi, /author_name/);
assert.match(page, /source_links/);
assert.match(page, /hero_image_url/);
assert.match(page, /reviewer_name/);
assert.match(page, /content_reviewed_at/);
const workflow = readFileSync(new URL("../app/api/admin/seo-pages/workflow/route.ts", import.meta.url), "utf8");
assert.match(workflow, /getLandingPageQualityChecks/);
assert.match(workflow, /missingChecks/);
const cms = readFileSync(new URL("../app/admin/seo-pages/seo-pages-client.tsx", import.meta.url), "utf8");
assert.match(cms, /SEO \/ AEO Content Checklist/);
assert.match(cms, /qualityReady/);
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
assert.match(sitemap, /select\("slug,updated_at,canonical_url,page_type"\)/);
assert.ok(sitemap.includes("canonical.pathname === `/landing/${page.slug}`") && sitemap.includes("canonical.pathname === `/photo-frame-maker/${page.slug}`"), "only supported canonical landing paths may enter sitemap");
assert.match(adminApi, /isSafeLandingCanonical/);
assert.match(adminApi, /Canonical must use AGRIVA/);
assert.match(page, /resolveLandingCanonical/);
assert.match(framePage, /getCmsFramePage/);\nassert.match(framePage, /buildLandingPageStructuredData/);\nassert.match(framePage, /robots: \{ index: !cms\.noindex, follow: true \}/);\nassert.match(seoAdminUi, /Product landing \/ Frame detail/);
assert.match(page, /robots:\s*\{\s*index:\s*!page\.noindex,\s*follow:\s*true/);
assert.match(page, /isSafeLandingCtaUrl/);
assert.match(page, /Breadcrumb/);
assert.match(page, /safeJsonLd/);
assert.match(page, /reviewed_at/);
assert.match(page, /datePublished: page\.published_at/);
assert.match(page, /dateModified: page\.updated_at/);
assert.match(page, /function InlineMarkdown/);
assert.match(page, /target="_blank" rel="noopener noreferrer"/, "external citations must open safely");
console.log("Landing page canonical, CTA, FAQ and structured-data safety checks passed.");
