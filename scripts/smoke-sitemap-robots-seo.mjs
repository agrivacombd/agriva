import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const sitemap = read("app/sitemap.ts");
const robots = read("app/robots.ts");
const article = read("app/blog/[slug]/page.tsx");
const ci = read(".github/workflows/ci.yml");
const pkg = JSON.parse(read("package.json"));
const photoFramePage = read("app/photo-frame-maker/page.tsx");
const photoFrameClient = read("components/creative-studio/CreativeStudioClient.tsx");
const photoFrameConfig = read("next.config.mjs");
const frameCategory = read("components/creative-studio/FrameCategoryLanding.tsx");
const trackedStudioLink = read("components/creative-studio/TrackedStudioLink.tsx");
const frameDetailPage = read("app/photo-frame-maker/[slug]/page.tsx");
const frameDetails = read("lib/creative-studio/frame-details.ts");
const extendedCategoryConfigs = read("components/creative-studio/extended-category-configs.ts");
const categoryPages = [
  "app/farmer-photo-frame/page.tsx",
  "app/plant-photo-frame/page.tsx",
  "app/harvest-photo-frame/page.tsx",
  "app/agriculture-identity-card/page.tsx",
  "app/gardening-photo-frame/page.tsx",
  "app/agriculture-student-photo-frame/page.tsx",
  "app/agri-entrepreneur-photo-frame/page.tsx",
  "app/nursery-photo-frame/page.tsx",
  "app/smart-farming-photo-frame/page.tsx",
].map(read);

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
for (const route of ["/blog", "/marketplace", "/plant-market", "/learn", "/crop-disease", "/photo-frame-maker", "/farmer-photo-frame", "/plant-photo-frame", "/harvest-photo-frame", "/agriculture-identity-card", "/gardening-photo-frame", "/agriculture-student-photo-frame", "/agri-entrepreneur-photo-frame", "/nursery-photo-frame", "/smart-farming-photo-frame"]) {
  assert.ok(robots.includes(route), "robots must explicitly allow public route " + route);
}
assert.ok(robots.includes('userAgent: "OAI-SearchBot"'));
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
for (const route of ["/photo-frame-maker", "/farmer-photo-frame", "/plant-photo-frame", "/harvest-photo-frame", "/agriculture-identity-card", "/gardening-photo-frame", "/agriculture-student-photo-frame", "/agri-entrepreneur-photo-frame", "/nursery-photo-frame", "/smart-farming-photo-frame", "/photo-frame-maker/proud-farmer-frame", "/photo-frame-maker/my-first-harvest-frame", "/photo-frame-maker/plant-lover-frame", "/photo-frame-maker/my-green-garden-frame"]) {
  assert.ok(sitemap.includes(route), "sitemap must include " + route);
}
assert.ok(sitemap.includes('url: `${base}/blog/${article.slug}`'),
  "published CMS article URLs must use the canonical blog route");

// Article page metadata and structured data must agree on the canonical URL.
assert.ok(article.includes('alternates: { canonical: `/blog/${article.slug}` }'));
assert.ok(article.includes('type: "article"') && article.includes('url: `/blog/${article.slug}`'));
assert.ok(article.includes('"@type": "Article"') && article.includes('"@type": "BreadcrumbList"'));
assert.ok(article.includes('eq("status", "published")') && article.includes('eq("content_type", "article")'));
assert.ok(article.includes('robots: { index: false, follow: false }'));

assert.ok(photoFrameConfig.includes('source: "/creative-studio"') && photoFrameConfig.includes('destination: "/photo-frame-maker"') && photoFrameConfig.includes("permanent: true"), "legacy Creative Studio URL must permanently redirect to Photo Frame Maker");
assert.ok(photoFramePage.includes("Free Agriculture Photo Frame Maker | AGRIVA"));
assert.ok(photoFramePage.includes("AGRIVA কৃষি ফটো ফ্রেম মেকার ব্যবহার করে"));
assert.ok(frameDetailPage.includes('export const dynamic = "force-dynamic"') && !frameDetailPage.includes("generateStaticParams") && frameDetailPage.includes("Create This Photo Frame"), "CMS-backed frame details must stay dynamic for publish/unpublish freshness");
assert.ok(frameDetails.includes("proud-farmer-frame") && frameDetails.includes("my-first-harvest-frame") && frameDetails.includes("plant-lover-frame") && frameDetails.includes("my-green-garden-frame"));
assert.ok(extendedCategoryConfigs.includes("gardeningConfig") && extendedCategoryConfigs.includes("studentConfig") && extendedCategoryConfigs.includes("entrepreneurConfig") && extendedCategoryConfigs.includes("nurseryConfig") && extendedCategoryConfigs.includes("smartFarmingConfig"));
assert.ok(photoFramePage.includes('"@type": "SoftwareApplication"') && photoFramePage.includes('"@type": "BreadcrumbList"'));
assert.ok(photoFramePage.includes("alternates: { canonical }"));
assert.ok(photoFrameClient.includes("Free Agriculture Photo Frame Maker – Create Your Own AGRIVA Photo Frame"));
assert.ok(photoFrameClient.includes("photo_frame_download") && photoFrameClient.includes("photo_frame_share") && photoFrameClient.includes("frame_select") && photoFrameClient.includes("photo_upload") && photoFrameClient.includes("faq_open"), "photo frame interactions must be instrumented");
assert.ok(photoFrameClient.includes("https://agriva.com.bd/photo-frame-maker"), "social sharing must use the canonical tool URL");
assert.ok(frameCategory.includes('"@type": "BreadcrumbList"') && frameCategory.includes("canonical"));
assert.ok(trackedStudioLink.includes("agriva_internal_navigation"), "internal AGRIVA links must be tracked");
assert.equal(pkg.scripts["test:sitemap-robots-seo"], "node scripts/smoke-sitemap-robots-seo.mjs");
assert.ok(ci.includes("test:sitemap-robots-seo"), "CI must execute the sitemap/robots SEO test");
compile(sitemap, "sitemap.ts");
compile(robots, "robots.ts");
compile(article, "blog-article.tsx");
compile(photoFramePage, "photo-frame-maker.tsx");
compile(photoFrameClient, "creative-studio-client.tsx");
compile(frameDetailPage, "photo-frame-detail.tsx");
compile(frameDetails, "frame-details.ts");
compile(extendedCategoryConfigs, "extended-category-configs.ts");
compile(frameCategory, "frame-category-landing.tsx");
compile(trackedStudioLink, "tracked-studio-link.tsx");
categoryPages.forEach((source, index) => compile(source, "photo-frame-category-" + index + ".tsx"));

console.log("Sitemap, robots, published CMS indexability, canonical metadata and schema regression checks passed.");
