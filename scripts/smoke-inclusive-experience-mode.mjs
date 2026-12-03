import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const component = read("../components/ux/ExperienceModeControl.tsx");
const layout = read("../app/layout.tsx");
const styles = read("../app/globals.css");

assert.match(component, /agriva:experience-mode/, "mode preference uses a namespaced local key");
assert.match(component, /localStorage\.getItem/, "saved preference is restored");
assert.match(component, /localStorage\.setItem/, "user preference is persisted locally");
assert.match(component, /"easy"/, "Easy Experience is the safe default");
assert.match(component, /"advanced"/, "Advanced Experience is an optional presentation mode");
assert.match(component, /dataset\.agrivaExperience/, "mode is exposed as a document presentation attribute");
assert.match(component, /pathname\.startsWith\("\/admin\/"/, "admin pages are excluded from the floating control");
assert.doesNotMatch(component, /supabase|fetch\(|\/api\//i, "experience preference must not call APIs or change permissions");
assert.match(layout, /<ExperienceModeControl \/>/, "the control is available across public and authenticated pages");
assert.match(layout, /data-agriva-experience="easy"/, "the initial server-rendered mode is Easy Experience");
assert.ok(styles.includes('html[data-agriva-experience="easy"] #main-content'), "Easy Experience has shared readable control styles across all route content");
console.log("AGRIVA inclusive experience mode smoke checks passed.");
