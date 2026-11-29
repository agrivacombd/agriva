import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const migration = read("supabase/migrations/20261130120000_profile_change_requests.sql");
const settingsPage = read("app/account/settings/page.tsx");
const settingsForm = read("components/account/AccountSettingsForm.tsx");
const adminPage = read("app/admin/profile-changes/page.tsx");
const adminApi = read("app/api/admin/profile-change-requests/[id]/route.ts");
const adminNav = read("components/admin/shell/AdminShell.tsx");
const dashboard = read("app/dashboard/page.tsx");

assert.match(migration, /create table if not exists public\.profile_change_requests/i);
assert.match(migration, /create table if not exists public\.profile_change_request_events/i);
assert.match(migration, /revoke update on public\.profiles from authenticated/i);
assert.match(migration, /revoke update\s*\([\s\S]*?\)\s*on public\.profiles from authenticated/i);
assert.match(migration, /alter table public\.profile_change_requests enable row level security/i);
assert.match(migration, /alter table public\.profile_change_request_events enable row level security/i);
assert.match(migration, /revoke all on public\.profile_change_requests from public, anon, authenticated/i);
assert.match(migration, /function public\.submit_profile_change_request\(p_changes jsonb\)/i);
assert.match(migration, /function public\.admin_review_profile_change_request/i);
assert.match(migration, /auth\.uid\(\) is null or not private\.is_admin\(\)/i);
assert.match(migration, /p_changes - array\[/i);
assert.doesNotMatch(migration, /'role'\s*,\s*'selected_roles'|selected_roles.*requested_changes/i);

assert.match(settingsPage, /profile_change_requests/);
assert.match(settingsPage, /auth\.getUser/);
assert.match(settingsForm, /submit_profile_change_request/);
assert.match(settingsForm, /\/account\/phone\?next=/);
assert.match(settingsForm, /hasOpenRequest/);
assert.match(settingsForm, /Admin Review/);
assert.match(adminPage, /requireAdminPage\("identity\.review"\)/);
assert.match(adminApi, /requireAdminApi\("identity\.review"\)/);
assert.match(adminApi, /admin_review_profile_change_request/);
assert.match(adminNav, /\/admin\/profile-changes/);
assert.match(dashboard, /\/account\/settings/);
assert.match(dashboard, /\/account\/phone/);

console.log("Account settings and profile-change request security smoke test passed.");
