import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./validate-migration-provenance-manifest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_FILE = "docs/database/production-missing-table-source-map.csv";
const HEADER = ["production_table","candidate_create_source_path","source_ref","source_commit","source_blob_sha","source_status","related_followup_migrations","evidence_notes","review_disposition"];
const EXPECTED_TABLES = [
"admin_feature_permission_grants","admin_seller_access_controls","bulk_invitations","bulk_item_awards","bulk_item_offers","bulk_public_listings","bulk_quotes","bulk_request_items","bulk_requests","bulk_selections","bulk_wholesalers","buyer_demand_rfq_conversions","crop_health_feed","crop_health_feed_slug_registry","marketplace_order_idempotency","order_sms_outbox","plant_market_product_review_moderation_audit","plant_market_product_review_reports","plant_market_product_reviews","plant_market_seller_public_profiles","product_form_feature_audit","product_form_feature_settings","product_rank_daily_metrics","product_rank_events","product_seed_details","seed_category_content_sections","seed_crop_guides","seo_landing_pages","site_integration_audit","site_integrations"
];

export function validateProductionTableSourceMap({ csv, expectedTables = EXPECTED_TABLES }) {
  const rows = parseCsv(csv);
  const errors = [];
  if (rows.length < 2 || rows[0].length !== HEADER.length || rows[0].some((v,i)=>v!==HEADER[i])) {
    return { errors: ["Production table source map header is invalid."], count: 0 };
  }
  const records = rows.slice(1).map((values,index)=>{
    if (values.length !== HEADER.length) errors.push(`Row ${index+2}: expected ${HEADER.length} columns.`);
    return Object.fromEntries(HEADER.map((key,column)=>[key,values[column]??""]));
  });
  const seen = new Set();
  for (const [index,row] of records.entries()) {
    const line=index+2;
    if (!row.production_table.trim()) errors.push(`Row ${line}: production_table is required.`);
    if (seen.has(row.production_table)) errors.push(`Row ${line}: duplicate table ${row.production_table}.`);
    seen.add(row.production_table);
    if (!row.candidate_create_source_path.startsWith("supabase/migrations/") || !row.candidate_create_source_path.endsWith(".sql")) errors.push(`Row ${line}: candidate source path is invalid.`);
    if (!row.source_ref.trim()) errors.push(`Row ${line}: source_ref is required.`);
    if (!/^[a-f0-9]{40}$/i.test(row.source_commit)) errors.push(`Row ${line}: source_commit must be a full Git SHA.`);
    if (!/^[a-f0-9]{40}$/i.test(row.source_blob_sha)) errors.push(`Row ${line}: source_blob_sha must be a full Git blob SHA.`);
    if (!row.source_status.trim() || !row.evidence_notes.trim()) errors.push(`Row ${line}: source status and evidence notes are required.`);
    if (!row.review_disposition.startsWith("candidate_")) errors.push(`Row ${line}: source map entries must remain candidates until reviewed.`);
  }
  for (const table of expectedTables) if (!seen.has(table)) errors.push(`Missing expected Production-only table: ${table}.`);
  for (const table of seen) if (!expectedTables.includes(table)) errors.push(`Unexpected table in source map: ${table}.`);
  if (records.length !== expectedTables.length) errors.push(`Expected ${expectedTables.length} rows; found ${records.length}.`);
  return { errors, count: records.length };
}

async function main() {
  const file=path.resolve(ROOT,process.argv[2]??DEFAULT_FILE);
  const result=validateProductionTableSourceMap({csv:await readFile(file,"utf8")});
  if(result.errors.length){for(const error of result.errors) console.error(`FAIL: ${error}`);process.exitCode=1;return;}
  console.log(`PASS: validated ${result.count} Production-only table source candidates; all remain unverified.`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) main().catch(error=>{console.error(error);process.exitCode=1;});
