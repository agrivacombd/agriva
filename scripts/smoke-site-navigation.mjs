import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const navSource = fs.readFileSync(path.join(root, "components/site/SiteChrome.tsx"), "utf8");
const primary = [
  ["/marketplace", "কেনাকাটা"],
  ["/sell-harvest", "ফসল বিক্রি"],
  ["/buyer-demands", "ক্রেতার চাহিদা"],
  ["/tools", "কৃষি সহায়তা"],
  ["/dashboard", "আমার কাজ"],
];
const secondary = [
  ["/farms", "আমার খামার"],
  ["/plant-market", "গাছ ও বাগান"],
  ["/jobs", "কৃষি কাজ ও চাকরি"],
  ["/transport", "কৃষি পরিবহন"],
  ["/blog", "কৃষি ব্লগ"],
];

assert.match(navSource, /const bnPrimaryLinks = \[/);
assert.match(navSource, /const bnSecondaryLinks = \[/);
for (const [href, label] of [...primary, ...secondary]) {
  assert.ok(navSource.includes(`href: "${href}", label: "${label}"`), `Missing nav item: ${label}`);
  const route = href === "/" ? "app/page.tsx" : path.join("app", href.slice(1), "page.tsx");
  assert.ok(fs.existsSync(path.join(root, route)), `Navigation destination does not exist: ${href} (${route})`);
}
assert.equal(primary.length, 5, "Keep five primary Bangla navigation items");
assert.equal(secondary.length, 5, "Keep all secondary Bangla services accessible");
console.log("AGRIVA site navigation smoke test passed.");
