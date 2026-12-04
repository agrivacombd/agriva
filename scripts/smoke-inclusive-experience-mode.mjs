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
assert.ok(styles.includes("[data-agriva-advanced-only]"), "Advanced mode can reveal explicitly marked additional details");
assert.ok(styles.includes("[data-agriva-easy-only]"), "Easy mode can retain concise alternatives");
assert.doesNotMatch(styles, /data-agriva-experience="easy"[^}]*min-height/, "Switching modes must not globally resize page controls");
assert.match(component, /right-3/, "The compact mode control stays clear of the left-side content edge");
assert.doesNotMatch(component, />\s*<span className="font-semibold/, "The mode control must not show a redundant change label");
console.log("AGRIVA inclusive experience mode smoke checks passed.");
