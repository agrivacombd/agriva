import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const siteChrome = read("../components/site/SiteChrome.tsx");

function getLinks(name) {
  const match = siteChrome.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  assert.ok(match, `navigation definition ${name} must exist`);
  return [...match[1].matchAll(/href:\\s*"([^"]+)"/g)].map((item) => item[1]);
}

const primary = [
  "/marketplace",
  "/sell-harvest",
  "/buyer-demands",
  "/tools",
  "/farms",
];
const secondary = [
  "/plant-market",
  "/jobs",
  "/transport",
  "/blog",
];

assert.deepEqual(getLinks("bnPrimaryLinks"), primary, "Bangla primary navigation must contain exactly the five core destinations");
assert.deepEqual(getLinks("bnSecondaryLinks"), secondary, "Bangla secondary navigation must contain exactly the four additional services");
assert.equal(getLinks("enPrimaryLinks").length, 5, "English primary navigation must contain five destinations");
assert.equal(getLinks("enSecondaryLinks").length, 4, "English secondary navigation must contain four destinations");

for (const route of [...primary, ...secondary]) {
  assert.ok(existsSync(new URL(`../app${route}/page.tsx`, import.meta.url)), `protected route ${route} must keep its page implementation`);
}

assert.ok(siteChrome.includes('aria-label={english ? "More services" : "আরও সেবা"}'), "mobile secondary navigation section must be visible");
assert.ok(siteChrome.includes('group-open:rotate-180'), "desktop secondary disclosure must be present");
console.log("AGRIVA protected routes and primary/secondary navigation smoke test passed.");
