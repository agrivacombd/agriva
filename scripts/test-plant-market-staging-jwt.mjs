import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const url = (process.env.STAGING_SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = process.env.STAGING_SUPABASE_ANON_KEY;
const serviceKey = process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY;
for (const [name, value] of Object.entries({ url, anonKey, serviceKey })) {
  assert.ok(value, `${name} environment variable is required`);
}

const createdUsers = [];
const createdRows = { reports: [], audits: [], reviews: [], items: [], orders: [], products: [], profiles: [] };

async function request(path, { method = "GET", key = serviceKey, token = key, body, prefer = "return=representation" } = {}) {
  const response = await fetch(`${url}${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: response.status, data, text };
}

async function createUser(role) {
  const suffix = randomUUID();
  const email = `agriva-plant-review-runtime-${role}-${suffix}@example.test`;
  const password = `Runtime-Only-${randomUUID()}!Aa9`;
  const created = await request("/auth/v1/admin/users", {
    method: "POST",
    body: { email, password, email_confirm: true },
  });
  assert.ok([200, 201].includes(created.status), `Auth user creation failed: ${created.text}`);
  const id = created.data.id;
  createdUsers.push(id);

  const profile = await request("/rest/v1/profiles?on_conflict=id", {
    method: "POST",
    body: { id, role, full_name: `Synthetic Plant Review ${role}` },
    prefer: "resolution=merge-duplicates,return=minimal",
  });
  assert.ok([200, 201, 204].includes(profile.status), `Profile setup failed: ${profile.text}`);
  createdRows.profiles.push(id);

  const signedIn = await request("/auth/v1/token?grant_type=password", {
    method: "POST", key: anonKey, token: anonKey, body: { email, password },
  });
  assert.equal(signedIn.status, 200, `JWT sign-in failed: ${signedIn.text}`);
  return { id, token: signedIn.data.access_token };
}

async function insert(table, row) {
  const result = await request(`/rest/v1/${table}`, { method: "POST", body: row });
  assert.ok([200, 201].includes(result.status), `Insert into ${table} failed: ${result.text}`);
  const id = result.data?.[0]?.id || row.id;
  assert.ok(id, `Insert into ${table} did not return an id`);
  const key = ({ plant_market_products: "products", plant_market_orders: "orders", plant_market_order_items: "items", plant_market_product_reviews: "reviews", plant_market_product_review_reports: "reports" })[table];
  createdRows[key].push(id);
  return id;
}

async function rpc(name, args, token) {
  return request(`/rest/v1/rpc/${name}`, { method: "POST", key: anonKey, token, body: args });
}

async function cleanup() {
  const deleteRows = async (table, ids) => {
    for (const id of [...ids].reverse()) {
      const result = await request(`/rest/v1/${table}?id=eq.${id}`, { method: "DELETE", prefer: "return=minimal" });
      assert.ok([200, 204].includes(result.status), `Cleanup failed for ${table}/${id}: ${result.text}`);
    }
  };
  if (createdRows.reviews.length) {
    const reviewIds = createdRows.reviews.join(",");
    const auditCleanup = await request(`/rest/v1/plant_market_product_review_moderation_audit?review_id=in.(${reviewIds})`, { method: "DELETE", prefer: "return=minimal" });
    assert.ok([200, 204].includes(auditCleanup.status), `Audit cleanup failed: ${auditCleanup.text}`);
  }
  await deleteRows("plant_market_product_review_reports", createdRows.reports);
  await deleteRows("plant_market_product_reviews", createdRows.reviews);
  await deleteRows("plant_market_order_items", createdRows.items);
  await deleteRows("plant_market_orders", createdRows.orders);
  await deleteRows("plant_market_products", createdRows.products);
  await deleteRows("profiles", createdRows.profiles);
  for (const id of [...createdUsers].reverse()) {
    const result = await request(`/auth/v1/admin/users/${id}`, { method: "DELETE" });
    assert.ok([200, 204].includes(result.status), `Auth cleanup failed for temporary user ${id}: ${result.text}`);
  }
}

let testError;
try {
  const admin = await createUser("admin");
  const member = await createUser("farmer");
  const productId = await insert("plant_market_products", {
    seller_id: admin.id, name: "Synthetic runtime test plant", slug: `runtime-test-${randomUUID()}`,
    category: "plants", category_slug: "plants", price: 100, stock: 3, status: "active",
  });
  const orderId = await insert("plant_market_orders", {
    checkout_id: randomUUID(), buyer_id: member.id, seller_id: admin.id, total_amount: 100,
    status: "completed", payment_method: "cod", payment_status: "pending",
    shipping_address: { name: "Synthetic QA", address: "Staging test only" },
  });
  const itemId = await insert("plant_market_order_items", {
    order_id: orderId, product_id: productId, product_name: "Synthetic runtime test plant",
    quantity: 1, unit_price: 100, line_total: 100,
  });
  const reviewId = await insert("plant_market_product_reviews", {
    product_id: productId, order_item_id: itemId, buyer_id: member.id,
    rating: 5, review: "Synthetic staging review for authorization verification.", status: "published",
  });
  const reportId = await insert("plant_market_product_review_reports", {
    review_id: reviewId, reporter_id: member.id, reason: "other", details: "Synthetic staging authorization report.",
  });

  const deniedModeration = await rpc("admin_moderate_plant_market_product_review", {
    p_review_id: reviewId, p_action: "hide", p_reason: "Must be denied for non-admin.",
  }, member.token);
  assert.equal(deniedModeration.status, 403, `Non-admin moderation should be denied; got ${deniedModeration.status}: ${deniedModeration.text}`);

  const deniedResolution = await rpc("admin_resolve_plant_market_product_review_report", {
    p_report_id: reportId, p_status: "resolved", p_note: "Must be denied for non-admin.",
  }, member.token);
  assert.equal(deniedResolution.status, 403, `Non-admin report resolution should be denied; got ${deniedResolution.status}: ${deniedResolution.text}`);

  const hidden = await rpc("admin_moderate_plant_market_product_review", {
    p_review_id: reviewId, p_action: "hide", p_reason: "Synthetic runtime authorization test.",
  }, admin.token);
  assert.equal(hidden.status, 200, `Admin moderation should succeed: ${hidden.text}`);
  assert.equal(hidden.data, true);

  const restored = await rpc("admin_moderate_plant_market_product_review", {
    p_review_id: reviewId, p_action: "restore", p_reason: "Synthetic runtime restore test.",
  }, admin.token);
  assert.equal(restored.status, 200, `Admin restore should succeed: ${restored.text}`);
  assert.equal(restored.data, true);

  const resolved = await rpc("admin_resolve_plant_market_product_review_report", {
    p_report_id: reportId, p_status: "resolved", p_note: "Synthetic runtime report resolution test.",
  }, admin.token);
  assert.equal(resolved.status, 200, `Admin report resolution should succeed: ${resolved.text}`);
  assert.equal(resolved.data, true);

  const reviewCheck = await request(`/rest/v1/plant_market_product_reviews?id=eq.${reviewId}&select=status,moderated_by`);
  assert.equal(reviewCheck.status, 200);
  assert.equal(reviewCheck.data[0]?.status, "published");
  assert.equal(reviewCheck.data[0]?.moderated_by, admin.id);
  const reportCheck = await request(`/rest/v1/plant_market_product_review_reports?id=eq.${reportId}&select=status,resolved_by`);
  assert.equal(reportCheck.status, 200);
  assert.equal(reportCheck.data[0]?.status, "resolved");
  assert.equal(reportCheck.data[0]?.resolved_by, admin.id);
} catch (error) {
  testError = error;
} finally {
  try { await cleanup(); } catch (cleanupError) {
    if (testError) testError.message += `; cleanup error: ${cleanupError.message}`;
    else testError = cleanupError;
  }
}
if (testError) throw testError;

console.log(JSON.stringify({
  status: "passed",
  nonAdminModeration: "denied",
  nonAdminReportResolution: "denied",
  adminHideRestore: "allowed",
  adminReportResolution: "allowed",
  temporaryAuthUsersDeleted: createdUsers.length,
  temporaryDatabaseRowsDeleted: Object.values(createdRows).reduce((sum, rows) => sum + rows.length, 0),
}, null, 2));
