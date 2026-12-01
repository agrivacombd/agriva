import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const route = readFileSync("app/api/feeds/google-merchant.xml/route.ts", "utf8");
const sitemap = readFileSync("app/sitemap.ts", "utf8");
const robots = readFileSync("app/robots.ts", "utf8");

assert.match(route, /\.eq\("status", "active"\)/);
assert.match(route, /\.eq\("marketplace_channel", "marketplace"\)/);
assert.match(route, /\.is\("deleted_at", null\)/);
assert.match(route, /priceCurrency|BDT| BDT/);
assert.match(route, /<g:id>/);
assert.match(route, /<g:title>/);
assert.match(route, /<g:description>/);
assert.match(route, /<g:link>/);
assert.match(route, /<g:image_link>/);
assert.match(route, /<g:availability>/);
assert.match(route, /<g:price>/);
assert.match(route, /<g:condition>new<\/g:condition>/);
assert.match(route, /url\.protocol === "https:"/);
assert.match(route, /replace\(\/\[\\u0000-\\u0008/);
assert.match(route, /application\/xml; charset=utf-8/);
assert.match(sitemap, /\/marketplace\/\$\{product\.slug\}/);
assert.match(robots, /sitemap:\s*\x60\$\{base\}\/sitemap\.xml\x60/);
assert.match(robots, /userAgent: "OAI-SearchBot"/);
assert.match(robots, /allow: \["\/"\]/);
assert.match(robots, /"\/admin\/"/);
assert.match(robots, /"\/api\/"/);
console.log("Google Merchant product feed contract checks passed.");
