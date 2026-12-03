#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const reseller = readFileSync("app/api/reseller/links/route.ts", "utf8");
assert.match(reseller, /profile\?\.role !== "reseller"/, "reseller role must be checked before link creation");
assert.match(reseller, /UUID_PATTERN\.test\(productId\)/, "product ID must be validated as UUID");
assert.doesNotMatch(reseller, /error: error\.message/, "database details must not be exposed by reseller link API");

const seller = readFileSync("app/api/seller/products/route.ts", "utf8");
const moduleAccess = readFileSync("lib/authz/module-access.ts", "utf8");
assert.match(seller, /Seller marketplace product creation failed/, "seller product insert failures must be logged server-side");
assert.match(seller, /পণ্য সংরক্ষণ করা যায়নি/, "product insert failures must return safe localized message");
assert.match(seller, /findMarketplaceOrganizationWithAccess/, "seller product creation must verify Marketplace module access");
assert.match(moduleAccess, /from\("organizations"\)/, "Marketplace module helper must resolve a verified organization scope");
assert.match(moduleAccess, /\.eq\("status", "verified"\)/, "Marketplace module helper must reject unverified organizations");
assert.match(moduleAccess, /rpc\("can_manage_organization_marketplace"/, "Marketplace helper must verify the requested organization permission in the database");
assert.match(moduleAccess, /p_permission: permission/, "Marketplace helper must pass only the requested permission to the database");
assert.match(moduleAccess, /organization_members/, "organization staff must be discoverable without trusting profile role metadata");
assert.match(seller, /marketplace_channel:\s*"marketplace"/, "Marketplace product API must persist only Marketplace channel products");
assert.doesNotMatch(seller, /error: error\.message/, "database details must not be exposed by seller product API");

const legacyFarmer = readFileSync("app/api/farmer/products/route.ts", "utf8");
assert.match(legacyFarmer, /status: 410/, "legacy farmer product endpoint must direct farmers to Sell Harvest");

console.log("API role and error disclosure regression checks passed.");
