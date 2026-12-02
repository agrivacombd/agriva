import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const registry = readFileSync(new URL("../components/creative-studio/frame-registry.ts", import.meta.url), "utf8");
const editor = readFileSync(new URL("../components/creative-studio/CreativeStudioClient.tsx", import.meta.url), "utf8");
const ids = [...registry.matchAll(/\{ id: "([a-z0-9-]+)"/g)].map((match) => match[1]);
const categories = [...registry.matchAll(/category: "([^"]+)"/g)].map((match) => match[1]);

test("canonical registry preserves 18 unique public frame IDs", () => {
  assert.equal(ids.length, 18);
  assert.equal(new Set(ids).size, ids.length, "frame IDs must be unique");
  for (const id of ["proud-farmer", "first-harvest", "plant-lover", "green-garden", "agri-entrepreneur", "smart-agriculture"]) {
    assert.ok(ids.includes(id), `missing compatibility ID: ${id}`);
  }
});

test("editor consumes the canonical registry and lookup helper", () => {
  assert.ok(new Set(categories).size >= 5);
  assert.match(registry, /export function getFrameById/);
  assert.match(editor, /from "\.\/frame-registry"/);
  assert.doesNotMatch(editor, /const FRAMES: Frame\[\] =/);
});

test("upload validates decoded dimensions and a bounded pixel budget", () => {
  assert.match(editor, /naturalWidth/);
  assert.match(editor, /40_000_000/);
  assert.match(editor, /maxDimension = 12_000/);
  assert.match(editor, /URL\.revokeObjectURL\(url\)/);
});
