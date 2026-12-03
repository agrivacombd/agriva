#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const tracker = read("../components/ux/LastVisitedRouteTracker.tsx");
const widget = read("../components/ux/ContinueWhereLeftOff.tsx");
const layout = read("../app/layout.tsx");
const dashboard = read("../app/dashboard/page.tsx");

assert.match(tracker, /usePathname/, "tracker should follow App Router navigation");
assert.match(tracker, /localStorage\.setItem/, "tracker should save a local last-visited path");
assert.match(tracker, /TRACKABLE_PREFIXES/, "tracker should allow only known public service families");
for (const prefix of ["/admin", "/dashboard", "/profile", "/checkout", "/orders", "/account", "/seller", "/api", "/farms", "/garden", "/transport", "/jobs/post", "/jobs/cv-builder", "/farms", "/garden", "/transport", "/jobs/post", "/jobs/cv-builder"]) {
  assert.ok(tracker.includes('"' + prefix + '"'), "tracker must exclude sensitive route family " + prefix);
}
assert.match(widget, /isSafeStoredPath/, "dashboard widget must validate local storage before creating a link");
assert.match(widget, /!path\.startsWith\("\/\/"\)/, "dashboard widget must reject protocol-relative paths");
assert.match(widget, /!path\.includes\("\?"\)/, "dashboard widget must not restore query strings");
assert.match(layout, /<LastVisitedRouteTracker \/>/, "tracker must be mounted globally");
assert.match(dashboard, /<ContinueWhereLeftOff \/>/, "dashboard should surface the saved public service");
console.log("AGRIVA Continue Where You Left Off regression checks passed.");
