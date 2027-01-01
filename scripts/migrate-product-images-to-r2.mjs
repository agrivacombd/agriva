#!/usr/bin/env node
/**
 * Safely migrate public Marketplace and Plant Market product image URLs
 * from Supabase Storage to Cloudflare R2.
 *
 * Default mode is dry-run. Pass --apply to copy, verify, then update rows.
 * Required environment variables: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 * R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME,
 * R2_PUBLIC_URL.
 *
 * Run: node --env-file=.env.local scripts/migrate-product-images-to-r2.mjs
 * Apply: node --env-file=.env.local scripts/migrate-product-images-to-r2.mjs --apply
 */
import { createHash, createHmac, randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";

const APPLY = process.argv.includes("--apply");
const required = [
  "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME", "R2_PUBLIC_URL",
];
for (const key of required) if (!process.env[key]) throw new Error(`Missing environment variable: ${key}`);

const SUPABASE_URL = process.env.SUPABASE_URL.replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const R2_BUCKET = process.env.R2_BUCKET_NAME;
const PUBLIC_BASE = process.env.R2_PUBLIC_URL.replace(/\/$/, "");
const R2_HOST = `${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
const BACKUP = [];
const mapping = new Map();

const sha256 = value => createHash("sha256").update(value).digest("hex");
const hmac = (key, value) => createHmac("sha256", key).update(value).digest();
const encodePath = value => value.split("/").map(part => encodeURIComponent(part)).join("/");

function r2Url(key) {
  return new URL(encodePath(key), PUBLIC_BASE + "/").toString();
}

async function supabaseRequest(path, init = {}) {
  const response = await fetch(SUPABASE_URL + path, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      ...(init.body ? { "Content-Type": "application/json", Prefer: "return=minimal" } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) throw new Error(`Supabase ${init.method || "GET"} ${path} failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
  if (response.status === 204) return null;
  return response.json();
}

async function loadRows(table, select) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await supabaseRequest(`/rest/v1/${table}?select=${encodeURIComponent(select)}&limit=1000&offset=${offset}`);
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
}

function sourceDetails(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.origin !== new URL(SUPABASE_URL).origin) return null;
  const match = url.pathname.match(/^\/storage\/v1\/object\/public\/(product-images|plant-product-images)\/(.+)$/);
  if (!match || url.search || url.hash) return null;
  const bucket = match[1];
  const objectPath = match[2].split("/").map(decodeURIComponent).join("/");
  const prefix = bucket === "product-images" ? "marketplace" : "plant-market";
  return { url: url.toString(), bucket, objectPath, key: `${prefix}/${objectPath}` };
}

