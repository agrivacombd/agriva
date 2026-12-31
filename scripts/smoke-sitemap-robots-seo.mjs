import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const sitemap = read("app/sitemap.ts");
const robots = read("app/robots.ts");
const article = read("app/blog/[slug]/page.tsx");
const ci = read(".github/workflows/ci.yml");
const pkg = JSON.parse(read("package.json"));

const compile = (source, fileName) => {
  const result = ts.transpileModule(source, {
    fileName,
    compilerOptions: {
      jsx: ts.JsxEmit.Preserve,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
    reportDiagnostics: true,
  });
  assert.equal(result.diagnostics?.length || 0, 0, fileName + " must parse");
};

// Robots: keep public discovery available while excluding private/account surfaces.
for (const route of ["/admin/", "/seller/", "/plant-seller/", "/api/", "/auth/", "/orders", "/farms"]) {
  assert.ok(robots.includes(route), "robots must protect private route " + route);
}
for (const route of ["/blog", "/marketplace", "/plant-market", "/learn", "/crop-disease"]) {
  assert.ok(robots.includes(route), "robots must explicitly allow public route " + route);
}
assert.ok(robots.includes('userAgent: "OAI-SearchBot"'));
const wildcardRule = robots.slice(robots.indexOf('userAgent: "*"'));
const wildcardDisallow = wildcardRule.slice(wildcardRule.indexOf("disallow:"), wildcardRule.indexOf("],", wildcardRule.indexOf("disallow:")));
for (const route of ["/dashboard/", "/garden"]) {
  assert.ok(!wildcardDisallow.includes(`"${route}"`), "general crawlers must be able to read the noindex directive: " + route);
}
const oaiRule = robots.slice(robots.indexOf('userAgent: "OAI-SearchBot"'), robots.indexOf('userAgent: "*"'));
const oaiDisallow = oaiRule.slice(oaiRule.indexOf("disallow:"), oaiRule.indexOf("],", oaiRule.indexOf("disallow:")));
for (const route of ["/dashboard/", "/garden"]) {
  assert.ok(oaiDisallow.includes(`"${route}"`), "OAI-SearchBot must not crawl private account route: " + route);
}
const proxy = read("proxy.ts");
for (const crawler of ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "ClaudeBot"]) {
  assert.ok(proxy.includes(crawler), "homepage canonical exemption must include " + crawler);
}
assert.ok(robots.includes('sitemap: `${base}/sitemap.xml`'));

// Dynamic sitemap: only canonical, public, published records are discoverable.
assert.ok(sitemap.includes('eq("status", "published").eq("content_type", "article").is("deleted_at",null)'),
  "CMS sitemap must include only published, non-deleted articles");
assert.ok(sitemap.includes('eq("status", "published").eq("noindex", false)'),
  "SEO landing sitemap must exclude noindex pages");
assert.ok(sitemap.includes('eq("status", "active").eq("marketplace_channel", "marketplace").is("deleted_at", null)'),
  "Marketplace sitemap must exclude inactive, deleted and non-marketplace products");
assert.ok(sitemap.includes('eq("status", "active")') && sitemap.includes('plant_market_products'),
  "Plant Market sitemap must include active products only");
assert.ok(sitemap.includes('eq("status", "published")') && sitemap.includes("job_posts"),
  "Jobs sitemap must include published listings only");
assert.ok(sitemap.includes('eq("moderation_status", "approved")'),
  "Green Exchange sitemap must exclude unapproved listings");
assert.ok(sitemap.includes("SITEMAP_PAGE_SIZE = 1000") && sitemap.includes(".range(from, to)"),
  "large dynamic sections must be paginated");
assert.ok(sitemap.includes("Promise.allSettled") && sitemap.includes("Sitemap section"),
  "an unavailable optional table must not make the whole sitemap fail");
assert.ok(sitemap.includes('url: `${base}/blog/${article.slug}`'),
  "published CMS article URLs must use the canonical blog route");

// Article page metadata and structured data must agree on the canonical URL.
assert.ok(article.includes('alternates: { canonical: `/blog/${article.slug}` }'));
assert.ok(article.includes('type: "article"') && article.includes('url: `/blog/${article.slug}`'));
assert.ok(article.includes('"@type": "Article"') && article.includes('"@type": "BreadcrumbList"'));
assert.ok(article.includes('eq("status", "published")') && article.includes('eq("content_type", "article")'));
assert.ok(article.includes('robots: { index: false, follow: false }'));

assert.equal(pkg.scripts["test:sitemap-robots-seo"], "node scripts/smoke-sitemap-robots-seo.mjs");
assert.ok(ci.includes("test:sitemap-robots-seo"), "CI must execute the sitemap/robots SEO test");
compile(sitemap, "sitemap.ts");
compile(robots, "robots.ts");
compile(article, "blog-article.tsx");

console.log("Sitemap, robots, published CMS indexability, canonical metadata and schema regression checks passed.");
