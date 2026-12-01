import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const proxy = readFileSync("proxy.ts", "utf8");
const robots = readFileSync("app/robots.ts", "utf8");

assert.match(proxy, /PRIVATE_NOINDEX_ROUTE_PREFIXES/);
assert.ok(proxy.includes('"/plant-market/checkout"'));
assert.ok(proxy.includes('"/plant-market/orders"'));
assert.match(proxy, /pathname === prefix \|\| pathname\.startsWith\(\`\$\{prefix\}\/\`\)/);
assert.match(proxy, /response\.headers\.set\("X-Robots-Tag", "noindex, nofollow"\)/);
assert.match(proxy, /if \(!hasAuthCookie\) return markPrivateRouteNoindex/);
assert.match(proxy, /return markPrivateRouteNoindex\(markAuthResponsePrivate\(response\), request\.nextUrl\.pathname\)/);

const wildcardRules = robots.slice(robots.indexOf('userAgent: "*"'));
assert.match(wildcardRules, /disallow:\s*\[\s*"\/api\/",\s*"\/garden"/);
for (const privatePath of ["/admin/", "/seller/", "/plant-seller/", "/dashboard/", "/profile/", "/account/", "/orders/"]) {
  assert.ok(!wildcardRules.includes(`"${privatePath}"`), `Wildcard robots rules must not block ${privatePath}; crawlers need to read noindex headers.`);
}

console.log("Private-route noindex and robots crawlability contracts passed.");
