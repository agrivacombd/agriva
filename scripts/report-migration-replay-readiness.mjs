import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./validate-migration-provenance-manifest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILES = {
  provenance: "docs/database/migration-provenance-manifest.csv",
  history: "docs/database/migration-history-snapshot.csv",
  sourceMap: "docs/database/production-missing-table-source-map.csv",
  dependencyMap: "docs/database/production-missing-table-dependency-map.csv",
};

function rows(csv, label) {
  const parsed = parseCsv(csv);
  if (parsed.length < 2) throw new Error(`${label} has no data rows.`);
  const header = parsed[0];
  return parsed.slice(1).map((values, index) => {
    if (values.length !== header.length) throw new Error(`${label} row ${index + 2} has an invalid column count.`);
    return Object.fromEntries(header.map((key, column) => [key, values[column] ?? ""]));
  });
}

export function assessReplayReadiness({ provenanceCsv, historyCsv, sourceMapCsv, dependencyMapCsv }) {
  const provenance = rows(provenanceCsv, "Migration provenance manifest");
  const history = rows(historyCsv, "Migration history snapshot");
  const sourceMap = rows(sourceMapCsv, "Production table source map");
  const dependencyMap = rows(dependencyMapCsv, "Production table dependency map");

  const unknownSourceRows = provenance.filter((row) => row.identity_relationship === "unknown" || row.review_disposition === "unreviewed").length;
  const unresolvedDbOnlyRows = history.filter((row) => row.source_relationship === "db_only_unresolved").length;
  const unknownHistoryRows = history.filter((row) => row.source_relationship === "unknown").length;
  const candidateSourceRows = sourceMap.filter((row) => row.review_disposition.startsWith("candidate_")).length;
  const unverifiedDependencyRows = dependencyMap.filter((row) => row.review_disposition === "dependency_map_read_only_candidate_unverified").length;

  const blockers = [];
  if (unknownSourceRows > 0) blockers.push(`${unknownSourceRows} repository migration provenance rows remain unknown/unreviewed`);
  if (unknownHistoryRows > 0) blockers.push(`${unknownHistoryRows} remote migration history rows remain unmapped`);
  if (unresolvedDbOnlyRows !== 1) blockers.push(`expected the single unresolved Production-only history entry; found ${unresolvedDbOnlyRows}`);
  if (candidateSourceRows !== 30) blockers.push(`expected 30 candidate-only Production table source mappings; found ${candidateSourceRows}`);
  if (unverifiedDependencyRows !== 30) blockers.push(`expected 30 unverified Production table dependency mappings; found ${unverifiedDependencyRows}`);

  return {
    status: blockers.length ? "BLOCKED" : "REVIEW_REQUIRED",
    counts: { provenanceRows: provenance.length, historyRows: history.length, unknownSourceRows, unknownHistoryRows, unresolvedDbOnlyRows, candidateSourceRows, unverifiedDependencyRows },
    blockers,
    replayExecuted: false,
  };
}

async function main() {
  const inputs = {};
  for (const [key, relativePath] of Object.entries(FILES)) inputs[key === "provenance" ? "provenanceCsv" : key === "history" ? "historyCsv" : key === "sourceMap" ? "sourceMapCsv" : "dependencyMapCsv"] = await readFile(path.join(ROOT, relativePath), "utf8");
  const result = assessReplayReadiness(inputs);
  console.log(`Migration replay readiness: ${result.status}`);
  console.log(JSON.stringify(result.counts, null, 2));
  for (const blocker of result.blockers) console.log(`BLOCKER: ${blocker}`);
  console.log("Safety: no SQL was executed; no remote database was contacted.");
  if (result.status !== "BLOCKED") {
    console.log("REVIEW REQUIRED: this report is not authorization or proof of clean replay.");
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error); process.exitCode = 1; });
