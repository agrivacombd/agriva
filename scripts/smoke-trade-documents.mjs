import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261129161000_digital_trade_documents.sql", "utf8");
const detailPage = readFileSync("app/account/documents/[id]/page.tsx", "utf8");
const listPage = readFileSync("app/account/documents/page.tsx", "utf8");
const printButton = readFileSync("components/trade-documents/PrintDocumentButton.tsx", "utf8");

assert.match(migration, /create table if not exists public\.trade_documents/i);
assert.match(migration, /alter table public\.trade_documents enable row level security/i);
assert.match(migration, /grant select on table public\.trade_documents to authenticated/i);
assert.match(migration, /revoke all on table public\.trade_documents from public, anon, authenticated/i);
assert.match(migration, /buyer_id = \(select auth\.uid\(\)\)/i);
assert.match(migration, /seller_id = \(select auth\.uid\(\)\)/i);
assert.match(migration, /before update or delete on public\.trade_documents/i);
assert.match(migration, /after insert on public\.marketplace_orders/i);
assert.match(migration, /after insert on public\.bulk_item_awards/i);
assert.match(migration, /after insert on public\.bulk_selections/i);
assert.match(migration, /purchase_order/i);
assert.match(migration, /invoice/i);
assert.match(migration, /on conflict \(document_type, source_type, source_id, revision\) do nothing/i);
assert.match(detailPage, /\.eq\("id", id\)/);
assert.match(detailPage, /PrintDocumentButton/);
assert.match(listPage, /from\("trade_documents"\)/);
assert.match(printButton, /window\.print\(\)/);

console.log("Trade document schema, issuance, RLS, immutability, and print UI smoke checks passed.");
