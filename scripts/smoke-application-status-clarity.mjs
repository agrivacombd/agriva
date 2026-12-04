import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/account/verification/page.tsx", "utf8");
const route = readFileSync("app/api/identity/applications/route.ts", "utf8");

assert.match(route, /supabase\.auth\.getUser\(\)/, "application API must authenticate the current user");
assert.match(route, /\.eq\("user_id", user\.id\)/, "application status query must remain scoped to the signed-in user");
assert.match(page, /আপনার আবেদনের অবস্থা/, "verification page must label application status");
for (const label of ["পর্যালোচনার অপেক্ষায়", "পর্যালোচনা চলছে", "অনুমোদিত", "সংশোধন প্রয়োজন", "প্রত্যাহার করা হয়েছে"]) {
  assert.ok(page.includes(label), `missing Bangla application status: ${label}`);
}
assert.match(page, /আবেদনের তথ্য এখন পাওয়া যাচ্ছে না/, "failed status loading must not be shown as an empty application list");
assert.match(page, /এটি আপনার আবেদন না থাকার প্রমাণ নয়/, "load error must be distinct from a confirmed empty state");
assert.match(page, /আবার চেষ্টা করুন/, "application status load error must provide retry");
assert.ok(page.indexOf("applicationLoadError ?") < page.indexOf("applications.length > 0 ?"), "load errors must be handled before rendering the empty state");
assert.match(page, /এখনো কোনো আবেদন জমা হয়নি/, "empty application state must explain how to begin");
assert.match(page, /জমা দেওয়ার তারিখ/, "application status must show submission date");
assert.match(page, /যাচাই টিমের মন্তব্য/, "review note must remain visible");
console.log("Application status clarity regression passed.");
