import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./validate-migration-provenance-manifest.mjs";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const DEFAULT_FILE="docs/database/production-missing-table-dependency-map.csv";
const HEADER=["production_table","foreign_key_and_schema_prerequisites","live_functions_or_triggers","candidate_migration_dependency_family","staging_readiness_and_blockers","review_disposition"];
const EXPECTED=[
"admin_feature_permission_grants","admin_seller_access_controls","bulk_invitations","bulk_item_awards","bulk_item_offers","bulk_public_listings","bulk_quotes","bulk_request_items","bulk_requests","bulk_selections","bulk_wholesalers","buyer_demand_rfq_conversions","crop_health_feed","crop_health_feed_slug_registry","marketplace_order_idempotency","order_sms_outbox","plant_market_product_review_moderation_audit","plant_market_product_review_reports","plant_market_product_reviews","plant_market_seller_public_profiles","product_form_feature_audit","product_form_feature_settings","product_rank_daily_metrics","product_rank_events","product_seed_details","seed_category_content_sections","seed_crop_guides","seo_landing_pages","site_integration_audit","site_integrations"
];
export function validateProductionTableDependencyMap({csv,expectedTables=EXPECTED}){
 const rows=parseCsv(csv),errors=[];
 if(rows.length<2||rows[0].length!==HEADER.length||rows[0].some((v,i)=>v!==HEADER[i])) return {errors:["Production table dependency map header is invalid."],count:0};
 const seen=new Set();
 for(const [i,values] of rows.slice(1).entries()){
  const line=i+2;
  if(values.length!==HEADER.length){errors.push(`Row ${line}: expected ${HEADER.length} columns.`);continue;}
  const row=Object.fromEntries(HEADER.map((k,j)=>[k,values[j]??""]));
  if(!row.production_table.trim()) errors.push(`Row ${line}: production_table is required.`);
  if(seen.has(row.production_table)) errors.push(`Row ${line}: duplicate table ${row.production_table}.`);
  seen.add(row.production_table);
  for(const key of HEADER.slice(1,5)) if(!row[key].trim()) errors.push(`Row ${line}: ${key} is required.`);
  if(row.review_disposition!=="dependency_map_read_only_candidate_unverified") errors.push(`Row ${line}: dependency mapping must remain explicitly unverified.`);
 }
 for(const name of expectedTables) if(!seen.has(name)) errors.push(`Missing expected Production-only table: ${name}.`);
 for(const name of seen) if(!expectedTables.includes(name)) errors.push(`Unexpected table in dependency map: ${name}.`);
 if(rows.length-1!==expectedTables.length) errors.push(`Expected ${expectedTables.length} rows; found ${rows.length-1}.`);
 return {errors,count:rows.length-1};
}
async function main(){
 const file=path.resolve(ROOT,process.argv[2]??DEFAULT_FILE);
 const result=validateProductionTableDependencyMap({csv:await readFile(file,"utf8")});
 if(result.errors.length){for(const e of result.errors) console.error(`FAIL: ${e}`);process.exitCode=1;return;}
 console.log(`PASS: validated dependency notes for ${result.count} Production-only tables; all remain unverified.`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) main().catch(e=>{console.error(e);process.exitCode=1;});
