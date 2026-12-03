#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const services = read("../app/services/page.tsx");
const dashboard = read("../app/dashboard/page.tsx");
const roles = read("../lib/auth/roles.ts");
const chrome = read("../components/site/SiteChrome.tsx");

for (const route of [
  "/marketplace", "/plant-market", "/bulk-orders", "/custom-order", "/buyer-demands",
  "/sell-harvest", "/sell-on-marketplace", "/sell-on-plant-market", "/become-a-seller",
  "/farms", "/crop-disease", "/weather", "/crop-calendar", "/agriculture-calculators",
  "/tools", "/jobs", "/jobs/cv-builder", "/transport", "/learn", "/blog", "/articles",
  "/garden", "/dashboard", "/profile", "/account/verification", "/contact-us",
]) {
  assert.ok(services.includes('"' + route + '"'), "service directory must retain the existing route " + route);
}
for (const label of ["আমি কৃষক", "আমি ক্রেতা", "আমি বিক্রেতা", "আমি পরিবহন সেবাদাতা", "আমি চাকরি খুঁজছি", "আমি নিয়োগ দিতে চাই", "আমি শিক্ষার্থী / কৃষিবিদ", "আমি বাগান করি"]) {
  assert.ok(services.includes(label), "service directory must include the persona " + label);
}
assert.match(services, /action="\/search"/, "directory should reuse the existing search route");
assert.match(services, /createSupabaseServerClient/, "signed-in users may see role-aware Smart Start");
assert.match(services, /user_role_memberships/, "Smart Start must use existing role membership records");
assert.match(services, /normalizeAgrivaRole\(item\.role\)/, "Smart Start must normalize legacy role aliases");
assert.match(services, /roleStartActions: Record<AgrivaRole/, "Smart Start must map every canonical role to an existing safe entry route");
assert.match(services, /optional personalization fails/, "directory must remain public if personalization fails");
assert.match(services, /কোনো সেবা ব্যবহার করতে আলাদা অনুমোদন লাগলে/, "directory must disclose separate approval requirements");
assert.match(dashboard, /normalizeAgrivaRole\(item\.role\)/, "dashboard must normalize legacy role aliases");
assert.match(dashboard, /নির্বাচিত<\/span>/, "dashboard must not imply selected role means active permission");
assert.match(dashboard, /rolePrimaryActions: Record<AgrivaRole/, "dashboard should have a clear first action for every canonical role");
assert.match(dashboard, /href: "\/services"/, "dashboard should link to the service directory");
assert.match(roles, /export const AGRIVA_ROLES = \[/, "one canonical role catalogue should drive role presentation");
assert.match(chrome, /href: "\/services", label: "সব সেবা"/, "primary navigation's secondary menu should link to the directory");
console.log("AGRIVA role-based service directory and dashboard regression checks passed.");
