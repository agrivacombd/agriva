#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const read = (path) => readFileSync(path, "utf8");
const ui = read("app/account/verification/page.tsx");
const api = read("app/api/identity/applications/route.ts");
const migration = read("supabase/migrations/20261202120000_unify_private_verification_upload_quotas.sql");
const admin = read("components/admin/ApplicationManagement.tsx");
const browser = read("scripts/browser-qa-plant-market-seller-review.mjs");

assert.match(ui, /MAX_EVIDENCE_FILES = 20/, "shared verification UI must support more than the legacy five files");
assert.match(ui, /MAX_FILE_BYTES = 10 \* 1024 \* 1024/, "UI must enforce the 10 MB per-file limit");
assert.match(ui, /MAX_TOTAL_EVIDENCE_BYTES = 50 \* 1024 \* 1024/, "UI must enforce the 50 MB aggregate limit");
assert.match(ui, /capture="environment"/, "mobile camera capture must be available");
assert.match(ui, /accept="image\/\*,\.pdf"/, "gallery and file-manager selection must remain available");
assert.match(ui, /image\/webp/);
assert.match(ui, /image\/heic/);
assert.match(ui, /image\/heif/);
assert.match(ui, /নথি আপলোড হচ্ছে:/, "the applicant must see upload progress by file");
assert.doesNotMatch(ui, /files\.length > 5|file\.size > 5 \* 1024 \* 1024|সর্বোচ্চ ৫টি/, "legacy five-file/five-MB UI restrictions must be removed");

assert.match(api, /value\.length > MAX_EVIDENCE_FILES/, "API must enforce the shared document-count cap");
assert.match(api, /webp\|heic\|heif/, "API path validation must accept modern mobile image formats");
assert.match(api, /limit: 1000/, "API must verify uploaded objects beyond the legacy 100-object listing window");
assert.match(api, /selectedBytes > MAX_TOTAL_EVIDENCE_BYTES/, "API must enforce aggregate submitted evidence bytes");

assert.match(migration, /public = false/, "verification evidence bucket must remain private");
assert.match(migration, /file_size_limit = 10485760/, "bucket must allow the new 10 MB per-file limit");
assert.match(migration, /image\/webp/);
assert.match(migration, /image\/heic/);
assert.match(migration, /image\/heif/);
assert.match(migration, /jsonb_array_length\(applicant_data->'evidence_paths'\) between 1 and 20/);
assert.match(migration, /jsonb_array_length\(p_paths\) between 1 and 20/);
assert.match(migration, /private\.can_upload_identity_evidence\(name, metadata\)/);
assert.match(migration, /pg_advisory_xact_lock/, "concurrent uploads must serialize quota checks");
assert.match(migration, /v_existing_bytes \+ v_file_size <= 52428800/, "Storage must enforce the 50 MB per-account quota");
assert.match(migration, /v_existing_count < 20/, "Storage must enforce the 20-object per-account quota");
assert.match(migration, /revoke all on function private\.can_upload_identity_evidence\(text, jsonb\) from public, anon/);

assert.match(admin, /createSignedUrl\(path, 300\)/, "Admin evidence access must continue to use short-lived signed URLs");
assert.match(admin, /startsWith\(app\.user_id \+ "\/"\)/, "Admin evidence links must remain applicant-path scoped");
assert.match(browser, /input\[type="file"\]\[capture="environment"\]/, "mobile E2E must exercise camera controls");
assert.match(browser, /image\/\*,\.pdf/, "mobile E2E must exercise gallery multi-select");

console.log("AGRIVA shared private verification document upload contract checks passed.");
