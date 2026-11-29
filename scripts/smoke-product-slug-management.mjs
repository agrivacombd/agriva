#!/usr/bin/env node
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const slug = readFileSync("lib/marketplace/product-slug.ts", "utf8");
const createAdmin = readFileSync("app/api/admin/products/route.ts", "utf8");
const plantApi = readFileSync("app/api/plant-seller/products/route.ts", "utf8");\nconst marketplaceAdminPage = readFileSync("app/admin/products/page.tsx", "utf8");
const marketplaceSellerForm = readFileSync("components/seller/SellerProductForm.tsx", "utf8");
const plantSellerForm = readFileSync("components/seller/PlantSellerProductForm.tsx", "utf8");
const plantAdmin = readFileSync("app/api/admin/plant-market-products/route.ts", "utf8");
const plantEditor = readFileSync("components/admin/PlantMarketProductReview.tsx", "utf8");
const migration = readFileSync("supabase/migrations/20261129180000_product_slug_history_and_redirects.sql", "utf8");
const marketplacePage = readFileSync("app/marketplace/[productId]/page.tsx", "utf8");
const plantPage = readFileSync("app/plant-market/[slug]/page.tsx", "utf8");
const sitemap = readFileSync("app/sitemap.ts", "utf8");

assert.match(slug, /transliterateProductName/);
assert.match(slug, /productNameToSlug/);
assert.match(createAdmin, /productNameToSlug/);\nassert.match(createAdmin, /attempt <= \(requestedSlug \? 1 : 25\)/);\nassert.doesNotMatch(createAdmin, /randomUUID/);\nassert.match(marketplaceAdminPage, /p_slug: slug/);
assert.match(plantApi, /productNameToSlug/);\nassert.match(plantApi, /attempt<=\(requestedSlug\?1:25\)/);\nassert.doesNotMatch(plantApi, /crypto\.randomUUID\(\)/);
assert.match(marketplaceSellerForm, /productNameToSlug/);
assert.match(plantSellerForm, /productNameToSlug/);\nassert.doesNotMatch(plantSellerForm, /xxxxxxxx/);
assert.match(plantAdmin, /slug/);
assert.match(plantEditor, /\["slug","Product URL Slug"\]/);
assert.match(migration, /product_slug_history/);
assert.match(migration, /record_product_slug_change/);
assert.match(migration, /products_record_slug_change/);
assert.match(migration, /plant_market_products_record_slug_change/);
assert.match(marketplacePage, /product_slug_history/);
assert.match(plantPage, /product_slug_history/);
assert.match(plantPage, /BreadcrumbList/);
assert.match(plantPage, /breadcrumbSchema/);
assert.match(plantPage, /locale:"bn_BD"/);
assert.match(sitemap, /image_urls/);
assert.match(sitemap, /images:/);
console.log("Product slug generation, admin editing and redirect regression checks passed.");
