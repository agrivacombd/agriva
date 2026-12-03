#!/usr/bin/env node
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
for (const [name, value] of Object.entries({ baseUrl, anonKey, serviceKey })) assert.ok(value, `${name} is required from isolated Supabase`);

async function request(path, { method = "GET", key = anonKey, token = key, body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const raw = await response.text();
  let data = raw;
  try { data = raw ? JSON.parse(raw) : null; } catch {}
  return { response, data, raw };
}

async function user(label) {
  const email = `org-market-${label}-${randomUUID()}@example.test`;
  const password = `Local-Org-Market-${randomUUID()}!aA9`;
  const created = await request("/auth/v1/admin/users", {
    method: "POST", key: serviceKey, token: serviceKey,
    body: { email, password, email_confirm: true },
  });
  assert.ok([200, 201].includes(created.response.status), `Auth user ${label} creation failed: ${created.raw}`);
  const id = created.data.id;
  const profile = await request("/rest/v1/profiles", {
    method: "POST", key: serviceKey, token: serviceKey,
    headers: { Prefer: "return=minimal" },
    body: { id, role: "user", full_name: `Synthetic ${label}` },
  });
  assert.equal(profile.response.status, 201, `Profile ${label} creation failed: ${profile.raw}`);
  const signed = await request("/auth/v1/token?grant_type=password", {
    method: "POST", body: { email, password },
  });
  assert.equal(signed.response.status, 200, `Auth sign-in ${label} failed: ${signed.raw}`);
  return { id, token: signed.data.access_token };
}

async function rpc(actor, permission) {
  const result = await request("/rest/v1/rpc/can_manage_organization_marketplace", {
    method: "POST", token: actor.token,
    body: { p_organization_id: organizationId, p_permission: permission },
  });
  assert.equal(result.response.status, 200, `Permission RPC failed: ${result.raw}`);
  return result.data;
}

const [owner, manager, catalog, orderManager, staff, accountant, outsider, buyer, personalSeller] = await Promise.all([
  user("owner"), user("manager"), user("catalog"), user("order"), user("staff"), user("accountant"), user("outsider"), user("buyer"), user("personal-seller"),
]);
const personalRole = await request("/rest/v1/user_role_memberships", {
  method: "POST", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=minimal" }, body: { user_id: personalSeller.id, role: "farmer" },
});
assert.ok([201, 204].includes(personalRole.response.status), `Personal seller role seed failed: ${personalRole.raw}`);

const org = await request("/rest/v1/organizations?select=id", {
  method: "POST", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=representation" },
  body: { owner_id: owner.id, name: "Synthetic Verified Marketplace Org", organization_type: "company", status: "verified" },
});
assert.equal(org.response.status, 201, `Organization seed failed: ${org.raw}`);
const organizationId = org.data[0].id;

const grants = await request("/rest/v1/user_module_grants", {
  method: "POST", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=minimal" },
  body: ["read", "create"].map(permission => ({
    user_id: owner.id, module: "marketplace", permission,
    scope_type: "organization", scope_id: organizationId, status: "active",
  })),
});
assert.equal(grants.response.status, 201, `Marketplace grant seed failed: ${grants.raw}`);

const members = await request("/rest/v1/organization_members", {
  method: "POST", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=minimal" },
  body: [
    [manager, "manager"], [catalog, "catalog_manager"], [orderManager, "order_manager"],
    [staff, "staff"], [accountant, "accountant"],
  ].map(([actor, member_role]) => ({
    organization_id: organizationId, user_id: actor.id, member_role, status: "active", invited_by: owner.id,
  })),
});
assert.equal(members.response.status, 201, `Organization member seed failed: ${members.raw}`);

assert.equal(await rpc(owner, "manage_members"), true, "owner must manage team");
assert.equal(await rpc(manager, "manage_catalog"), true, "manager must manage catalogue");
assert.equal(await rpc(manager, "manage_orders"), true, "manager must manage orders");
assert.equal(await rpc(manager, "manage_members"), false, "manager must not manage team");
assert.equal(await rpc(catalog, "manage_catalog"), true, "catalog manager must manage catalogue");
assert.equal(await rpc(catalog, "manage_orders"), false, "catalog manager must not read/manage orders");
assert.equal(await rpc(orderManager, "manage_orders"), true, "order manager must manage orders");
assert.equal(await rpc(orderManager, "manage_catalog"), false, "order manager must not edit catalogue");
assert.equal(await rpc(staff, "read"), true, "staff must read organization catalogue");
assert.equal(await rpc(staff, "manage_catalog"), false, "staff must not edit catalogue");
assert.equal(await rpc(accountant, "manage_finance"), true, "accountant must receive finance capability");
assert.equal(await rpc(accountant, "manage_orders"), false, "accountant must not manage orders");
assert.equal(await rpc(outsider, "read"), false, "unrelated user must not access organization");

const productPayload = actor => ({
  farmer_id: owner.id, organization_id: organizationId, created_by: actor.id,
  name: "Synthetic Organic Rice", slug: `synthetic-organic-rice-${actor.id.slice(0, 8)}`,
  category: "Rice", category_slug: "seeds-and-grains", subcategory_slug: "rice",
  price: 85, stock: 40, unit: "kg", description: "Synthetic CI-only product",
  marketplace_channel: "marketplace", status: "draft",
});
const createdProduct = await request("/rest/v1/products?select=id,status,farmer_id,organization_id,created_by", {
  method: "POST", token: manager.token,
  headers: { Prefer: "return=representation" }, body: productPayload(manager),
});
assert.equal(createdProduct.response.status, 201, `Manager product create failed: ${createdProduct.raw}`);
const product = createdProduct.data[0];
assert.equal(product.status, "draft", "organization product must remain a moderation draft");
assert.equal(product.farmer_id, owner.id, "organization product owner must remain the verified owner");
assert.equal(product.created_by, manager.id, "creator attribution must identify the staff member");

// Legacy individual Farmer/Seller listings must remain usable without an organization.
const personalProduct = await request("/rest/v1/products?select=id,status,farmer_id,organization_id,created_by", {
  method: "POST", token: personalSeller.token,
  headers: { Prefer: "return=representation" },
  body: {
    farmer_id: personalSeller.id, organization_id: null, created_by: personalSeller.id,
    name: "Synthetic Personal Seller Product", slug: `synthetic-personal-${personalSeller.id.slice(0, 8)}`,
    category: "Rice", category_slug: "seeds-and-grains", subcategory_slug: "rice",
    price: 75, stock: 12, unit: "kg", description: "Personal seller regression fixture",
    marketplace_channel: "marketplace", status: "draft",
  },
});
assert.equal(personalProduct.response.status, 201, `Personal seller product create failed: ${personalProduct.raw}`);
const personalProductRow = personalProduct.data[0];
assert.equal(personalProductRow.farmer_id, personalSeller.id, "personal seller must retain own farmer_id");
assert.equal(personalProductRow.organization_id, null, "personal seller product must remain unscoped to an organization");
const personalUpdate = await request(`/rest/v1/products?id=eq.${personalProductRow.id}&select=id,name`, {
  method: "PATCH", token: personalSeller.token,
  headers: { Prefer: "return=representation" }, body: { name: "Synthetic Personal Seller Product Updated" },
});
assert.equal(personalUpdate.response.status, 200, `Personal seller product update failed: ${personalUpdate.raw}`);
assert.equal(personalUpdate.data.length, 1, "personal seller must update their own product");
const outsiderPersonalInsert = await request("/rest/v1/products", {
  method: "POST", token: outsider.token,
  headers: { Prefer: "return=representation" },
  body: {
    farmer_id: outsider.id, organization_id: null, created_by: outsider.id,
    name: "Unauthorized Personal Product", slug: `unauthorized-personal-${outsider.id.slice(0, 8)}`,
    category: "Rice", category_slug: "seeds-and-grains", subcategory_slug: "rice",
    price: 75, stock: 12, unit: "kg", description: "Must be rejected",
    marketplace_channel: "marketplace", status: "draft",
  },
});
assert.ok(outsiderPersonalInsert.response.status >= 400, "unverified outsider must not create a personal Marketplace product");

const staffInsert = await request("/rest/v1/products", {
  method: "POST", token: staff.token, body: productPayload(staff),
});
assert.ok(staffInsert.response.status >= 400, "read-only staff must not create products");

const catalogProduct = await request("/rest/v1/products?select=id", {
  method: "POST", token: catalog.token,
  headers: { Prefer: "return=representation" }, body: productPayload(catalog),
});
assert.equal(catalogProduct.response.status, 201, `Catalog manager product create failed: ${catalogProduct.raw}`);

const changed = await request(`/rest/v1/products?id=eq.${product.id}&select=id,name`, {
  method: "PATCH", token: catalog.token,
  headers: { Prefer: "return=representation" }, body: { name: "Synthetic Organic Rice Updated" },
});
assert.equal(changed.response.status, 200, `Catalog manager product update failed: ${changed.raw}`);
assert.equal(changed.data.length, 1, "authorized product update must affect exactly one row");

const takeover = await request(`/rest/v1/products?id=eq.${product.id}`, {
  method: "PATCH", token: manager.token,
  headers: { Prefer: "return=minimal" }, body: { farmer_id: manager.id },
});
assert.ok(takeover.response.status >= 400, "staff must not transfer product ownership");

const forbiddenUpdate = await request(`/rest/v1/products?id=eq.${product.id}&select=id,name`, {
  method: "PATCH", token: staff.token,
  headers: { Prefer: "return=representation" }, body: { name: "Unauthorized edit" },
});
assert.equal(forbiddenUpdate.response.status, 200, `RLS should safely hide unauthorized update target: ${forbiddenUpdate.raw}`);
assert.equal(forbiddenUpdate.data.length, 0, "read-only staff update must affect zero rows");
const unchangedProduct = await request(`/rest/v1/products?id=eq.${product.id}&select=name`, { key: serviceKey, token: serviceKey });
assert.equal(unchangedProduct.data[0].name, "Synthetic Organic Rice Updated", "read-only staff update must not mutate the product");

const seededOrder = await request("/rest/v1/marketplace_orders?select=id,organization_id", {
  method: "POST", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=representation" },
  body: { buyer_id: buyer.id, farmer_id: owner.id, product_id: product.id, quantity: 2, status: "pending", payment_status: "pending" },
});
assert.equal(seededOrder.response.status, 201, `Order seed failed: ${seededOrder.raw}`);
const order = seededOrder.data[0];
assert.equal(order.organization_id, organizationId, "order scope must be copied from its product");

const visibleOrders = await request(`/rest/v1/marketplace_orders?id=eq.${order.id}&select=id,status`, { token: orderManager.token });
assert.equal(visibleOrders.response.status, 200, visibleOrders.raw);
assert.equal(visibleOrders.data.length, 1, "order manager must see organization orders");
const hiddenOrders = await request(`/rest/v1/marketplace_orders?id=eq.${order.id}&select=id`, { token: staff.token });
assert.equal(hiddenOrders.response.status, 200, hiddenOrders.raw);
assert.equal(hiddenOrders.data.length, 0, "read-only staff must not see customer orders");
const hiddenCatalogOrders = await request(`/rest/v1/marketplace_orders?id=eq.${order.id}&select=id`, { token: catalog.token });
assert.equal(hiddenCatalogOrders.data.length, 0, "catalog manager must not see customer orders");

const progressed = await request("/rest/v1/rpc/set_marketplace_order_status", {
  method: "POST", token: orderManager.token, body: { p_order_id: order.id, p_status: "processing" },
});
assert.equal(progressed.response.status, 200, `Order manager could not advance fulfillment: ${progressed.raw}`);
assert.equal(progressed.data.status, "processing");

const prohibitedCancel = await request("/rest/v1/rpc/set_marketplace_order_status", {
  method: "POST", token: orderManager.token, body: { p_order_id: order.id, p_status: "cancelled" },
});
assert.ok(prohibitedCancel.response.status >= 400, "organization order manager must not cancel/refund an order");

const finalOrder = await request(`/rest/v1/marketplace_orders?id=eq.${order.id}&select=status`, {
  key: serviceKey, token: serviceKey,
});
assert.equal(finalOrder.data[0].status, "processing", "prohibited cancellation must not mutate order state");

const personalOrderSeed = await request("/rest/v1/marketplace_orders?select=id,organization_id", {
  method: "POST", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=representation" },
  body: { buyer_id: buyer.id, farmer_id: personalSeller.id, product_id: personalProductRow.id, quantity: 1, status: "pending", payment_status: "pending" },
});
assert.equal(personalOrderSeed.response.status, 201, `Personal seller order seed failed: ${personalOrderSeed.raw}`);
const personalOrder = personalOrderSeed.data[0];
assert.equal(personalOrder.organization_id, null, "personal order must not be assigned to an organization");
const personalVisibleOrder = await request(`/rest/v1/marketplace_orders?id=eq.${personalOrder.id}&select=id,status`, { token: personalSeller.token });
assert.equal(personalVisibleOrder.data.length, 1, "personal seller must see own order");
const personalProgress = await request("/rest/v1/rpc/set_marketplace_order_status", {
  method: "POST", token: personalSeller.token, body: { p_order_id: personalOrder.id, p_status: "processing" },
});
assert.equal(personalProgress.response.status, 200, `Personal seller must advance own fulfillment: ${personalProgress.raw}`);

console.log(JSON.stringify({
  status: "passed",
  checks: {
    ownerManagerCatalogOrderStaffAccountantOutsiderPermissions: "passed",
    authorizedProductCreateAndUpdate: "passed",
    readOnlyAndCrossCapabilityProductDenials: "passed",
    immutableProductOwnershipAndCreator: "passed",
    orderOrganizationSnapshotAndRls: "passed",
    orderFulfillmentAdvanceAndCancelDenial: "passed",
  },
  syntheticUsers: 9,
  productId: product.id,
  orderId: order.id,
}, null, 2));
