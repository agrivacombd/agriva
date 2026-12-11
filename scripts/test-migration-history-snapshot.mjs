import test from "node:test";
import assert from "node:assert/strict";
import { validateHistorySnapshot } from "./validate-migration-history-snapshot.mjs";

const HEADER = ["environment","version","stored_name","source_relationship","source_path","review_disposition"];
function csv(rows) {
  return [HEADER,...rows].map(row=>row.map(value=>`"${String(value).replaceAll('"','""')}"`).join(",")).join("\n")+"\n";
}
const prod = ["production","20261022212109","028_admin_bootstrap_product_creation","db_only_unresolved","","unresolved"];
const prodKnown = ["production","20261130072030","admin_seller_lifecycle_controls","unknown","","unreviewed"];
const stage = ["staging","20261209220059","20261210160000_direct_cod_collection_ledger","unknown","","unreviewed"];
const expectedCounts = {production:2,staging:1};

test("accepts complete point-in-time Production and Staging history inventory",()=>{
  const result=validateHistorySnapshot({csv:csv([prod,prodKnown,stage]),expectedCounts});
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.counts,expectedCounts);
  assert.equal(result.dbOnlyRows,1);
});

test("rejects duplicate migration versions within an environment",()=>{
  const result=validateHistorySnapshot({csv:csv([prod,prodKnown,["production",prodKnown[1],"duplicate","unknown","","unreviewed"],stage]),expectedCounts:{production:3,staging:1}});
  assert.ok(result.errors.some(error=>error.includes("duplicate production version")));
});

test("rejects a missing history entry",()=>{
  const result=validateHistorySnapshot({csv:csv([prod,stage]),expectedCounts});
  assert.ok(result.errors.some(error=>error.includes("Expected 2 production history rows; found 1.")));
});

test("rejects unreviewed source path or unsupported relationship",()=>{
  const bad=["staging","20261209220060","fixture","exact","supabase/migrations/fixture.sql","unreviewed"];
  const result=validateHistorySnapshot({csv:csv([prod,prodKnown,bad]),expectedCounts});
  assert.ok(result.errors.some(error=>error.includes("source_path must remain blank")));
  assert.ok(result.errors.some(error=>error.includes("unsupported relationship exact")));
});

test("rejects malformed headers",()=>{
  const result=validateHistorySnapshot({csv:'"wrong","header"\n"x","y"\n'});
  assert.ok(result.errors.includes("History snapshot header does not match the required schema."));
});
