#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const banner = read("../components/ux/ConnectionStatusBanner.tsx");
const layout = read("../app/layout.tsx");

assert.match(banner, /navigator\.onLine/, "banner should use browser online/offline state");
assert.match(banner, /addEventListener\("offline"/, "banner should react when the device goes offline");
assert.match(banner, /addEventListener\("online"/, "banner should react when the device comes online");
assert.match(banner, /effectiveType === "slow-2g" \|\| effectiveType === "2g"/, "banner should recognize supported slow connection hints");
assert.match(banner, /আপনার ডিভাইস এখন অফলাইনে আছে/, "offline state should explain the problem in Bangla");
assert.match(banner, /ইন্টারনেট সংযোগ ধীর/, "slow connection state should explain expected delay");
assert.match(banner, /href="\/offline"/, "offline state should link to the existing offline help page");
assert.match(banner, /role="status"/, "connection changes should be announced as status updates");
assert.match(banner, /aria-live="polite"/, "connection changes should not interrupt assistive technology users");
assert.match(banner, /aria-hidden="true"/, "decorative network icons should be hidden from screen readers");
assert.match(layout, /<ConnectionStatusBanner \/>/, "connection guidance should be available globally");
assert.doesNotMatch(banner, /fetch\(|supabase|localStorage/, "network guidance must not send requests or persist network data");
console.log("AGRIVA low-bandwidth connection guidance regression checks passed.");
