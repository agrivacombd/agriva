#!/usr/bin/env node
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
for (const [name, value] of Object.entries({ baseUrl, anonKey, serviceKey })) {
  assert.ok(value, `${name} is required from isolated Supabase`);
}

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

async function authUser(label, selectedRoles) {
  const email = `cod-idempotency-${label}-${randomUUID()}@example.test`;
  const password = `CI-COD-${randomUUID()}!aA9`;
  const created = await request("/auth/v1/admin/users", {
    method: "POST", key: serviceKey, token: serviceKey,
    body: { email, password, email_confirm: true, user_metadata: { selected_roles: selectedRoles } },
  });
  assert.ok([200, 201].includes(created.response.status), `Auth user ${label} creation failed: ${created.raw}`);
  const id = created.data.id;
  const profile = await request("/rest/v1/profiles?on_conflict=id", {
    method: "POST", key: serviceKey, token: serviceKey,
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: { id, full_name: `CI ${label}`, role: selectedRoles.includes("buyer") ? "buyer" : "farmer", selected_roles: selectedRoles },
  });
  assert.ok([201, 204].includes(profile.response.status), `Profile ${label} upsert failed: ${profile.raw}`);
  const signed = await request("/auth/v1/token?grant_type=password", {
    method: "POST", body: { email, password },
  });
  assert.equal(signed.response.status, 200, `Auth sign-in ${label} failed: ${signed.raw}`);
  return { id, token: signed.data.access_token };
}

const buyer = await authUser("buyer", ["buyer"]);
const seller = await authUser("seller", ["farmer"]);
const slug = `ci-cod-idempotency-${randomUUID()}`;
const productInsert = await request("/rest/v1/products?select=id,status,stock", {
  method: "POST", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=representation" },
  body: {
    farmer_id: seller.id,
    name: "CI COD Idempotency Test Product",
    slug,
    category: "Rice",
    category_slug: "seeds-and-grains",
    subcategory_slug: "rice",
    price: 50,
    stock: 5,
    unit: "pcs",
    description: "Disposable local Supabase idempotency fixture",
    marketplace_channel: "marketplace",
    shipping_class: "packet",
    status: "active",
  },
});
assert.equal(productInsert.response.status, 201, `Product fixture creation failed: ${productInsert.raw}`);
const productId = productInsert.data[0].id;
const activate = await request(`/rest/v1/products?id=eq.${productId}`, {
  method: "PATCH", key: serviceKey, token: serviceKey,
  headers: { Prefer: "return=minimal" }, body: { status: "active", stock: 5 },
});
assert.ok([200, 204].includes(activate.response.status), `Product activation failed: ${activate.raw}`);

const shippingAddress = {
  fullName: "CI Buyer",
  phone: "+8801700000000",
  district: "Dhaka",
  upazila: "Dhanmondi",
  address: "Local Supabase idempotency test address",
};
const idempotencyKey = `ci-cod-${randomUUID()}`;
const rpcPath = "/rest/v1/rpc/finalize_marketplace_cod_order_idempotent";
const payload = { p_product_id: productId, p_quantity: 1, p_shipping_address: shippingAddress, p_idempotency_key: idempotencyKey };

const [first, replay] = await Promise.all([
  request(rpcPath, { method: "POST", token: buyer.token, body: payload }),
  request(rpcPath, { method: "POST", token: buyer.token, body: payload }),
]);
assert.equal(first.response.status, 200, `First COD checkout failed: ${first.raw}`);
assert.equal(replay.response.status, 200, `Concurrent idempotent replay failed: ${replay.raw}`);
const firstOrder = Array.isArray(first.data) ? first.data[0] : first.data;
const replayOrder = Array.isArray(replay.data) ? replay.data[0] : replay.data;
assert.ok(firstOrder?.id, "First COD checkout must return a persisted order ID");
assert.equal(replayOrder?.id, firstOrder.id, "Concurrent same buyer/key/request must return the original order");

const mismatch = await request(rpcPath, {
  method: "POST", token: buyer.token,
  body: { ...payload, p_quantity: 2 },
});
assert.ok(mismatch.response.status >= 400, "Reusing a key with a different quantity must be rejected");

const orders = await request(`/rest/v1/marketplace_orders?select=id,quantity&buyer_id=eq.${buyer.id}&product_id=eq.${productId}`, {
  key: serviceKey, token: serviceKey,
});
assert.equal(orders.response.status, 200, `Order ledger query failed: ${orders.raw}`);
assert.equal(orders.data.length, 1, "A retry must not create a duplicate COD order");

const product = await request(`/rest/v1/products?select=stock&id=eq.${productId}`, {
  key: serviceKey, token: serviceKey,
});
assert.equal(Number(product.data[0]?.stock), 4, "A replay must not decrement stock twice");

const anonAttempt = await request(rpcPath, { method: "POST", key: anonKey, token: anonKey, body: payload });
assert.ok(anonAttempt.response.status >= 400, "Anonymous callers must not execute the COD idempotency RPC");

console.log(JSON.stringify({
  test: "marketplace-cod-idempotency",
  buyer: buyer.id,
  product: productId,
  order: firstOrder.id,
  replayReturnedSameOrder: true,
  mismatchedRequestRejected: true,
  stockDecrementedOnce: true,
  anonymousRpcDenied: true,
}));
