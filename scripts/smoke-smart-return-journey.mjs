import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const safeNext = read("lib/auth/safe-next.ts");
const login = read("app/login/page.tsx");
const oauth = read("app/auth/callback/route.ts");
const productCheckout = read("components/marketplace/CheckoutButton.tsx");
const sellHarvest = read("components/marketplace/SellHarvestMarketplace.tsx");
const buyerDemand = read("components/marketplace/BuyerDemandBoard.tsx");
const customOrder = read("app/custom-order/page.tsx");
const plantAdd = read("components/plant-market/PlantMarketAddToCart.tsx");
const plantCart = read("app/plant-market/cart/page.tsx");
const plantCheckout = read("app/plant-market/checkout/page.tsx");
const jobApply = read("app/jobs/[slug]/apply/page.tsx");
const farmerDashboard = read("app/dashboard/farmer/page.tsx");
const farmerOrders = read("app/dashboard/farmer/orders/page.tsx");
const resellerDashboard = read("app/dashboard/reseller/page.tsx");
const customOrderDetail = read("app/account/custom-orders/[id]/page.tsx");

assert.match(safeNext, /value\.startsWith\("\/\/"\)/, "external protocol-relative redirects must be rejected");
assert.match(safeNext, /resolved\.origin !== "https:\/\/agriva\.com\.bd"/, "return paths must stay on AGRIVA");
assert.match(login, /getPostLoginRedirect\(safeNext\)/, "password login must use server-resolved return destination");
assert.match(oauth, /safeAuthNextPath\(url\.searchParams\.get\("next"\)\)/, "OAuth callback must validate return path");
assert.match(oauth, /profile\?\.role === "admin" \? "\/admin"/, "admin role routing must remain authoritative");

assert.match(productCheckout, /const pendingAddHref = productHref \+ "\?addToCart="/, "marketplace add-to-cart intent must retain product and quantity");
assert.match(productCheckout, /<MarketplaceAuthModal returnTo=\{pendingAddHref\}/, "marketplace auth modal must return to product intent");

assert.match(sellHarvest, /encodeURIComponent\("\/sell-harvest\?intent=create"\)/, "Sell Harvest login must carry create intent");
assert.match(sellHarvest, /url\.searchParams\.get\("intent"\) !== "create"/, "Sell Harvest must validate the intended action");
assert.match(sellHarvest, /setShowForm\(true\)/, "Sell Harvest must reopen its form after login");
assert.doesNotMatch(sellHarvest, /\/login\?next=%2Fsell-harvest/, "all Sell Harvest entry points must preserve the create intent");

assert.match(buyerDemand, /encodeURIComponent\("\/buyer-demands\?intent=create"\)/, "Buyer Demand creation must return to its form");
assert.match(buyerDemand, /encodeURIComponent\("\/buyer-demands\?respond=" \+ d\.id\)/, "Buyer Demand response must retain the selected demand");
assert.match(buyerDemand, /url\.searchParams\.get\("respond"\)/, "Buyer Demand must restore selected response intent");

assert.match(customOrder, /"\/custom-order\?repeat="\+encodeURIComponent\(p\.repeat\)/, "Custom Order repeat intent must survive login");
assert.match(customOrder, /"\/signup\?next="\+authNext/, "Custom Order signup must preserve its return destination");

assert.match(plantAdd, /intent", "plant-cart-add"/, "Plant Market add-to-cart intent must be explicit");
assert.match(plantAdd, /setPendingLoginQuantity\(requestedQuantity\)/, "Plant Market must preserve selected quantity");
assert.match(plantAdd, /void add\(buyNow, requestedQuantity\)/, "Plant Market must resume the selected add/buy action");
assert.match(plantCart, /encodeURIComponent\("\/plant-market\/cart"\)/, "Plant Market cart login must return to cart");
assert.match(plantCheckout, /encodeURIComponent\("\/plant-market\/checkout"\)/, "Plant Market checkout login must return to checkout");

assert.match(jobApply, /encodeURIComponent\("\/jobs\/"\+slug\+"\/apply"\)/, "Job application login must return to the exact job application");
assert.match(farmerDashboard, /redirect\("\/login\?next=%2Fdashboard%2Ffarmer"\)/, "Farmer dashboard must preserve its return path");
assert.match(farmerOrders, /redirect\("\/login\?next=%2Fdashboard%2Ffarmer%2Forders"\)/, "Farmer orders must preserve their return path");
assert.match(resellerDashboard, /redirect\("\/login\?next=%2Fdashboard%2Freseller"\)/, "Reseller dashboard must preserve its return path");
assert.match(customOrderDetail, /"\/account\/custom-orders\/"\+request/, "Custom Order quote action must retain its detail page");
assert.match(customOrderDetail, /"\/account\/custom-orders\/"\+id/, "Custom Order detail page must retain its exact route");

console.log("Smart Return Journey smoke tests passed.");
