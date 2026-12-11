import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_MANIFEST = "docs/database/migration-provenance-manifest.csv";
const HEADER = [
  "source_commit",
  "source_path",
  "git_blob_sha",
  "size_bytes",
  "production_version",
  "production_stored_name",
  "staging_version",
  "staging_stored_name",
  "identity_relationship",
  "dependency_ids",
  "reviewer",
  "review_disposition",
];

export function parseCsv(input) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error("CSV contains an unterminated quoted field.");
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    if (row.some((value) => value.length > 0)) rows.push(row);
  }
  return rows;
}

export function gitBlobSha(content) {
  const body = Buffer.isBuffer(content) ? content : Buffer.from(content);
  return createHash("sha1")
    .update(Buffer.from(`blob ${body.length}\0`))
    .update(body)
    .digest("hex");
}

export async function listSqlMigrations(directory, root = ROOT) {
  const found = [];
  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const absolute = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(absolute);
      else if (entry.isFile() && entry.name.endsWith(".sql")) {
        found.push(path.relative(root, absolute).split(path.sep).join("/"));
      }
    }
  }
  await walk(directory);
  return found.sort();
}

export async function validateManifest({ csv, root = ROOT, migrationDirectory = "supabase/migrations" }) {
  const rows = parseCsv(csv);
  const errors = [];
  if (rows.length < 2) return { errors: ["Manifest has no data rows."], sourceRows: 0, dbOnlyRows: 0 };
  if (rows[0].length !== HEADER.length || rows[0].some((value, index) => value !== HEADER[index])) {
    return { errors: ["Manifest header does not match the required schema."], sourceRows: 0, dbOnlyRows: 0 };
  }

  const records = rows.slice(1).map((values, index) => {
    if (values.length !== HEADER.length) {
      errors.push(`Row ${index + 2}: expected ${HEADER.length} columns, got ${values.length}.`);
    }
    return Object.fromEntries(HEADER.map((key, column) => [key, values[column] ?? ""]));
  });

  const sourceRows = records.filter((record) => record.source_path.startsWith("supabase/migrations/"));
  const dbOnlyRows = records.filter((record) => record.identity_relationship === "db_only_unresolved");
  const seenPaths = new Set();
  const commits = new Set();

  for (const [index, record] of records.entries()) {
    const line = index + 2;
    if (record.source_commit) {
      commits.add(record.source_commit);
      if (!/^[a-f0-9]{40}$/.test(record.source_commit)) {
        errors.push(`Row ${line}: invalid source commit SHA.`);
      }
    }
    if (record.source_path.startsWith("supabase/migrations/")) {
      if (seenPaths.has(record.source_path)) errors.push(`Row ${line}: duplicate source path ${record.source_path}.`);
      seenPaths.add(record.source_path);
      const allowedRelationships = new Set(["exact", "renamed", "split", "merged", "duplicate", "db_only", "source_only", "unknown"]);
      const allowedDispositions = new Set(["unreviewed", "reviewed", "needs_evidence", "blocked"]);
      if (!allowedRelationships.has(record.identity_relationship)) {
        errors.push(`Row ${line}: unsupported identity relationship ${record.identity_relationship}.`);
      }
      if (!allowedDispositions.has(record.review_disposition)) {
        errors.push(`Row ${line}: unsupported review disposition ${record.review_disposition}.`);
      }
      if (record.identity_relationship !== "unknown" && (!record.reviewer || record.review_disposition !== "reviewed")) {
        errors.push(`Row ${line}: a mapped relationship requires a reviewer and reviewed disposition.`);
      }
      if (record.identity_relationship === "unknown" && record.review_disposition === "reviewed") {
        errors.push(`Row ${line}: reviewed source row cannot retain unknown relationship.`);
      }
      if (!/^[a-f0-9]{40}$/.test(record.git_blob_sha)) {
        errors.push(`Row ${line}: invalid Git blob SHA for ${record.source_path}.`);
        continue;
      }
      if (!/^\d+$/.test(record.size_bytes)) {
        errors.push(`Row ${line}: invalid byte size for ${record.source_path}.`);
        continue;
      }
      const relative = record.source_path.slice("supabase/migrations/".length);
      if (!relative || relative.split("/").some((part) => part === ".." || part === ".")) {
        errors.push(`Row ${line}: unsafe source path ${record.source_path}.`);
        continue;
      }
      const absolute = path.resolve(root, record.source_path);
      const allowed = path.resolve(root, migrationDirectory) + path.sep;
      if (!absolute.startsWith(allowed)) {
        errors.push(`Row ${line}: source path escapes migration directory.`);
        continue;
      }
      try {
        const content = await readFile(absolute);
        if (String(content.length) !== record.size_bytes) {
          errors.push(`Row ${line}: size mismatch for ${record.source_path}; manifest=${record.size_bytes}, actual=${content.length}.`);
        }
        const actualSha = gitBlobSha(content);
        if (actualSha !== record.git_blob_sha) {
          errors.push(`Row ${line}: blob SHA mismatch for ${record.source_path}; manifest=${record.git_blob_sha}, actual=${actualSha}.`);
        }
      } catch {
        errors.push(`Row ${line}: source file not found: ${record.source_path}.`);
      }
    } else if (record.identity_relationship === "db_only_unresolved") {
      if (record.review_disposition !== "unresolved") {
        errors.push(`Row ${line}: DB-only history row must remain unresolved.`);
      }
    } else {
      errors.push(`Row ${line}: unsupported row type for ${record.source_path || "(empty path)"}.`);
    }
  }

  if (commits.size !== 1) errors.push(`Expected exactly one pinned source commit; found ${commits.size}.`);
  const expectedPaths = await listSqlMigrations(path.resolve(root, migrationDirectory), root);
  for (const file of expectedPaths) {
    if (!seenPaths.has(file)) errors.push(`Migration file missing from manifest: ${file}.`);
  }
  for (const file of seenPaths) {
    if (!expectedPaths.includes(file)) errors.push(`Manifest references a non-existent migration file: ${file}.`);
  }
  if (dbOnlyRows.length !== 1) errors.push(`Expected exactly one unresolved DB-only row; found ${dbOnlyRows.length}.`);

  return { errors, sourceRows: sourceRows.length, dbOnlyRows: dbOnlyRows.length, pinnedCommit: [...commits][0] ?? null };
}

async function main() {
  const manifestPath = path.resolve(ROOT, process.argv[2] ?? DEFAULT_MANIFEST);
  const csv = await readFile(manifestPath, "utf8");
  const result = await validateManifest({ csv });
  if (result.errors.length) {
    for (const error of result.errors) console.error(`FAIL: ${error}`);
    console.error(`Manifest validation failed with ${result.errors.length} error(s).`);
    process.exitCode = 1;
    return;
  }
  console.log(`PASS: validated ${result.sourceRows} source migrations and ${result.dbOnlyRows} unresolved DB-only history row.`);
  console.log(`Pinned source commit: ${result.pinnedCommit}`);
  console.log("This validates manifest integrity only; it does not validate SQL replay or authorize database changes.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
