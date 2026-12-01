import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const data = readFileSync("lib/seo/seller-intent-pages.ts", "utf8");
const component = readFileSync("components/seo/SellerIntentLandingPage.tsx", "utf8");
const sitemap = readFileSync("app/sitemap.ts", "utf8");
const routes = ["become-a-seller","sell-online-bangladesh","sell-agricultural-products","become-agro-dealer","agriculture-wholesale-marketplace","sell-farm-products","sell-seeds-online"];

assert.equal(routes.length, 7, "All planned intent pages must be covered");
for (const slug of routes) {
  assert.ok(data.includes(`"${slug}": {`), `Missing seller intent page: ${slug}`);
  assert.ok(data.includes(`slug: "${slug}"`), `Missing canonical slug: ${slug}`);
  const route = readFileSync(`app/${slug}/page.tsx`, "utf8");
  assert.match(route, /export const metadata/, `${slug} must export route metadata`);
  assert.ok(route.includes(`SellerIntentLandingPage slug="${slug}"`), `${slug} must render the shared SSR landing page`);
}
const titles = [...data.matchAll(/title: "([^"]+)"/g)].map((match) => match[1]);
const descriptions = [...data.matchAll(/description: "([^"]+)"/g)].map((match) => match[1]);
const headings = [...data.matchAll(/h1: "([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(titles).size, 7, "Each intent page must have a unique title");
assert.equal(new Set(descriptions).size, 7, "Each intent page must have a unique description");
assert.equal(new Set(headings).size, 7, "Each intent page must have a unique H1");
assert.match(data, /alternates: \{ canonical:/, "Every intent page must publish a canonical URL");
assert.match(data, /robots: \{ index: page\.indexable, follow: true \}/, "Each intent page must use its explicit indexability policy");
assert.match(component, /"@type": "WebPage"/, "Pages must publish WebPage schema");
assert.match(component, /"@type": "BreadcrumbList"/, "Pages must publish BreadcrumbList schema");
assert.match(component, /"@type": "Service"/, "Pages must publish relevant Service schema");
assert.match(component, /"@type": "FAQPage"/, "Visible FAQs must be represented by FAQPage schema");
assert.match(component, /page\.faqs\.map/, "FAQ schema must use the same visible FAQ content");
assert.match(component, /englishIntro/, "Each page must include English explanatory content");
assert.match(component, /replace\(\/</, "JSON-LD must escape HTML-sensitive less-than characters");
assert.match(component, /href=\{page\.ctaHref\}/, "Each page must link to the relevant existing seller workflow");
const indexableSlugs = ["become-agro-dealer","agriculture-wholesale-marketplace","sell-farm-products","sell-seeds-online"];
const deferredSlugs = ["become-a-seller","sell-online-bangladesh","sell-agricultural-products"];
for (const slug of indexableSlugs) assert.ok(sitemap.includes(`/${slug}`), `${slug} must be discoverable from the sitemap`);
for (const slug of deferredSlugs) assert.ok(!sitemap.includes(`/${slug}`), `${slug} must stay out of the sitemap until its intent is independently validated`);
assert.equal((data.match(/indexable: true/g) || []).length, 4, "Only independently differentiated seller intents should be indexable");
assert.equal((data.match(/indexable: false/g) || []).length, 3, "Overlapping generic seller intents should remain noindex pending evidence");
assert.doesNotMatch(data, /NID|national id|identity document/i, "Public landing content must not expose private verification document data");
console.log("P1 seller intent landing-page regression checks passed.");
