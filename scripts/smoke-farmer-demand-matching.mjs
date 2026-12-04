import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { rankFarmerDemandMatches } from "../lib/growth/demand-matching.mjs";

const demand = (overrides = {}) => ({
  id: "d1", crop_name: "ধান", quantity: 100, unit: "maund", price_type: "negotiable",
  target_price: null, district: "দিনাজপুর", upazila: "সদর", need_mode: "urgent",
  need_date: null, need_start_date: null, need_end_date: null, response_deadline: null,
  allow_partial: true, created_at: "2026-11-28T00:00:00Z", ...overrides,
});
const results = rankFarmerDemandMatches([
  demand(), demand({ id: "d2", crop_name: "আলু", district: "দিনাজপুর", need_mode: "flexible" }),
  demand({ id: "d3", crop_name: "গম", district: "বগুড়া" }),
], ["ধান"], "দিনাজপুর");
assert.deepEqual(results.map((item) => item.id), ["d1", "d2"]);
assert.deepEqual(results[0].matchReasons, ["crop", "district"]);
assert.deepEqual(results[1].matchReasons, ["district"]);
assert.equal(rankFarmerDemandMatches([demand()], [], "রংপুর").length, 0);
assert.equal(rankFarmerDemandMatches([demand()], [], "দিনাজপুর").length, 1);
assert.equal(rankFarmerDemandMatches([demand()], ["গম"], null).length, 0);
assert.equal(rankFarmerDemandMatches([demand()], ["ধান"], "দিনাজপুর", 0).length, 0);

const component = readFileSync("components/dashboard/FarmerDemandMatches.tsx", "utf8");
const dashboard = readFileSync("components/dashboard/FarmerDashboard.tsx", "utf8");
const farmerOrders = readFileSync("components/dashboard/FarmerOrders.tsx", "utf8");
assert.match(component, /from\("buyer_demands"\)/);
assert.match(component, /response_deadline\.is\.null,response_deadline\.gte/);
assert.match(component, /select\("id,crop_name,quantity,unit,price_type,target_price,district,upazila,need_mode/);
assert.doesNotMatch(component, /contact_phone|buyer_demand_responses|\.insert\(|\.update\(|\.delete\(/);
assert.match(dashboard, /FarmerDemandMatches/);
const farmerRoute = readFileSync("app/dashboard/farmer/page.tsx", "utf8");
const farmerOrdersRoute = readFileSync("app/dashboard/farmer/orders/page.tsx", "utf8");
const personaDashboard = readFileSync("app/dashboard/page.tsx", "utf8");
assert.match(farmerRoute, /user_role_memberships/, "multi-role farmers must be allowed into the farmer dashboard");
assert.match(farmerRoute, /membership\.role === "farmer"/, "farmer membership must be checked independently from the primary profile role");
assert.match(farmerOrdersRoute, /auth\.getUser\(\)/, "farmer order workspace must require an authenticated user");
assert.match(farmerOrdersRoute, /user_role_memberships/, "farmer order workspace must check secondary role memberships");
assert.match(farmerOrdersRoute, /membership\.role === "farmer"/, "farmer order workspace must verify farmer capability");
assert.match(farmerOrdersRoute, /redirect\("\/dashboard"\)/, "non-farmers must not access the farmer order workspace");
assert.match(farmerOrders, /Asia\/Dhaka/, "farmer order timestamps must use Bangladesh time");
assert.match(farmerOrders, /role=\{loadFailed \? "alert" : "status"\}/, "farmer order loading errors must be announced accessibly");
assert.match(farmerOrders, /"refunded"/, "farmer order filters must include refunded orders");
assert.match(farmerOrders, /খামারের পণ্য/, "missing product names must use a Bangla fallback");
assert.match(farmerOrders, /রিসেলার রেফারেল/, "referral source must be shown in Bangla");
assert.match(farmerOrders, /সব অর্ডার/, "order filters must use Bangla labels");
assert.match(farmerOrders, /প্রস্তুত হচ্ছে/, "processing status must use a clear Bangla label");
assert.match(farmerOrders, /role="group" aria-label="অর্ডারের অবস্থা অনুযায়ী বাছাই"/, "order filters must have an accessible Bangla group label");
assert.match(farmerOrders, /min-h-11/, "order actions must meet comfortable touch-target height");
assert.match(farmerOrders, /রেফারেল তথ্য সার্ভারে সংরক্ষিত/, "referral notice must be localized");
assert.match(farmerOrders, /statusLabels\[order\.status\]/, "order status badges must show localized labels");
assert.match(farmerOrders, /order\.status === "processing"/, "cancellation must only be offered before dispatch");
assert.doesNotMatch(farmerOrders, /setNotice\(error\.message\)/, "database errors must not be exposed directly");
assert.match(personaDashboard, /href: "\/dashboard\/farmer"/, "farmer role dashboard must link to its dedicated workspace");
assert.match(personaDashboard, /href: "\/sell-harvest"/, "farmer role dashboard must link to harvest listing");
assert.match(personaDashboard, /href: "\/buyer-demands"/, "farmer role dashboard must link to buyer demand matching");
assert.match(dashboard, /href="\/dashboard\/farmer\/orders"/, "farmer workspace must link to farmer orders");
assert.doesNotMatch(dashboard, /reseller_commission_percent/);
assert.doesNotMatch(dashboard, /saveCommission|Commission %/, "farmer dashboard must not expose a database-blocked commission mutation");
assert.match(dashboard, /অর্ডারের মোট মূল্য\*/, "farmer metric must identify order value separately from payout");
assert.match(dashboard, /নিশ্চিত পেমেন্ট.*payout/s, "farmer dashboard must not misrepresent order value as settlement");
console.log("AGRIVA farmer demand matching and dashboard regression checks passed.");
