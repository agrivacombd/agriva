#!/usr/bin/env node

/**
 * Static regression checks for bilingual signup/login and multi-role workspaces.
 * Does not connect to Supabase or create user accounts.
 */
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const read = (path) => readFileSync(path, "utf8");
const signupPage = read("app/signup/page.tsx");
const signup = read("components/auth/SignupExperience.tsx");
assert.match(signupPage, /SignupExperience/, "Signup route must render the actual shared signup form");
const login = read("app/login/page.tsx");
const dashboard = read("app/dashboard/page.tsx");
const moduleAccess = read("lib/authz/module-access.ts");
const sellerProductsPage = read("app/seller/products/page.tsx");
const sellerOrdersPage = read("app/seller/orders/page.tsx");
const organizationMigration = read("supabase/migrations/20261129140000_organization_marketplace_scoped_access.sql");
const profile = read("app/profile/page.tsx");
const callback = read("app/auth/callback/route.ts");
const enumMigration = read("supabase/migrations/20261027212516_expand_public_user_roles.sql");
const triggerMigration = read("supabase/migrations/20261027212523_secure_signup_role_assignment.sql");
const profilePrivilegeMigration = read("supabase/migrations/20261027212454_restrict_profile_update_columns.sql");
const multiRoleMigration = read("supabase/migrations/20261028193000_signup_multi_role_memberships.sql");
const roleMembershipFix = read("supabase/migrations/20261028220000_preserve_non_self_service_role_memberships.sql");

