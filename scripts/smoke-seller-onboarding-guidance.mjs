#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/account/verification/page.tsx", "utf8");
assert.match(page, /আবেদন করতে ৪টি সহজ ধাপ/, "seller application should explain the four-step process");
for (const step of ["বিক্রির ধরন বাছুন", "যোগাযোগ ও ঠিকানা দিন", "ব্যবসা বা নার্সারির তথ্য দিন", "পরিচয় ও সহায়ক নথি দিন"]) {
  assert.ok(page.includes(step), "seller guidance should include " + step);
}
assert.match(page, /OTP যাচাই ছাড়া আবেদন জমা দেওয়া যাবে না/, "phone verification requirement must remain clear");
assert.match(page, /প্রতিটি ফাইলের সীমা ৫ MB/, "existing file size limit must be explained accurately");
assert.match(page, /JPG, PNG বা PDF/, "existing file types must be explained accurately");
assert.match(page, /আবেদন জমা দিলেই বিক্রির অনুমতি পাওয়া যায় না/, "approval must remain separate from submission");
assert.match(page, /name="contactPhone"/, "existing contact phone field must remain intact");
assert.match(page, /updateUser\(\{ phone \}\)/, "existing phone OTP workflow must remain intact");
assert.match(page, /evidencePaths/, "existing private evidence upload flow must remain intact");
assert.match(page, /fetch\("\/api\/identity\/applications"/, "existing application API must remain intact");
assert.match(page, /Admin review|AGRIVA যাচাই টিম/, "review remains a separate workflow");
console.log("AGRIVA easy seller onboarding guidance regression checks passed.");
