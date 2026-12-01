import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const hook = readFileSync(new URL("../supabase/functions/send-sms/index.ts", import.meta.url), "utf8");
const docs = readFileSync(new URL("../supabase/functions/send-sms/README.md", import.meta.url), "utf8");

assert.match(hook, /standardwebhooks/);
assert.match(hook, /webhook\.verify\(rawBody/);
assert.match(hook, /SEND_SMS_HOOK_SECRET/);
assert.match(hook, /ONE9_SMS_API_KEY/);
assert.match(hook, /https:\/\/sms\.one9\.one\/api\/v3\/sms\/send/);
assert.match(hook, /sender_id: "AGRIVA"/);
assert.match(hook, /event\.sms\?\.otp/);
assert.match(hook, /AbortSignal\.timeout\(4500\)/);
assert.match(hook, /response\.json\(\)/, "Auth hook must inspect the One9 response body, not only HTTP status");
assert.match(hook, /result\.status !== "success"/, "Auth hook must fail closed on provider-level failure");
assert.match(hook, /\["sent", "queued", "processing"\]/, "Auth hook must accept only a positive message state");
assert.match(hook, /application\/json; charset=utf-8/);
assert.doesNotMatch(hook, /console\.(log|info)\([^\n]*(otp|phone|apiKey)/i);
assert.match(docs, /Authentication → Hooks → Send SMS/);
assert.match(docs, /Edge Function Secrets/);
console.log("One9 Supabase Auth SMS Hook security and configuration contract passed.");
