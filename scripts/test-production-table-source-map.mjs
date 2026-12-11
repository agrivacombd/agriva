import test from "node:test";
import assert from "node:assert/strict";
import { validateProductionTableSourceMap } from "./validate-production-table-source-map.mjs";

const header=["production_table","candidate_create_source_path","source_ref","source_commit","source_blob_sha","source_status","related_followup_migrations","evidence_notes","review_disposition"];
const sha="a".repeat(40);
function csv(rows){return [header,...rows].map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n")+"\n";}
const good=(name)=>[name,"supabase/migrations/example.sql","main",sha,sha,"main candidate","","DDL evidence","candidate_unreviewed"];

test("accepts a complete candidate-only table map",()=>{
 const names=["alpha","beta"];
 const result=validateProductionTableSourceMap({csv:csv(names.map(good)),expectedTables:names});
 assert.deepEqual(result.errors,[]);
 assert.equal(result.count,2);
});
test("rejects duplicate table names",()=>{
 const result=validateProductionTableSourceMap({csv:csv([good("alpha"),good("alpha")]),expectedTables:["alpha","beta"]});
 assert.ok(result.errors.some(x=>x.includes("duplicate table alpha")));
});
test("rejects missing or unexpected tables",()=>{
 const result=validateProductionTableSourceMap({csv:csv([good("alpha"),good("gamma")]),expectedTables:["alpha","beta"]});
 assert.ok(result.errors.some(x=>x.includes("Missing expected Production-only table: beta")));
 assert.ok(result.errors.some(x=>x.includes("Unexpected table in source map: gamma")));
});
test("rejects incomplete source provenance and any promoted disposition",()=>{
 const bad=good("alpha");bad[4]="not-a-sha";bad[8]="verified";
 const result=validateProductionTableSourceMap({csv:csv([bad]),expectedTables:["alpha"]});
 assert.ok(result.errors.some(x=>x.includes("source_blob_sha")));
 assert.ok(result.errors.some(x=>x.includes("must remain candidates")));
});
test("rejects malformed headers",()=>{
 const result=validateProductionTableSourceMap({csv:'"bad","header"\n"x","y"\n'});
 assert.ok(result.errors.includes("Production table source map header is invalid."));
});
