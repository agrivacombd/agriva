#!/usr/bin/env node

/**
 * Ensure the live Marketplace never substitutes demo inventory for real data.
 */
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const page = readFileSync("app/marketplace/page.tsx", "utf8");
assert.match(page, /from\("products"\)/, "Marketplace must load real products from the database");
assert.match(page, /Boolean\(ranked\.error\) \|\| !ranked\.data\?\.length/, "Marketplace must fall back to the active products table when the ranking RPC fails or returns no rows");
assert.match(page, /useDirectCatalogue\s*\?\s*await supabase\.from\("products"\)/, "The direct catalogue fallback must run for RPC errors and empty RPC results");
assert.match(page, /\.eq\("status", "active"\)/, "Marketplace must show only publicly active products");
// products.moderation_status is legacy metadata; status='active' remains the public publishing gate.
assert.doesNotMatch(page, /moderation_status/, "Marketplace visibility must follow status='active', not the legacy moderation_status field");
assert.doesNotMatch(page, /MARKETPLACE_SAMPLE_PRODUCTS/, "Marketplace must not substitute sample inventory");
assert.doesNotMatch(page, /Preview catalogue/, "Marketplace must not label demo products as live inventory");
assert.match(page, /এখনো কোনো সক্রিয় ও অনুমোদিত পণ্য/, "Marketplace must show an honest empty state when no products exist");

console.log("Marketplace live-inventory regression checks passed.");
