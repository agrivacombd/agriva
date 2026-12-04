#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const homepage = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const start = homepage.indexOf('<section aria-labelledby="start-here-title"');
const end = homepage.indexOf('<section id="services"', start);
assert.ok(start >= 0 && end > start, "homepage must retain its Start Here role selector");
const roleSection = homepage.slice(start, end);

assert.ok(
  roleSection.includes("একাধিক ভূমিকা বা কাজ থাকলে প্রতিবার প্রয়োজন অনুযায়ী পথ বেছে নিন।"),
  "multi-role users must be told they can choose a different journey for each task",
);
assert.ok(
  roleSection.includes("এই নির্বাচন আপনার অ্যাকাউন্টের ভূমিকা বা অনুমতি পরিবর্তন করে না।"),
  "the role selector must clarify that choosing a path does not change account roles or permissions",
);

const journeys = [
  ["আমি কৃষক", "/farms"],
  ["আমি ক্রেতা", "/marketplace"],
  ["আমি বিক্রেতা", "/become-a-seller"],
  ["আমি পরিবহন সেবাদাতা", "/transport"],
  ["আমি কাজ খুঁজছি", "/jobs"],
  ["আমি শিখতে চাই", "/learn"],
];
for (const [label, href] of journeys) {
  assert.ok(roleSection.includes(label), "keep the existing persona journey: " + label);
  assert.ok(roleSection.includes('href: "' + href + '"'), "keep the existing destination for " + label);
}

console.log("AGRIVA multi-role path clarity regression checks passed.");
