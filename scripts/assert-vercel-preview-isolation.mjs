import assert from "node:assert/strict";

const PRODUCTION_SUPABASE_PROJECT_REF = "dhqaepsbuwhbynagfxpf";
const vercelEnvironment = process.env.VERCEL_ENV;

// Local development and Production builds are unchanged. This guard only
// blocks Vercel Preview builds that are configured with Production Supabase
// credentials/connection strings.
if (vercelEnvironment === "preview") {
  const sensitiveConfigEntries = Object.entries(process.env).filter(([name]) =>
    /SUPABASE|POSTGRES|DATABASE/i.test(name)
  );

  const productionBoundNames = sensitiveConfigEntries
    .filter(([, value]) =>
      typeof value === "string" && value.includes(PRODUCTION_SUPABASE_PROJECT_REF)
    )
    .map(([name]) => name);

  assert.deepEqual(
    productionBoundNames,
    [],
    [
      "Unsafe Vercel Preview configuration: Supabase/Postgres environment variables",
      "reference the Production Supabase project.",
      "Configure isolated staging credentials before building Preview.",
      `Affected variable names (values hidden): ${productionBoundNames.join(", ")}`,
    ].join(" ")
  );
}
