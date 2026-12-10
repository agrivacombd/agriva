import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const layout = read("../app/layout.tsx");
const home = read("../app/page.tsx");
const buyer = read("../components/marketplace/BuyerDemandBoard.tsx");
const cvPage = read("../app/jobs/cv-builder/page.tsx");
const cvClient = read("../components/jobs/CVBuilderClient.tsx");
const cvStorage = read("../lib/jobs/cv/storage.ts");
const llms = read("../public/llms.txt");

assert.ok(layout.includes("organizationJsonLd") && layout.includes("#organization"));
assert.ok(layout.includes('email: "agriva.com.bd@gmail.com"') && layout.includes('"@type": "ContactPoint"') && layout.includes('slogan: "Grow Together. Prosper Together."'),
  "Organization schema must expose verified AGRIVA contact details and brand slogan");
assert.equal((home.match(/"@type": "Organization"/g) ?? []).length, 0, "homepage must reuse root Organization entity");
assert.equal((home.match(/"@type": "WebSite"/g) ?? []).length, 0, "homepage must reuse the root WebSite entity");
assert.ok(layout.includes('"@type": "SearchAction"') && layout.includes('urlTemplate: `${siteUrl}/search?q={search_term_string}`'),
  "canonical WebSite entity must own the site search action");
const homepageTitle = home.match(/title: "([^"]+)"/)?.[1] ?? "";
const homepageDescription = home.match(/description:\\s*\\n\\s*"([^"]+)"/)?.[1] ?? "";
assert.ok(homepageTitle.length > 0 && homepageTitle.length <= 60, "Homepage title must stay within 60 characters");
assert.ok(homepageDescription.length > 0 && homepageDescription.length <= 160, "Homepage meta description must stay within 160 characters");
assert.ok(llms.includes("https://agriva.com.bd/sitemap.xml") && llms.includes("online-only") && llms.includes("Do not invent product reviews"),
  "llms.txt must contain canonical discovery and factuality guidance");
assert.ok(home.includes("#organization") && home.includes("#website"),
  "Homepage WebPage must reference the canonical Organization and WebSite entities");
assert.ok(layout.includes('url: "/branding/agriva-brand-social-share-1200x630.png"') &&
  layout.includes('width: 1200') && layout.includes('height: 630'),
  "SEO requires actual 1200x630 AGRIVA social preview metadata");
assert.ok(layout.includes('images: ["/branding/agriva-brand-social-share-1200x630.png"]'),
  "Twitter meta must reuse real branded social image");
assert.ok(!existsSync(new URL("../app/opengraph-image.tsx", import.meta.url)) &&
  !existsSync(new URL("../app/twitter-image.tsx", import.meta.url)),
  "Old Next metadata image routes must not override the new social previews");
assert.ok(!cvPage.includes("\"use client\"") && cvPage.includes("<h1") && cvPage.includes("<CVBuilderClient />"));
assert.ok(cvClient.includes("\"use client\"") && cvClient.includes("loadCV(window.localStorage)"));
assert.ok(cvStorage.includes("CV_STORAGE_KEY") && cvStorage.includes("storage.getItem(CV_STORAGE_KEY)"), "CV data must retain the established browser storage key through the storage adapter");
assert.ok(buyer.includes("const [loadError, setLoadError] = useState(false)"));
assert.ok(buyer.includes("সাময়িক সংযোগ বা ডেটা অ্যাক্সেস সমস্যার কারণে তালিকা লোড হয়নি"));
assert.ok(buyer.includes("loadError ? (") && buyer.includes("void loadBoard()"));

const marketplacePage = read("../app/marketplace/page.tsx");
const plantMarketPage = read("../app/plant-market/page.tsx");
const plantProductPage = read("../app/plant-market/[slug]/page.tsx");
assert.ok(!marketplacePage.includes('"@type": "Organization"') && !marketplacePage.includes('"@type": "WebSite"'),
  "Marketplace must reuse the canonical Organization and WebSite entities from the root layout");
assert.ok(marketplacePage.includes('isPartOf: { "@id": `${siteUrl}/#website` }'),
  "Marketplace must reference the root WebSite entity by @id");
const marketplaceDescription = marketplacePage.match(/description: "([^"]+)",\s*alternates:/)?.[1] ?? "";
assert.ok(marketplaceDescription.length > 0 && marketplaceDescription.length <= 160,
  "Marketplace meta description must stay within the audited 160-character limit");
assert.ok(plantMarketPage.includes('title: "Plant Market Bangladesh | গাছ ও চারা"'),
  "Plant Market title must not repeat the AGRIVA suffix from the global metadata template");
assert.ok(plantProductPage.includes("#product") && plantProductPage.includes("#webpage") && plantProductPage.includes("#breadcrumb"),
  "Plant product schema must link Product, WebPage and Breadcrumb entities");
const marketplaceProductPage = read("../app/marketplace/[productId]/page.tsx");
assert.ok(marketplaceProductPage.includes("#product") && marketplaceProductPage.includes("#webpage") && marketplaceProductPage.includes("#breadcrumb"),
  "Marketplace product schema must link Product, WebPage and Breadcrumb entities");
assert.ok(plantProductPage.includes("title:{absolute:title}"),
  "Plant Market product titles must bypass the global suffix to avoid duplicate AGRIVA branding");

assert.ok(home.includes('aria-labelledby="marketplace-buying-guide-title"') &&
  home.includes("কৃষি পণ্য কেনার আগে ৩টি বিষয় যাচাই করুন"),
  "Homepage must expose practical, visible Marketplace buying guidance");
for (const phrase of ["পণ্যের বিবরণ", "বিক্রেতার তথ্য", "Checkout-এর হিসাব"]) {
  assert.ok(home.includes(phrase), `Homepage buying guide must explain: ${phrase}`);
}
assert.ok(home.includes('href="/marketplace"') && home.includes('href: "/sell-harvest"') &&
  home.includes('href: "/buyer-demands"'),
  "Homepage must connect buyers and agricultural sellers to their primary journeys");


const sellerIntentMetadata = read("../lib/seo/seller-intent-pages.ts");
assert.ok(sellerIntentMetadata.includes('page.title.endsWith("| AGRIVA") ? { absolute: page.title } : page.title'),
  "Seller intent titles that already contain AGRIVA must bypass the global suffix");
const proxy = read("../proxy.ts");
assert.ok(proxy.includes("OpenSEO-Audit"),
  "SEO audit crawler must see the canonical Bangla homepage instead of locale redirect");

console.log("Phase 1 SEO regression checks passed.");