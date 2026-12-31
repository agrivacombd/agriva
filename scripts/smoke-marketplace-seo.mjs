#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const product = readFileSync("app/marketplace/[productId]/page.tsx", "utf8");
const marketplace = readFileSync("app/marketplace/page.tsx", "utf8");
const category = readFileSync("app/marketplace/category/[categorySlug]/page.tsx", "utf8");
const subcategory = readFileSync("app/marketplace/category/[categorySlug]/[subcategorySlug]/page.tsx", "utf8");
const taxonomy = readFileSync("lib/marketplace/taxonomy.ts", "utf8");
const sitemap = readFileSync("app/sitemap.ts", "utf8");
const indexability = readFileSync("lib/marketplace/indexability.ts", "utf8");
const robots = readFileSync("app/robots.ts", "utf8");
const searchLayout = readFileSync("app/search/layout.tsx", "utf8");
const rootLayout = readFileSync("app/layout.tsx", "utf8");
const proxy = readFileSync("proxy.ts", "utf8");
const englishLayout = readFileSync("app/en/layout.tsx", "utf8");
const siteChrome = readFileSync("components/site/SiteChrome.tsx", "utf8");

assert.match(product, /export async function generateMetadata/, "Product page needs unique metadata");
assert.match(product, /alternates:\s*\{\s*canonical:\s*`\/marketplace\/\$\{product\.slug\}`\s*\}/, "Product page needs a slug-based canonical");
assert.match(product, /permanentRedirect\(`\/marketplace\/\$\{product\.slug\}`\)/, "Product ID and legacy slug aliases must permanently redirect to the canonical slug URL");
assert.match(product, /"@type": "Product"/, "Product detail needs Product structured data");
assert.match(product, /priceCurrency: "BDT"/, "Offer schema must use BDT");
assert.match(product, /product\.image_url/, "Product image should be exposed in the page and metadata");
assert.match(product, /\.eq\("status", "active"\)/, "Product detail must only return active products");
// The products table has a legacy moderation_status column, but it is not the public publication gate.
assert.doesNotMatch(product, /moderation_status/, "Product detail visibility must follow status='active', not legacy moderation metadata");

