import assert from "node:assert/strict";
import nextConfig from "../next.config.mjs";

const redirects = await nextConfig.redirects();
const legacy = redirects.find((rule) => rule.source === "/marketplace/agriva-black-rice-seed-ab21bee5");

assert.ok(legacy, "legacy black-rice product slug must have a redirect");
assert.equal(legacy.destination, "/marketplace/black-rice-seeds");
assert.equal(legacy.permanent, true, "redirect must be permanent (301/308)");
console.log("Legacy black-rice product redirect smoke test passed.");

import { existsSync, readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const plantSlugSource = read("../lib/plant-market/product-slugs.ts");
const plantRoute = read("../app/plant-market/[slug]/page.tsx");
const marketplaceRoute = read("../app/marketplace/[productId]/page.tsx");
const blogRoute = read("../app/blog/[slug]/page.tsx");
const sitemapSource = read("../app/sitemap.ts");

for (const [source, destination] of [
  ["/contact", "/contact-us"],
  ["/krishi-calculator", "/agriculture-calculators"],
]) {
  const redirect = redirects.find((rule) => rule.source === source);
  assert.ok(redirect, `legacy route ${source} must have a redirect`);
  assert.equal(redirect.destination, destination);
  assert.equal(redirect.permanent, true, `${source} redirect must be permanent`);
}
assert.equal(existsSync(new URL("../app/contact/page.tsx", import.meta.url)), false, "duplicate contact placeholder route must be removed");
assert.equal(existsSync(new URL("../app/krishi-calculator/page.tsx", import.meta.url)), false, "duplicate calculator directory route must be removed");
assert.ok(!sitemapSource.includes("${base}/krishi-calculator"), "redirected calculator route must not appear in sitemap");
assert.ok(plantSlugSource.includes('requested === BASOR_LOTA_SEO_SLUG ? BASOR_LOTA_LEGACY_SLUG : requested'));
assert.ok(plantSlugSource.includes('databaseSlug === BASOR_LOTA_LEGACY_SLUG ? BASOR_LOTA_SEO_SLUG : databaseSlug'));
assert.ok(plantRoute.includes('if (slug !== canonicalSlug) permanentRedirect(`/plant-market/${encodeURIComponent(canonicalSlug)}`)'));
assert.ok(plantRoute.includes('canonical:`/plant-market/${encodeURIComponent(canonicalSlug)}`'));
assert.ok(sitemapSource.includes("canonicalPlantProductSlug(product.slug)"));
assert.ok(marketplaceRoute.includes("normalizeSlug(productId) !== product.slug"));
assert.ok(marketplaceRoute.includes("permanentRedirect(`/marketplace/${product.slug}`)"));
assert.ok(blogRoute.includes("if (destination) permanentRedirect(destination)"));
console.log("AGRIVA product canonical slugs, sitemap targets, and permanent redirect contracts passed.");
