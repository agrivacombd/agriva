import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./validate-migration-provenance-manifest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_FILE = "docs/database/migration-history-snapshot.csv";
const HEADER = ["environment", "version", "stored_name", "source_relationship", "source_path", "review_disposition"];
const DEFAULT_EXPECTED_COUNTS = { production: 176, staging: 119 };

export function validateHistorySnapshot({ csv, expectedCounts = DEFAULT_EXPECTED_COUNTS }) {
  const rows = parseCsv(csv);
  const errors = [];
  if (rows.length < 2) return { errors: ["History snapshot has no data rows."], counts: { production: 0, staging: 0 } };
  if (rows[0].length !== HEADER.length || rows[0].some((value, index) => value !== HEADER[index])) {
    return { errors: ["History snapshot header does not match the required schema."], counts: { production: 0, staging: 0 } };
  }
  const records = rows.slice(1).map((values, index) => {
    if (values.length !== HEADER.length) errors.push(`Row ${index + 2}: expected ${HEADER.length} columns, got ${values.length}.`);
    return Object.fromEntries(HEADER.map((key, column) => [key, values[column] ?? ""]));
  });
  const counts = { production: 0, staging: 0 };
  const seenVersions = { production: new Set(), staging: new Set() };
  let dbOnlyRows = 0;

  for (const [index, record] of records.entries()) {
    const line = index + 2;
    if (!(record.environment in counts)) {
      errors.push(`Row ${line}: unsupported environment ${record.environment}.`);
      continue;
    }
    counts[record.environment] += 1;
    if (!/^\d{14}$/.test(record.version)) errors.push(`Row ${line}: invalid 14-digit migration version.`);
    if (!record.stored_name.trim()) errors.push(`Row ${line}: stored_name is required.`);
    if (seenVersions[record.environment].has(record.version)) errors.push(`Row ${line}: duplicate ${record.environment} version ${record.version}.`);
    seenVersions[record.environment].add(record.version);
    if (record.source_path) errors.push(`Row ${line}: source_path must remain blank until provenance is independently reviewed.`);

    if (record.source_relationship === "db_only_unresolved") {
      dbOnlyRows += 1;
      if (record.environment !== "production" ||
          record.version !== "20261022212109" ||
          record.stored_name !== "028_admin_bootstrap_product_creation" ||
          record.review_disposition !== "unresolved") {
        errors.push(`Row ${line}: DB-only unresolved row does not match the verified Production history entry.`);
      }
    } else if (record.source_relationship === "unknown") {
      if (record.review_disposition !== "unreviewed") errors.push(`Row ${line}: unknown relationship must remain unreviewed.`);
    } else {
      errors.push(`Row ${line}: unsupported relationship ${record.source_relationship}.`);
    }
  }

  for (const environment of ["production", "staging"]) {
    if (counts[environment] !== expectedCounts[environment]) {
      errors.push(`Expected ${expectedCounts[environment]} ${environment} history rows; found ${counts[environment]}.`);
    }
  }
  if (dbOnlyRows !== 1) errors.push(`Expected exactly one verified Production-only unresolved history row; found ${dbOnlyRows}.`);
  return { errors, counts, dbOnlyRows };
}

async function main() {
  const file = path.resolve(ROOT, process.argv[2] ?? DEFAULT_FILE);
  const result = validateHistorySnapshot({ csv: await readFile(file, "utf8") });
  if (result.errors.length) {
    for (const error of result.errors) console.error(`FAIL: ${error}`);
    console.error(`History snapshot validation failed with ${result.errors.length} error(s).`);
    process.exitCode = 1;
    return;
  }
  console.log(`PASS: validated ${result.counts.production} Production and ${result.counts.staging} Staging history entries.`);
  console.log("All source mappings remain unknown/unreviewed except the documented Production-only 028 entry.");
  console.log("This is a point-in-time history inventory; it does not prove schema parity or authorize migrations.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error); process.exitCode = 1; });
}