for (const [label, source] of [["marketplace", marketplace], ["category", category], ["subcategory", subcategory]]) {
  assert.match(source, /\.eq\("status", "active"\)/, `${label} must only list active products`);
  assert.doesNotMatch(source, /moderation_status/, `${label} must use status='active' as the public publication gate, not legacy moderation metadata`);
}
assert.match(sitemap, /from\("products"\)\.select\("slug,updated_at,image_url,image_urls,category,category_slug,subcategory_slug"\)\.eq\("status", "active"\)/, "Product sitemap must use the deployed products schema, include image URLs and exclude non-active products");
assert.match(sitemap, /images: \[\.\.\.new Set\(/, "Product image URLs should be included in the image sitemap");
assert.match(sitemap, /from\("green_exchange_listings"\)\.select\("slug,updated_at"\)\.eq\("status", "active"\)\.eq\("moderation_status", "approved"\)/, "Green Exchange sitemap must only expose approved active listings");
assert.match(indexability, /\.eq\("status", "active"\)/, "Category indexability must use public active inventory");
assert.match(indexability, /\.eq\("marketplace_channel", "marketplace"\)/, "Category indexability must exclude products outside the Marketplace channel");
assert.match(indexability, /\.is\("deleted_at", null\)/, "Category indexability must exclude soft-deleted products");
assert.match(indexability, /const INDEXABILITY_PAGE_SIZE = 1000/, "Category indexability must use bounded database pages");
assert.ok(indexability.includes('.order("id", { ascending: true })') && indexability.includes(".range(offset, offset + INDEXABILITY_PAGE_SIZE - 1)"), "Category indexability must paginate deterministically without a hard result cap");
assert.match(indexability, /if \(data\.length < INDEXABILITY_PAGE_SIZE\) return products/, "Category indexability must fetch every page before deciding whether a category is empty");
assert.match(category, /hasProducts === false/, "Category pages should noindex only when inventory is confirmed empty");
assert.doesNotMatch(category, /hasProducts !== true/, "Category pages must remain indexable when inventory lookup temporarily fails");
assert.match(subcategory, /hasProducts === false/, "Subcategory pages should noindex only when inventory is confirmed empty");
assert.doesNotMatch(subcategory, /hasProducts !== true/, "Subcategory pages must remain indexable when inventory lookup temporarily fails");
assert.doesNotMatch(indexability, /\.limit\(5000\)/, "Category indexability must not silently ignore inventory after 5,000 rows");
assert.doesNotMatch(indexability, /moderation_status/, "Category indexability must use status='active' as the public publication gate, not legacy moderation metadata");

assert.doesNotMatch(sitemap, /lastModified:\s*now/, "Static sitemap entries must not pretend to have changed on every request");

assert.match(sitemap, /const SITEMAP_PAGE_SIZE = 1000/, "Sitemap database reads must use bounded pages");
assert.match(sitemap, /async function fetchAllSitemapRows/, "Sitemap queries must fetch every page instead of silently truncating results");
assert.match(sitemap, /from\("crop_health_feed"\)[\s\S]*?\.not\("published_at", "is", null\)[\s\S]*?\.range\(from, to\)/, "Published crop health feed sitemap URLs must be paginated and exclude unpublished rows");
assert.doesNotMatch(sitemap, /crop_health_feed[\s\S]*?\.limit\(1000\)/, "Crop health feed sitemap must not silently cap URLs at 1,000");
assert.match(sitemap, /export const dynamic = "force-dynamic"/, "Sitemap route must run at request time rather than fetching Supabase during static build");
assert.match(sitemap, /offset \+= SITEMAP_PAGE_SIZE/, "Sitemap pagination must advance until the final partial page");
assert.match(sitemap, /if \(error\) throw new Error\(`Sitemap query failed:/, "Sitemap query failures must not silently publish incomplete URL sets");
assert.match(sitemap, /\.order\("slug", \{ ascending: true \}\)\.range\(from, to\)/, "Sitemap pagination must use deterministic ordering");
assert.doesNotMatch(sitemap, /\.limit\((?:5000|2000)\)/, "Sitemap queries must not retain the previous hard result caps");

assert.match(sitemap, /\.\.\.\(product\.updated_at \? \{ lastModified: new Date\(product\.updated_at\) \} : \{\}\)/, "Product sitemap lastModified must reflect the real updated_at value only");
assert.match(sitemap, /\.\.\.\(job\.updated_at \? \{ lastModified: new Date\(job\.updated_at\) \} : \{\}\)/, "Job sitemap lastModified must reflect the real updated_at value only");

assert.match(searchLayout, /index:\s*false/, "Internal search results must be noindex");
assert.match(searchLayout, /follow:\s*true/, "Internal search links should remain crawlable");
assert.doesNotMatch(robots, /"\/search"/, "Robots must allow crawlers to read the search page noindex directive");
assert.ok(robots.includes('userAgent: "OAI-SearchBot"') && robots.includes('userAgent: "*"'), "Robots must define dedicated AI and general crawler rules");
assert.ok(robots.includes('userAgent: "OAI-SearchBot",\n        allow: ["/"],\n        disallow:'), "OAI-SearchBot must retain a dedicated private-route exclusion list");
assert.ok(robots.includes('"/dashboard/"') && robots.includes('"/garden"'), "AI crawler exclusions must retain the private dashboard and garden routes");

assert.match(rootLayout, /const requestHeaders = await headers\(\)/, "Root layout must read locale from request headers");
assert.match(rootLayout, /<html lang=\{locale\}[^>]*>/, "Document language must be server-rendered for each locale");
assert.match(proxy, /request\.headers\.set\("x-agriva-locale", locale\)/, "Next.js proxy must pass the route locale to the root layout");
assert.match(proxy, /request\.nextUrl\.pathname === "\/en" \|\| request\.nextUrl\.pathname\.startsWith\("\/en\/"\)/, "Next.js proxy must identify English routes");
assert.match(siteChrome, /document\.documentElement\.lang = english \? "en" : "bn"/, "Client-side route transitions must keep document language in sync");
assert.match(englishLayout, /twitter:\s*\{[\s\S]*title: "AGRIVA \| Digital Agriculture Platform"/, "English routes must not inherit Bangla Twitter metadata");


// Shared root Open Graph metadata must not force every route to advertise the homepage URL.
assert.match(rootLayout, /openGraph:\s*\{[\s\S]*siteName: "AGRIVA"/, "Root layout should keep shared Open Graph defaults");
const sharedOgBlock = rootLayout.split("  openGraph: {")[1]?.split(String.fromCharCode(10) + "  twitter: {")[0] || "";
assert.ok(sharedOgBlock, "Shared OG defaults must be present");
assert.doesNotMatch(sharedOgBlock, /^ {4}url:/m, "Root Open Graph URL must not be inherited as homepage URL on every route");
// Nested image.url is valid metadata and must not be mistaken for openGraph.url.

// Explicit Bangla-English equivalents must publish reciprocal, self-referencing hreflang metadata.
const banglaHome = readFileSync("app/page.tsx", "utf8");
const englishHome = readFileSync("app/en/page.tsx", "utf8");
const banglaCalculators = readFileSync("app/agriculture-calculators/page.tsx", "utf8");
const englishCalculators = readFileSync("app/en/agriculture-calculators/page.tsx", "utf8");
for (const [label, source, self, alternate] of [
  ["Bangla homepage", banglaHome, "/", "/en"],
  ["English homepage", englishHome, "/en", "/"],
  ["Bangla calculator directory", banglaCalculators, "/agriculture-calculators", "/en/agriculture-calculators"],
  ["English calculator directory", englishCalculators, "/en/agriculture-calculators", "/agriculture-calculators"],
]) {
  assert.ok(source.includes("canonical: `" + self + "`") || source.includes('canonical: "' + self + '"'), `${label} must declare its self canonical`);
  assert.match(source, /languages:\s*\{/, `${label} must declare language alternates`);
  assert.ok(source.includes(alternate), `${label} must reference its paired locale route`);
}


const cmsBlogArticle = readFileSync("app/blog/[slug]/page.tsx", "utf8");
const staticBlogArticle = readFileSync("app/articles/[slug]/page.tsx", "utf8");
const jobSeo = readFileSync("lib/jobs/seo.ts", "utf8");

assert.match(cmsBlogArticle, /"@type"\s*:\s*"Article"/, "CMS blog detail must publish Article structured data");
assert.match(cmsBlogArticle, /"@type"\s*:\s*"BreadcrumbList"/, "CMS blog detail must publish BreadcrumbList structured data");
assert.match(cmsBlogArticle, /datePublished:\s*[A-Za-z_$][\w$]*\.created_at/, "CMS article publication date must use the actual created_at value");
assert.match(cmsBlogArticle, /dateModified:\s*([A-Za-z_$][\w$]*)\.updated_at\s*\|\|\s*\1\.created_at/, "CMS article modification date must use the actual updated_at value with a created_at fallback");
assert.match(cmsBlogArticle, /(?:JSON\.stringify|encodeJson)\(breadcrumbJsonLd\)/, "CMS breadcrumb data must be emitted as JSON-LD");
assert.match(staticBlogArticle, /"@type": "Article"/, "Static blog detail must retain Article structured data");
assert.match(staticBlogArticle, /"@type": "BreadcrumbList"/, "Static blog detail must retain BreadcrumbList structured data");
assert.match(staticBlogArticle, /canonical: `\/articles\/\$\{article\.slug\}`/, "Static article metadata canonical must match its actual /articles route");
assert.match(staticBlogArticle, /const articleUrl = `\$\{siteUrl\}\/articles\/\$\{article\.slug\}`/, "Static Article JSON-LD URL must match the actual /articles route");
assert.match(staticBlogArticle, /author: \{ "@id": `\$\{siteUrl\}\/\#organization` \}/, "Static article author must reference the site-wide Organization entity");
assert.match(staticBlogArticle, /publisher: \{ "@id": `\$\{siteUrl\}\/\#organization` \}/, "Static article publisher must reference the site-wide Organization entity");
assert.match(staticBlogArticle, /item: `\$\{siteUrl\}\/articles`/, "Static article breadcrumb must link to its actual article index route");
assert.match(jobSeo, /"@type": "JobPosting"/, "Job detail schema helper must retain JobPosting structured data");
assert.match(product, /"@type": "Product"/, "Product detail must retain Product structured data");
assert.match(product, /offers:\s*\{/, "Product offers must remain conditionally generated from real listing data");


const aiPage = readFileSync("app/ai/page.tsx", "utf8");
const weatherPage = readFileSync("app/weather/page.tsx", "utf8");
const cvBuilder = readFileSync("app/jobs/cv-builder/page.tsx", "utf8");
const englishCropCalendar = readFileSync("app/en/crop-calendar/page.tsx", "utf8");
const englishFertilizer = readFileSync("app/en/fertilizer-calculator/page.tsx", "utf8");
const englishSeedRate = readFileSync("app/en/seed-rate-calculator/page.tsx", "utf8");
const banglaFertilizer = readFileSync("app/fertilizer-calculator/page.tsx", "utf8");
const banglaSeedRate = readFileSync("app/seed-rate-calculator/page.tsx", "utf8");

for (const [label, source, marker] of [
  ["AI guide", aiPage, "উত্তর ব্যবহারে সতর্কতা"],
  ["Weather guide", weatherPage, "তথ্যের সীমাবদ্ধতা"],
  ["English crop calendar guide", englishCropCalendar, "How to plan farm work with a crop calendar"],
  ["English fertilizer guide", englishFertilizer, "How to estimate fertilizer quantity"],
  ["English seed rate guide", englishSeedRate, "How to estimate seed requirements"],
  ["Bangla fertilizer guide", banglaFertilizer, "সারের পরিমাণ কীভাবে হিসাব করবেন?"],
  ["Bangla seed rate guide", banglaSeedRate, "বীজের প্রয়োজনীয় পরিমাণ কীভাবে হিসাব করবেন?"],
]) {
  assert.ok(source.includes(marker), `${label} must include useful server-rendered explanatory content`);
}
assert.equal((cvBuilder.match(/<h1\b/g) || []).length, 1, "CV Builder must have one page-level H1; preview name is a subordinate heading");
assert.match(marketplace, /title: "কৃষি পণ্য, বীজ ও সার"/, "Marketplace page metadata title must not repeat the brand suffix from the root template");
assert.doesNotMatch(cmsBlogArticle, /সমন্বিত বালাই ব্যবস্থাপনা: পর্যবেক্ষণ থেকে সিদ্ধান্ত/, "Integrated pest management article title must stay concise");

// P1: subcategory landing pages must reuse curated taxonomy copy and strengthen contextual discovery.
assert.ok(subcategory.includes("const description = editorialGuide?.metaDescription || subcategory.description"), "Subcategory metadata must use the reviewed guide description when available, with curated taxonomy fallback");
assert.ok(subcategory.includes("description: editorialGuide?.metaDescription || subcategory.description"), "CollectionPage JSON-LD must use the same reviewed description as metadata");
assert.ok(subcategory.includes('"@type": "ItemList"') && subcategory.includes('mainEntity: { "@id": `${pageUrl}#product-list` }'), "Subcategory CollectionPage must link to its product ItemList");
assert.ok(subcategory.includes('editorialGuide.faqs.map') && subcategory.includes("MarketplaceEditorialGuideSection"), "Subcategory pages must publish the visible buyer FAQ in structured data");
assert.ok(subcategory.includes("{editorialGuide && <MarketplaceEditorialGuideSection guide={editorialGuide} />}"), "Subcategory buyer guides and FAQs must render visibly, not only in JSON-LD");
assert.ok(subcategory.includes("relatedSubcategories = category.subcategories.filter"), "Sibling links must be derived from the shared category taxonomy");
assert.ok(subcategory.includes("aria-label=\"সম্পর্কিত সাব-ক্যাটাগরি\""), "Sibling navigation must have an accessible label");
assert.ok(subcategory.includes("item.slug"), "Sibling links must use canonical taxonomy paths");
assert.ok(subcategory.includes("robots: { index: false, follow: true }"), "Empty subcategories must stay noindex but crawlable");
assert.ok(taxonomy.includes('"premium-food-grains/premium-rice"'), "Premium rice subcategory must have its own editorial guide to avoid thin content");
assert.ok(taxonomy.includes("খাওয়ার জন্য প্রিমিয়াম চাল কেনার আগে যা যাচাই করবেন"), "Premium rice guide must have a clear buyer-focused heading");
assert.ok(taxonomy.includes('href: "/marketplace/agriva-black-rice-kalo-chala-1-keji"'), "Premium rice guide must link to the edible black rice listing");
assert.ok(taxonomy.includes('href: "/marketplace/black-rice-seeds"'), "Premium rice guide must distinguish and link the separate black rice seed listing");
assert.ok(taxonomy.includes("খাওয়ার কালো চাল ও কালো ধানের বীজ এক পণ্য নয়"), "Premium rice guide must clearly distinguish food rice from planting seed");
console.log("Marketplace SEO and locale language regression checks passed.");