for (const role of ["farmer", "buyer", "transport", "job_seeker", "employer", "student", "agriculturist", "rooftop_gardener"]) {
  assert.match(signup, new RegExp('id: "' + role + '"'), "signup should offer " + role);
  assert.match(dashboard, new RegExp("\\b" + role + "\\b"), "dashboard should support " + role);
}
assert.match(dashboard, /\bseller\b/, "legacy Marketplace sellers remain represented in the dashboard");
assert.match(dashboard, /from\("bulk_wholesalers"\)\.select\("status"\)/, "dashboard must load the separate wholesaler verification capability");
assert.match(dashboard, /wholesalerAccess\?\.status === "verified"/, "only verified wholesalers should receive the wholesaler workspace");
assert.match(dashboard, /href: "\/wholesaler\/requests"/, "verified wholesalers need an RFQ workspace entry");
assert.match(dashboard, /href: "\/wholesaler\/orders"/, "verified wholesalers need an awarded-orders workspace entry");
assert.doesNotMatch(signup, /id: "seller"/, "Marketplace seller access must require a separate verified application");
assert.doesNotMatch(signup, /id: "plant_seller"/, "Plant Market seller access must require a separate verified application");
assert.doesNotMatch(signup, /id: "admin"/, "admin must not be a self-service signup option");
assert.match(signup, /emailRedirectTo/);
assert.match(signup, /data: \{ full_name: fullName\.trim\(\), selected_roles: selectedRoles \}/);
assert.match(signup, /acceptedTerms/);
assert.match(signup, /minLength=\{8\}/);
assert.match(login, /signInWithPassword/);
assert.match(login, /href="\/forgot-password"/);
const safeNext = read("lib/auth/safe-next.ts");
const postLogin = read("lib/auth/post-login.ts");
const postLoginRoute = read("app/api/auth/post-login/route.ts");
const adminShell = read("components/admin/shell/AdminShell.tsx");
assert.match(login, /safeAuthNextPath/, "login must use the local-only redirect validator");
assert.ok(login.includes("getPostLoginRedirect(safeNext)"), "login must resolve role-based destinations through the server");
assert.ok(postLogin.includes("/api/auth/post-login"), "client helper must call the server role resolver");
assert.ok(postLoginRoute.includes("supabase.auth.getUser()"), "server resolver must verify the current session");
assert.match(postLoginRoute, /profile\?\.role\s*===\s*"admin"\s*\?\s*"\/admin"/, "server resolver must redirect admins to /admin");
assert.ok(adminShell.includes("SignOutButton"), "admin workspace must expose a logout action");
assert.match(callback, /safeAuthNextPath/, "callback must use the local-only redirect validator");
assert.ok(callback.includes('.select("role")'), "OAuth callback must read the canonical profile role");
assert.ok(callback.includes('profile?.role === "admin" ? "/admin"'), "OAuth admins must land on /admin");
assert.ok(callback.includes("role_lookup"), "OAuth login must fail closed if role lookup fails");
assert.match(safeNext, /value\.startsWith\("\/\/"\)/, "redirect validator must reject protocol-relative redirects");
assert.match(safeNext, /value\.includes\("\\\\"\)/, "redirect validator must reject backslashes");
assert.match(enumMigration, /ADD VALUE IF NOT EXISTS 'buyer'/);
assert.match(enumMigration, /ADD VALUE IF NOT EXISTS 'agronomist'/);
assert.match(triggerMigration, /requested_role IN \([\s\S]*?'agronomist'[\s\S]*?'reseller'[\s\S]*?\)/);
assert.doesNotMatch(triggerMigration, /'admin'\s*\)/, "legacy public signup must not grant admin");
assert.match(triggerMigration, /ELSE\s+safe_role := 'farmer'/);
assert.match(profilePrivilegeMigration, /REVOKE UPDATE ON TABLE public\.profiles FROM PUBLIC, anon, authenticated/i);
assert.match(profilePrivilegeMigration, /REVOKE UPDATE \(id, full_name, phone, role, created_at, updated_at\)/i);
assert.match(profilePrivilegeMigration, /GRANT UPDATE \(full_name, phone\) ON TABLE public\.profiles TO authenticated/i);
assert.match(dashboard, /from\("profiles"\)\.select\("full_name, role"\)/);
assert.match(dashboard, /user_role_memberships/);
assert.match(moduleAccess, /from\("organization_members"\)/, "Marketplace workspace discovery must include active organization staff");
assert.match(moduleAccess, /\.eq\("user_id", user\.id\)\.eq\("status", "active"\)/, "only the authenticated user’s active organization memberships may be discovered");
assert.match(moduleAccess, /\.in\("id", organizationIds\)/, "organization staff access must still be restricted to verified organizations");
assert.match(dashboard, /label: "আমার কার্ট", href: "\/cart"/, "buyer workspace must link to the cart");
assert.match(dashboard, /label: "আমার অর্ডার", href: "\/orders"/, "buyer workspace must link to buyer order tracking");
assert.match(dashboard, /label: "ক্রেতার চাহিদা ও RFQ", href: "\/buyer-demands"/, "buyer workspace must link to demand/RFQ");
assert.match(dashboard, /label: "পাইকারি অর্ডার", href: "\/bulk-orders"/, "buyer workspace must link to bulk procurement");
assert.match(dashboard, /label: "অর্ডার ম্যানেজমেন্ট", href: "\/seller\/orders"/, "retail seller workspace must link to order management");
assert.match(dashboard, /label: "আমার পণ্য", href: "\/seller\/products"/, "retail seller workspace must link to catalogue management");
assert.match(dashboard, /\n  transport: \{ bn: "পরিবহন সেবাদাতা"/, "dashboard must render the signup transport role");
assert.match(profile, /update_my_role_memberships/);
assert.match(profile, /Profile role update failed/, "role-save failures should be diagnosable in browser console");
assert.match(profile, /errorCode/, "role-save UI should expose only a stable error code");
assert.match(multiRoleMigration, /selected_roles/);
assert.match(multiRoleMigration, /update_my_role_memberships/);
assert.match(multiRoleMigration, /role <> 'admin'/, "original migration preserves admin membership");
assert.match(roleMembershipFix, /role = ANY\(v_allowed\)/, "role updates should replace only self-service memberships");
assert.doesNotMatch(roleMembershipFix, /role <> 'admin'/, "role updates must not delete every non-admin membership");
assert.doesNotMatch(multiRoleMigration, /'admin',\s*'buyer'/, "admin must not be in the self-service allow-list");

const orderTracking = read("components/orders/OrderTracking.tsx");
assert.match(orderTracking, /order\.status === "completed" \? steps\.length - 1/, "completed buyer orders must show all fulfilment steps complete");
assert.match(orderTracking, /const terminal = order\.status === "cancelled" \|\| order\.status === "refunded"/, "cancelled/refunded orders must not show an active fulfilment timeline");
assert.match(orderTracking, /toLocaleString\("bn-BD", \{ timeZone: "Asia\/Dhaka" \}\)/, "buyer order timestamps must use Bangladesh locale/timezone");

assert.match(moduleAccess, /can_manage_organization_marketplace/, "organization workspace must use the database permission function");
assert.match(moduleAccess, /organizationOwnerId/, "product ownership must remain attributed to the organization owner");
assert.match(sellerProductsPage, /\.eq\("organization_id", access\.organizationId\)/, "seller catalogue must be scoped to the active organization");
assert.match(sellerProductsPage, /createAccess\.allowed/, "read-only staff must not see product creation controls");
assert.match(sellerProductsPage, /updateAccess\.allowed/, "read-only staff must not see product edit controls");
assert.match(sellerProductsPage, /teamAccess\.allowed/, "team management must be permission-gated");
assert.match(sellerOrdersPage, /\.eq\("organization_id", access\.organizationId\)/, "seller orders must be scoped to the active organization");
assert.match(sellerOrdersPage, /teamAccess\.allowed/, "order managers must not receive owner-only team controls");
assert.match(dashboard, /findMarketplaceOrganizationWithAccess\("read"\)/, "active organization staff must receive a seller workspace");
assert.match(dashboard, /organizationOrders\?\.allowed/, "order navigation must be permission-gated");
assert.match(dashboard, /organizationTeam\?\.allowed/, "team navigation must be owner-only");
assert.match(organizationMigration, /CREATE POLICY "marketplace_orders_parties_read"/, "organization order visibility must be protected by RLS");
assert.match(organizationMigration, /NEW\.organization_id IS DISTINCT FROM v_organization_id/, "order organization ownership must be derived from its product");
assert.match(organizationMigration, /member_role IN \('manager', 'catalog_manager'\)/, "catalog writes must be restricted to authorized organization roles");

console.log("Role-based auth, persona dashboard and buyer order tracking regression checks passed.");
