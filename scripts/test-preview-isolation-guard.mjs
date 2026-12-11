import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const guardPath = fileURLToPath(new URL("./assert-vercel-preview-isolation.mjs", import.meta.url));
const productionRef = "dhqaepsbuwhbynagfxpf";
const stagingRef = "ijtimlbeqfigqveqvliq";

function run(env) {
  return spawnSync(process.execPath, [guardPath], {
    encoding: "utf8",
    env: {
      ...process.env,
      VERCEL_ENV: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      SUPABASE_DB_URL: "",
      ...env,
    },
  });
}

const unsafePreview = run({
  VERCEL_ENV: "preview",
  NEXT_PUBLIC_SUPABASE_URL: `https://${productionRef}.supabase.co`,
});
assert.notEqual(unsafePreview.status, 0, "Preview using Production Supabase must fail");
assert.match(unsafePreview.stderr, /NEXT_PUBLIC_SUPABASE_URL/);
assert.ok(
  !unsafePreview.stderr.includes(productionRef),
  "Failure output must not disclose Supabase project identifiers or credential values"
);

const safePreview = run({
  VERCEL_ENV: "preview",
  NEXT_PUBLIC_SUPABASE_URL: `https://${stagingRef}.supabase.co`,
  SUPABASE_DB_URL: `postgresql://postgres@db.${stagingRef}.supabase.co:5432/postgres`,
});
assert.equal(safePreview.status, 0, safePreview.stderr || safePreview.stdout);

const productionBuild = run({
  VERCEL_ENV: "production",
  NEXT_PUBLIC_SUPABASE_URL: `https://${productionRef}.supabase.co`,
});
assert.equal(productionBuild.status, 0, productionBuild.stderr || productionBuild.stdout);

const localBuild = run({
  NEXT_PUBLIC_SUPABASE_URL: `https://${productionRef}.supabase.co`,
});
assert.equal(localBuild.status, 0, localBuild.stderr || localBuild.stdout);

console.log("Preview isolation guard passed: unsafe Preview blocked; staging Preview, Production, and local builds allowed.");
