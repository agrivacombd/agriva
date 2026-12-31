import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const navSource = fs.readFileSync(path.join(root, "components/site/SiteChrome.tsx"), "utf8");
const primary = [
  ["/marketplace", "কৃষিপণ্য"],
  ["/sell-harvest", "ফসল বিক্রি"],
  ["/buyer-demands", "ক্রেতার চাহিদা"],
  ["/tools", "কৃষি সহায়তা"],
  ["/dashboard", "আমার কাজ"],
];
const secondary = [
  ["/services", "সব সেবা"],
  ["/my-activity", "আমার কাজ ও রেকর্ড"],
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
assert.equal(secondary.length, 7, "Keep all seven secondary Bangla services accessible");
const desktopScrollNavStart = navSource.indexOf('className="agriva-nav-scroll');
const desktopScrollNavEnd = navSource.indexOf("</nav>", desktopScrollNavStart);
const desktopSecondaryMenuStart = navSource.indexOf("ref={secondaryMenuRef}", desktopScrollNavStart);
assert.ok(desktopScrollNavStart >= 0 && desktopScrollNavEnd > desktopScrollNavStart, "Primary links must remain in a horizontally scrollable navigation region");
assert.ok(desktopSecondaryMenuStart > desktopScrollNavEnd, "Secondary dropdown must sit outside the overflow-scrolling navigation region so it is not clipped");
assert.match(navSource, /aria-controls="agriva-mobile-secondary-navigation"/, "Mobile secondary services heading must be an expandable control");
assert.match(navSource, /id="agriva-mobile-secondary-navigation"/, "Mobile secondary service links must have a controlled expandable region");
assert.match(navSource, /aria-expanded=\{mobileSecondaryOpen\}/, "Mobile disclosure must expose its own open state");
assert.match(navSource, /onClick=\{\(\) => setMobileSecondaryOpen\(\(open\) => !open\)\}/, "Mobile services disclosure must toggle independently");
assert.match(navSource, /setMobileSecondaryOpen\(false\)/, "Mobile services disclosure must reset after navigation or drawer close");
assert.match(navSource, /const \[secondaryOpen, setSecondaryOpen\] = useState\(false\)/, "Desktop secondary menu must have explicit interactive state");
assert.match(navSource, /const \[mobileSecondaryOpen, setMobileSecondaryOpen\] = useState\(false\)/, "Mobile secondary menu must have independent state");
assert.match(navSource, /aria-expanded=\{secondaryOpen\}/, "Secondary menu must expose its open state to assistive technology");
assert.match(navSource, /aria-controls="agriva-secondary-navigation"/, "Secondary menu trigger must identify its dropdown");
assert.match(navSource, /onClick=\{\(\) => setSecondaryOpen\(\(open\) => !open\)\}/, "Secondary menu must open and close on click");
assert.match(navSource, /document\.addEventListener\("pointerdown", onPointerDown\)/, "Secondary menu must close when clicking outside");
assert.match(navSource, /event\.key === "Escape"\) setSecondaryOpen\(false\)/, "Secondary menu must close with Escape");
assert.match(navSource, /onClick=\{\(\) => setSecondaryOpen\(false\)\}/, "Selecting a secondary link must close the menu");
console.log("AGRIVA site navigation smoke test passed.");
