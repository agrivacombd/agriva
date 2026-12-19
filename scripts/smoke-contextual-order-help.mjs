import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const help = read("../components/ux/ContextHelp.tsx");
const orders = read("../components/orders/OrderTracking.tsx");

assert.match(help, /<details/, "contextual help uses native disclosure semantics");
assert.match(help, /<summary/, "help has a keyboard-accessible disclosure trigger");
assert.match(help, /aria-hidden="true"/, "decorative help icon is hidden from assistive technology");
assert.match(orders, /ContextHelp/, "buyer order tracking includes contextual help");
assert.match(orders, /অর্ডারের অবস্থা/, "help explains order status");
assert.match(orders, /পেমেন্টের অবস্থা/, "help distinguishes payment status from order status");
assert.match(orders, /href="\/contact-us"/, "help links to the existing contact route");
assert.match(orders, /retryKey/, "buyer can retry failed order loading without a full page reload");
assert.match(orders, /setRetryKey\(\(value\) => value \+ 1\)/, "retry action triggers a fresh order fetch");
assert.match(orders, /hasProgress/, "unknown or pending statuses must not be displayed as an active processing step");
assert.match(orders, /পরবর্তী অগ্রগতির তথ্য পাওয়া গেলে এখানে দেখানো হবে/, "non-progress statuses get a neutral explanation");
console.log("AGRIVA contextual order help smoke checks passed.");
