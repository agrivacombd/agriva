#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const migration = readFileSync(
  "supabase/migrations/20261231214200_fix_public_private_rpc_permissions.sql",
  "utf8",
);

assert.match(migration, /create or replace function public\\.get_public_site_settings\\(\\)[\\s\\S]*?security definer/i,
  "public site settings must execute through a narrowly scoped SECURITY DEFINER wrapper");
assert.match(migration, /'homepage_hero_title'[\\s\\S]*?'cod_enabled'/i,
  "the public settings allowlist must retain the approved homepage fields");
assert.doesNotMatch(migration, /'online_payment_enabled'/i,
  "the online payment toggle must not be exposed as a public setting");

assert.match(migration, /drop function if exists public\\.record_attribution_session[\\s\\S]*?returns void/i,
  "the attribution RPC must not return the attribution row");
assert.match(migration, /create function public\\.record_attribution_session[\\s\\S]*?security definer/i,
  "the referral redirect RPC must not require anon access to the private schema");
assert.match(migration, /p_visitor_token[\\s\\S]*?length\\(p_visitor_token\\) > 128/i,
  "the visitor token must remain bounded");
assert.match(migration, /on conflict \\(code, visitor_token, product_id\\)/i,
  "repeat referral visits must remain idempotent");

assert.match(migration, /create or replace function public\\.resolve_reseller_link[\\s\\S]*?security definer/i,
  "the public referral lookup must execute without granting private-schema usage");
assert.match(migration, /create or replace function public\\.track_search[\\s\\S]*?security definer/i,
  "anonymous search tracking must execute without granting private-schema usage");
assert.match(migration, /revoke all on function public\\.resolve_reseller_attribution\\(text, text, uuid\\) from public, anon/i,
  "reseller identifiers must not be exposed to anonymous callers");
assert.match(migration, /grant execute on function public\\.resolve_reseller_attribution\\(text, text, uuid\\) to authenticated, service_role/i,
  "authenticated checkout and trusted server callers must retain attribution resolution");
assert.doesNotMatch(migration, /grant usage on schema private to anon/i,
  "the fix must not expose the private schema to anonymous API roles");

console.log("Public/private RPC permission regression checks passed.");
