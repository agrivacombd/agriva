import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const registry = readFileSync(new URL("../components/creative-studio/frame-registry.ts", import.meta.url), "utf8");
const editor = readFileSync(new URL("../components/creative-studio/CreativeStudioClient.tsx", import.meta.url), "utf8");
const categoryLanding = readFileSync(new URL("../components/creative-studio/FrameCategoryLanding.tsx", import.meta.url), "utf8");
const detailPage = readFileSync(new URL("../app/photo-frame-maker/[slug]/page.tsx", import.meta.url), "utf8");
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
  assert.match(editor, /FRAME_CATEGORIES\.map/);
  assert.doesNotMatch(editor, /(^|[^A-Z_])CATEGORIES\.map/);
});

test("upload validates decoded dimensions and a bounded pixel budget", () => {
  assert.match(editor, /naturalWidth/);
  assert.match(editor, /40_000_000/);
  assert.match(editor, /maxDimension = 12_000/);
  assert.match(editor, /URL\.revokeObjectURL\(url\)/);
});

test("category cards resolve canonical frame identity and detail pages render CMS content dynamically", () => {
  assert.match(categoryLanding, /frame-registry/);
  assert.match(categoryLanding, /FRAMES\.find\(\(frame\) => frame\.name === item\.name\)/);
  assert.match(categoryLanding, /registeredFrame\?\.bnTitle/);
  assert.match(categoryLanding, /registeredFrame\.id/);
  assert.match(detailPage, /export const dynamic = "force-dynamic"/);
  assert.match(detailPage, /getFrameById\(detail\.frameId\)/);
  assert.match(detailPage, /const frameSchema =/);
  assert.match(detailPage, /name: "Photo Frame Maker"/);
  assert.match(detailPage, /item: canonical/);
});

test("preview supports keyboard repositioning with accessible instructions", () => {
  assert.match(editor, /nudgePhoto/);
  assert.match(editor, /Move photo left/);
  assert.match(editor, /Move photo up/);
  assert.match(editor, /role="group" aria-label="Move photo position"/);
  assert.match(editor, /studio-preview-instructions/);
  assert.match(editor, /aria-label="Upload a photograph"/);
});

test("desktop and mobile Playwright acceptance is wired into CI", () => {
  const browserQa = readFileSync(new URL("../scripts/browser-qa-creative-studio.mjs", import.meta.url), "utf8");
  const workflow = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  assert.ok(browserQa.includes("desktop with real PNG/JPG exports"));
  assert.ok(browserQa.includes("mobile with real PNG/JPG exports"));
  assert.ok(browserQa.includes("Input.dispatchTouchEvent"));
  assert.ok(browserQa.includes("sharp("));
  assert.match(workflow, /npm run test:creative-studio-browser/);
});
