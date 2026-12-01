#!/usr/bin/env node
/**
 * Guard Sell My Harvest's no-approval publication contract and admin moderation boundary.
 * Run against the current main baseline, including marketplace SEO checks.
 */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const landing = readFileSync("app/sell-harvest/page.tsx", "utf8");
assert.match(landing, /title: "কৃষকের ফসল বিক্রির পোস্ট দিন"/, "Sell Harvest needs a clear, unique search title");
assert.match(landing, /ফসলের ছবি, জাত, পরিমাণ, একক দাম ও জেলা/, "Sell Harvest landing content must explain the information buyers need");
assert.match(landing, /সর্বোচ্চ চারটি JPG, PNG বা WEBP ছবি/, "Sell Harvest landing content must accurately describe photo limits");
assert.match(landing, /ফোন নম্বর প্রকাশে স্পষ্ট সম্মতি/, "Sell Harvest landing content must explain phone visibility consent");
assert.match(landing, /href="\\/buyer-demands"/, "Sell Harvest should link to buyer demand matching");
assert.match(landing, /href="\\/market-prices"/, "Sell Harvest should link to market price context");
assert.match(landing, /href="\\/krishi-bazar"/, "Sell Harvest should link to the agricultural market hub");

const page = readFileSync("components/marketplace/SellHarvestMarketplace.tsx", "utf8");
const adminPage = readFileSync("app/admin/harvest/page.tsx", "utf8");
const migration = readFileSync("supabase/migrations/20261030183612_reconcile_harvest_immediate_publication.sql", "utf8");

assert.match(page, /image_urls: imageUrls, status: "available"/, "New harvest listings must be inserted as available");
assert.match(page, /const MAX_HARVEST_IMAGES = 4;/, "Sellers may select at most four images");
assert.match(page, /picked.length > MAX_HARVEST_IMAGES/, "Selecting more than four photos must be rejected");
assert.match(page, /files.length > MAX_HARVEST_IMAGES/, "Submission must guard against more than four photos");
assert.match(page, /optimizeHarvestImageForUpload\(file\)/, "Large original images must be optimized before upload");
assert.match(page, /ফসল সংগ্রহ \/ ডেলিভারির তথ্য \(ঐচ্ছিক\)<textarea/, "Pickup instructions must be labeled optional");
assert.match(page, /অতিরিক্ত বিবরণ \(ঐচ্ছিক\)<textarea/, "Additional description must be labeled optional");
assert.match(page, /pickup_details: pickup.trim\(\) \|\| null/, "Blank pickup instructions must remain optional");
assert.match(page, /description: description.trim\(\)/, "Blank additional description must be accepted");
assert.doesNotMatch(page, /picked.some\([^\n]*file.size/, "Original image size must not be capped at selection time");

assert.doesNotMatch(page, /moderation_status|অ্যাডমিন অনুমোদন|অনুমোদনের অপেক্ষায়|অনুমোদনের জন্য/, "Public Sell My Harvest UI must not depend on admin approval");
assert.match(page, /পোস্ট প্রকাশিত হয়েছে! এখনই ক্রেতারা এটি দেখতে পারবেন।/, "Seller must be told the listing is immediately public");
assert.match(page, /if \(!mineOnly && item\.status !== "available"\)/, "Public feed visibility must depend only on seller availability");
assert.match(adminPage, /requireAdminPage\("harvest\.read"\)/, "Admin harvest listing must require the shared read capability");
assert.match(adminPage, /requireAdminPage\("harvest\.moderate"\)/, "Harvest moderation action must require its own capability");
assert.match(adminPage, /admin_moderate_harvest_listing/, "Admin harvest page must use the audited moderation RPC");
assert.match(adminPage, /decision === "reject" && !note/, "Rejecting a harvest listing must require a reason");
assert.match(adminPage, /decision === "pause"/, "Admin must be able to pause an available listing");
assert.match(adminPage, /decision === "approve"/, "Admin must be able to resume an eligible paused listing");
assert.match(adminPage, /listing\.status === "sold_out"/, "Admin UI must prevent sold-out listing reactivation");
assert.match(migration, /moderation_status = 'approved'/, "Legacy listings must be normalized to the published compatibility state");
assert.match(migration, /USING \(status = 'available'\)/, "Public RLS must expose available listings without a moderation gate");
assert.ok(migration.includes("IF NOT NEW.contact_phone_public") && migration.includes("NEW.contact_phone := NULL"), "Immediate publication must preserve phone consent privacy");
assert.ok(migration.includes("private.is_admin()"), "Harvest admin policies must use the Production private admin helper");
assert.match(migration, /IF NOT private\.is_admin\(\)/, "Only admins may change moderation state; farmers publish immediately");
assert.match(migration, /CREATE OR REPLACE FUNCTION private\.admin_moderate_harvest_listing/, "Legacy admin UI must retain a compatible visibility RPC");
assert.match(migration, /CREATE OR REPLACE FUNCTION public\.admin_moderate_harvest_listing/, "Public RPC must forward to the compatibility visibility implementation");
assert.match(migration, /harvest_listing\.visibility_changed/, "Admin visibility changes must remain audited");
const ownerUpdatePolicy = migration.split("CREATE POLICY harvest_listings_owner_status_update")[1] ?? "";
assert.match(ownerUpdatePolicy, /moderation_status = 'approved'/, "Owners must not republish listings rejected by admins");
console.log("Sell My Harvest immediate publication and admin moderation regression checks passed.");
