#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const activity = read("../app/my-activity/page.tsx");
const roles = read("../lib/auth/roles.ts");
const chrome = read("../components/site/SiteChrome.tsx");
const dashboard = read("../app/dashboard/page.tsx");

assert.match(activity, /createSupabaseServerClient/, "activity hub must use the authenticated server session");
assert.match(activity, /user_role_memberships/, "activity hub must use existing role membership records");
assert.match(activity, /normalizeAgrivaRole\(item\.role\)/, "activity hub must normalize legacy aliases");
assert.match(activity, /roleActivity: Record<AgrivaRole/, "every canonical role must have a typed activity destination map");
assert.match(activity, /প্রতিটি সেবার পেজে আপনার আসল রেকর্ড ও অবস্থা দেখানো হবে/, "activity hub must not imply fake aggregate data");
assert.match(activity, /membershipError\) redirect/, "role lookup errors must fail safely");
for (const route of ["/dashboard/farmer", "/orders", "/buyer-demands", "/account/verification", "/seller/products", "/seller/orders", "/dashboard/reseller", "/transport", "/jobs", "/jobs/cv-builder", "/learn", "/garden", "/plant-market", "/admin"]) {
  assert.ok(activity.includes('"' + route + '"'), "activity hub should link to the existing owner workspace " + route);
}
assert.match(roles, /export const AGRIVA_ROLES = \[/, "activity hub uses canonical roles");
assert.match(chrome, /href: "\/my-activity", label: "আমার কাজ ও রেকর্ড"/, "secondary navigation should expose My Activity");
assert.match(dashboard, /href: "\/my-activity"/, "dashboard should expose My Activity");
console.log("AGRIVA My Activity role routing regression checks passed.");
