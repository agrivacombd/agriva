import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sitemap = readFileSync("app/sitemap.ts", "utf8");

assert.match(sitemap, /function dedupeSitemapEntries\s*\(/);
assert.match(sitemap, /parsed\.origin !== origin/);
assert.match(sitemap, /parsed\.search \|\| parsed\.hash/);
assert.match(sitemap, /seen\.has\(key\)/);
assert.match(sitemap, /return dedupeSitemapEntries\(entries, base\)/);
assert.match(sitemap, /publishedCropFeed = \(data \|\| \[\]\)\.filter\(\(item\) => isValidSlug\(item\.slug\)\)/);
assert.match(sitemap, /publishedCropFeed\.map\(\(item\) => \(\{ url:/);

console.log("SEO sitemap integrity contracts passed.");

// Re-run CI against the branch after synchronizing its main baseline.
