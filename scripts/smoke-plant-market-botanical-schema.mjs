import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const page=readFileSync(new URL("../app/plant-market/[slug]/page.tsx",import.meta.url),"utf8");
for (const value of ["scientific_name","plant_size","pot_size","plant_age","sunlight","watering","flowering_season","delivery_area","usage_instructions"]) assert.ok(page.includes(value),`missing botanical field: ${value}`);
assert.ok(page.includes('"@type":"Product"'));
assert.ok(page.includes('"@type":"PropertyValue"'));
assert.ok(page.includes("additionalProperty:additionalProperties.length?additionalProperties:undefined"));
assert.ok(page.includes("mainEntityOfPage"));
console.log("Plant Market botanical structured-data regression checks passed.");
