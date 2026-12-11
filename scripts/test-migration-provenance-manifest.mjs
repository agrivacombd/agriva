import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  gitBlobSha,
  parseCsv,
  validateManifest,
} from "./validate-migration-provenance-manifest.mjs";

const HEADER = [
  "source_commit", "source_path", "git_blob_sha", "size_bytes",
  "production_version", "production_stored_name", "staging_version",
  "staging_stored_name", "identity_relationship", "dependency_ids",
  "reviewer", "review_disposition",
];

function csv(rows) {
  return [HEADER, ...rows].map((row) =>
    row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")
  ).join("\n") + "\n";
}

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "agriva-migration-manifest-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = path.join(root, "supabase/migrations");
  await mkdir(directory, { recursive: true });
  const file = "supabase/migrations/001_fixture.sql";
  const content = "select 1;\n";
  await writeFile(path.join(root, file), content);
  const source = [
    "4769a83069291b669a5be5a5f7ff881c9e0fee3e", file,
    gitBlobSha(content), Buffer.byteLength(content),
    "", "", "", "", "unknown", "", "", "unreviewed",
  ];
  const dbOnly = [
    "4769a83069291b669a5be5a5f7ff881c9e0fee3e",
    "<no source file located: Production history only>", "", "", "",
    "028_admin_bootstrap_product_creation", "", "", "db_only_unresolved",
    "", "", "unresolved",
  ];
  return { root, source, dbOnly };
}

test("CSV parser handles quoted commas, escaped quotes, and embedded newlines", () => {
  assert.deepEqual(parseCsv('"a","b,b","say ""hi""","line1\nline2"\n'), [
    ["a", "b,b", 'say "hi"', "line1\nline2"],
  ]);
});

test("manifest validator accepts pinned source files and unresolved DB-only row", async (t) => {
  const { root, source, dbOnly } = await fixture(t);
  const result = await validateManifest({ csv: csv([source, dbOnly]), root });
  assert.deepEqual(result.errors, []);
  assert.equal(result.sourceRows, 1);
  assert.equal(result.dbOnlyRows, 1);
});

test("manifest validator rejects a modified SQL file", async (t) => {
  const { root, source, dbOnly } = await fixture(t);
  await writeFile(path.join(root, source[1]), "select 2;\n");
  const result = await validateManifest({ csv: csv([source, dbOnly]), root });
  assert.ok(result.errors.some((error) => error.includes("blob SHA mismatch")));
  assert.ok(result.errors.some((error) => error.includes("size mismatch")));
});

test("manifest validator rejects missing migration coverage", async (t) => {
  const { root, dbOnly } = await fixture(t);
  const result = await validateManifest({ csv: csv([dbOnly]), root });
  assert.ok(result.errors.some((error) => error.includes("no data rows") === false));
  assert.ok(result.errors.some((error) => error.includes("Migration file missing from manifest")));
});

test("manifest validator rejects malformed headers", async () => {
  const result = await validateManifest({ csv: '"wrong","header"\n"x","y"\n' });
  assert.ok(result.errors.includes("Manifest header does not match the required schema."));
});
