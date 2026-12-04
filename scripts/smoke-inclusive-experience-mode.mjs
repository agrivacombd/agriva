import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const layout = read("../app/layout.tsx");
const styles = read("../app/globals.css");
const siteChrome = read("../components/site/SiteChrome.tsx");

assert.doesNotMatch(layout, /ExperienceModeControl/, "global experience-mode selector is removed from the shared layout");
assert.doesNotMatch(layout, /data-agriva-experience/, "the document no longer carries a global experience-mode state");
assert.doesNotMatch(styles, /data-agriva-(?:advanced|easy)-only|agriva-experience-control/, "global mode-specific visibility and floating-control styles are removed");
assert.doesNotMatch(siteChrome, /সহজ মোড|বিস্তারিত মোড|Easy Mode|Advanced Mode/i, "shared navigation does not expose confusing global mode choices");
assert.match(layout, /<SiteChrome \/>/, "shared navigation remains available");
console.log("AGRIVA single consistent experience regression checks passed.");
