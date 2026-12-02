#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const read = (path) => readFileSync(path, "utf8");
const page = read("app/account/verification/page.tsx");
const api = read("app/api/identity/applications/route.ts");
const drafts = read("app/api/identity/drafts/route.ts");
const evidenceApi = read("app/api/identity/applications/[id]/evidence/route.ts");
const migration = read("supabase/migrations/20261202130000_easy_seller_onboarding_workflow.sql");
const adminAction = read("lib/admin/application-review.ts");
const adminQueue = read("components/admin/ApplicationManagement.tsx");
const mobileE2E = read("scripts/browser-qa-plant-market-seller-review.mjs");

for (const moduleKey of ["plant_market","marketplace","sell_harvest","transport","farm_management","employer"]) {
  assert.match(api, new RegExp('"'+moduleKey+'"'), `API must support ${moduleKey}`);
  assert.match(page, new RegExp('value="'+moduleKey+'"'), `onboarding selector must expose ${moduleKey}`);
}
for (const step of [1,2,3,4]) {
  assert.match(page, new RegExp('data-onboarding-step="'+step+'"'), `four-step wizard must render step ${step}`);
}
assert.match(page, /পরবর্তী ধাপ/, "wizard must provide next-step navigation");
assert.match(page, /Draft সংরক্ষণ/, "applicant must be able to save a draft");
assert.match(page, /api\/identity\/drafts/, "draft data must be saved through authenticated server endpoint");
assert.match(page, /profilePrefill/, "account details should be prefilled where available");
assert.match(page, /verifyOtp/, "seller phone verification must use Supabase SMS OTP");
assert.match(page, /SMS OTP পাঠান/, "Plant Market and Marketplace applicants must be able to request an SMS OTP");
assert.match(api, /user\.phone_confirmed_at/, "seller application API must independently require a confirmed Auth phone");
assert.match(api, /normalizeBangladeshPhone\(user\.phone \|\| ""\) !== normalizedContactPhone/, "the verified Auth phone must be normalized and exactly match the submitted contact phone");
assert.match(api, /normalizeBangladeshPhone/, "seller contact phones must be normalized before server-side comparison");
assert.match(page, /sellerLevel/, "basic and verified-business tiers must be captured");
assert.match(page, /verified_business/, "verified business seller must be a supported tier");
assert.match(page, /needs_correction/, "applicant UI must expose correction workflow");
assert.match(page, /startCorrection/, "applicant must be able to edit a correction-requested application");
assert.match(page, /addApplicationEvidence/, "applicant must be able to add documents later");
assert.match(page, /application\.events/, "applicant must see application lifecycle history");
assert.match(page, /capture="environment"/, "mobile camera input must remain available");
assert.match(page, /accept="image\/\*,\.pdf"/, "gallery and PDF input must remain available");
assert.match(page, /MAX_EVIDENCE_FILES = 20/);
assert.match(page, /MAX_FILE_BYTES = 10 \* 1024 \* 1024/);
assert.match(page, /MAX_TOTAL_EVIDENCE_BYTES = 50 \* 1024 \* 1024/);

assert.match(drafts, /auth\.getUser\(\)/, "draft API must authenticate the owner");
assert.match(drafts, /module_access_application_drafts/, "draft API must use private server-side drafts");
assert.match(drafts, /upsert\(/, "drafts must be resumable");
assert.match(drafts, /user\.id/, "draft writes must be owner scoped");
assert.match(migration, /enable row level security/, "draft table must enable RLS");
assert.match(migration, /using \(user_id = \(select auth\.uid\(\)\)\)/, "draft reads must be owner scoped");
assert.match(migration, /with check \(user_id = \(select auth\.uid\(\)\)\)/, "draft writes must be owner scoped");
assert.match(migration, /needs_correction/, "database must support correction status");
assert.match(migration, /request_correction/, "Admin RPC must support correction requests");
assert.match(migration, /resubmit_module_access_application/, "database must validate corrected resubmissions");
assert.match(migration, /append_module_application_evidence/, "database must support additional evidence");
assert.match(migration, /upsert_transport_partner_identity/, "transport partner profile must share the same review workflow");
assert.match(api, /upsert_transport_partner_identity/, "transport applications must create the transport partner record");
assert.match(migration, /correction_requested/);
assert.match(migration, /resubmitted/);
assert.match(migration, /documents_added/);
assert.match(evidenceApi, /eq\("user_id", user\.id\)/, "additional evidence API must be owner scoped");
assert.match(evidenceApi, /append_module_application_evidence/, "additional evidence API must use the protected RPC");
assert.match(adminAction, /request_correction/, "Admin server action must accept correction requests");
assert.match(adminQueue, /Request correction/, "Admin must have a correction action");
assert.match(adminQueue, /needs_correction/, "Admin must have a correction queue");
assert.match(adminQueue, /slice\(0, 20\)/, "Admin must be able to inspect all submitted evidence");

assert.match(mobileE2E, /selectOption\("marketplace"\)/, "mobile E2E must cover switching verification modules");
assert.match(mobileE2E, /পরবর্তী ধাপ/, "mobile E2E must use the four-step form");
assert.match(mobileE2E, /input\[type="file"\]\[capture="environment"\]/, "mobile E2E must exercise camera uploads");
assert.match(mobileE2E, /evidence_paths\.length, 6/, "mobile E2E must submit more than five files");
console.log("AGRIVA Easy Seller Onboarding 2.0 contract checks passed.");
