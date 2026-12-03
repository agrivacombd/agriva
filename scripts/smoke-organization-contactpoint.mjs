import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const layout = readFileSync("app/layout.tsx", "utf8");
const contact = readFileSync("app/contact-us/page.tsx", "utf8");
const about = readFileSync("app/about-us/page.tsx", "utf8");
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const ci = readFileSync(".github/workflows/ci.yml", "utf8");

assert.match(layout, /"@type": "Organization"/);
assert.match(layout, /email: "agriva\.com\.bd@gmail\.com"/);
assert.match(layout, /"@type": "ContactPoint"/);
assert.match(layout, /contactType: "customer support"/);
assert.match(layout, /telephone: "\+8801717504028"/);
assert.match(layout, /url: `\$\{siteUrl\}\/contact-us`/);
assert.match(layout, /areaServed: \{ "@type": "Country", name: "Bangladesh" \}/);
assert.match(layout, /availableLanguage: \["Bengali", "English"\]/);
assert.match(layout, /অনলাইন-অনলি ডিজিটাল কৃষি প্ল্যাটফর্ম/);
assert.match(layout, /areaServed: \{ "@type": "Country", name: "Bangladesh" \}/);
assert.doesNotMatch(layout, /"@type": "LocalBusiness"|"@type": "PostalAddress"/);
assert.match(contact, /অনলাইন-অনলি প্ল্যাটফর্ম/);
assert.match(contact, /walk-in দোকান/);
assert.match(about, /অনলাইন-অনলি প্ল্যাটফর্ম/);
assert.ok(contact.includes('const internationalPhoneNumber = "8801717504028"'));
assert.ok(contact.includes('const emailAddress = "Agriva.com.bd@gmail.com"'));
assert.equal(pkg.scripts["test:organization-contactpoint"], "node scripts/smoke-organization-contactpoint.mjs");
assert.ok(ci.includes("test:organization-contactpoint"));
console.log("AGRIVA Organization and ContactPoint structured data regression test passed.");