async function fetchSource(details) {
  const response = await fetch(details.url, { redirect: "error", cache: "no-store" });
  if (!response.ok) throw new Error(`Source download failed (${response.status}): ${details.url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 30 * 1024 * 1024) throw new Error(`Unexpected image size: ${details.url}`);
  return {
    bytes,
    contentType: (response.headers.get("content-type") || "application/octet-stream").split(";")[0],
    digest: sha256(bytes),
  };
}

async function putR2(key, bytes, contentType) {
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const canonicalUri = `/${encodeURIComponent(R2_BUCKET)}/${encodePath(key)}`;
  const payloadHash = sha256(bytes);
  const headers = {
    "content-type": contentType,
    host: R2_HOST,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  const signedHeaders = Object.keys(headers).sort().join(";");
  const canonicalHeaders = Object.keys(headers).sort().map(name => `${name}:${headers[name].trim()}\n`).join("");
  const canonicalRequest = ["PUT", canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");
  const dateKey = hmac("AWS4" + process.env.R2_SECRET_ACCESS_KEY, dateStamp);
  const regionKey = hmac(dateKey, "auto");
  const serviceKey = hmac(regionKey, "s3");
  const signingKey = hmac(serviceKey, "aws4_request");
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  const authorization = `AWS4-HMAC-SHA256 Credential=${process.env.R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const response = await fetch(`https://${R2_HOST}${canonicalUri}`, {
    method: "PUT",
    headers: { ...headers, Authorization: authorization },
    body: new Uint8Array(bytes),
  });
  if (!response.ok) throw new Error(`R2 PUT failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
}

async function verifyR2(url, expectedDigest) {
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.ok) {
        const actual = sha256(Buffer.from(await response.arrayBuffer()));
        if (actual === expectedDigest) return;
      }
    } catch { /* retry propagation/network failures */ }
    await new Promise(resolve => setTimeout(resolve, attempt * 700));
  }
  throw new Error(`R2 public URL verification failed: ${url}`);
}

function replaceDeep(value) {
  if (typeof value === "string") return mapping.get(value) || value;
  if (Array.isArray(value)) return value.map(replaceDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, replaceDeep(child)]));
  }
  return value;
}

function mapRow(table, row) {
  if (table === "products") {
    return {
      image_url: replaceDeep(row.image_url),
      image_urls: replaceDeep(row.image_urls || []),
      image_variants: replaceDeep(row.image_variants || []),
    };
  }
  return {
    image_url: replaceDeep(row.image_url),
    images: replaceDeep(row.images || []),
    image_urls: replaceDeep(row.image_urls || []),
  };
}

async function updateRow(table, id, body) {
  await supabaseRequest(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

const [products, plants] = await Promise.all([
  loadRows("products", "id,image_url,image_urls,image_variants"),
  loadRows("plant_market_products", "id,image_url,images,image_urls"),
]);
const records = [
  ...products.map(row => ({ table: "products", row })),
  ...plants.map(row => ({ table: "plant_market_products", row })),
];

for (const { row } of records) {
  const values = [
    row.image_url,
    ...(row.image_urls || []),
    ...(row.images || []),
  ];
  for (const value of values) {
    if (typeof value !== "string" || !value) continue;
    const details = sourceDetails(value);
    if (details) mapping.set(value, r2Url(details.key));
    else if (value.includes(".supabase.co/storage/v1/object/")) {
      throw new Error(`Unrecognized Supabase Storage image URL; aborting before changes: ${value}`);
    }
  }
  if (Array.isArray(row.image_variants)) {
    for (const variant of row.image_variants) {
      for (const field of ["image_url", "card_url", "thumbnail_url"]) {
        const value = variant?.[field];
        if (typeof value !== "string" || !value) continue;
        const details = sourceDetails(value);
        if (details) mapping.set(value, r2Url(details.key));
        else if (value.includes(".supabase.co/storage/v1/object/")) {
          throw new Error(`Unrecognized variant image URL; aborting before changes: ${value}`);
        }
      }
    }
  }
}

const marketplaceCount = [...mapping.keys()].filter(value => value.includes("/product-images/")).length;
const plantCount = [...mapping.keys()].filter(value => value.includes("/plant-product-images/")).length;
console.log(JSON.stringify({
  mode: APPLY ? "APPLY" : "DRY RUN",
  marketplaceRows: products.length,
  plantMarketRows: plants.length,
  uniquePublicImages: mapping.size,
  marketplaceBucketImages: marketplaceCount,
  plantMarketBucketImages: plantCount,
  note: "Private product-image-originals original_path metadata is retained in Supabase for rollback; only public delivery images are migrated.",
}, null, 2));

if (!APPLY) {
  console.log("Dry run only. Re-run with --apply after reviewing the counts.");
  process.exit(0);
}

const uploadedDigests = new Map();
for (const [oldUrl, newUrl] of mapping) {
  const details = sourceDetails(oldUrl);
  const { bytes, contentType, digest } = await fetchSource(details);
  await putR2(details.key, bytes, contentType);
  await verifyR2(newUrl, digest);
  uploadedDigests.set(oldUrl, digest);
  console.log(`Verified ${uploadedDigests.size}/${mapping.size}: ${details.key}`);
}

const backupName = `r2-product-image-migration-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
for (const { table, row } of records) {
  BACKUP.push({ table, id: row.id, before: mapRow(table, row), after: mapRow(table, row) });
  BACKUP[BACKUP.length - 1].after = mapRow(table, row);
}
for (const entry of BACKUP) {
  const record = records.find(item => item.table === entry.table && item.row.id === entry.id);
  entry.after = mapRow(entry.table, record.row);
}
await writeFile(backupName, JSON.stringify(BACKUP, null, 2), { flag: "wx" });

const updated = [];
try {
  for (const { table, row } of records) {
    const after = mapRow(table, row);
    const before = mapRow(table, { ...row, image_url: row.image_url, image_urls: row.image_urls, images: row.images, image_variants: row.image_variants });
    if (JSON.stringify(after) === JSON.stringify(before)) continue;
    const oldValues = table === "products"
      ? { image_url: row.image_url, image_urls: row.image_urls || [], image_variants: row.image_variants || [] }
      : { image_url: row.image_url, images: row.images || [], image_urls: row.image_urls || [] };
    await updateRow(table, row.id, after);
    updated.push({ table, id: row.id, before: oldValues });
    console.log(`Updated ${table} ${row.id}`);
  }
} catch (error) {
  console.error("Database update failed; attempting automatic rollback.");
  for (const entry of updated.reverse()) {
    try { await updateRow(entry.table, entry.id, entry.before); }
    catch (rollbackError) { console.error("ROLLBACK FAILED", entry.table, entry.id, rollbackError); }
  }
  throw error;
}

console.log(JSON.stringify({
  success: true,
  verifiedObjects: uploadedDigests.size,
  updatedRows: updated.length,
  backupFile: backupName,
  oldSupabaseObjects: "retained; do not delete until live-site verification and rollback window have passed",
}, null, 2));
