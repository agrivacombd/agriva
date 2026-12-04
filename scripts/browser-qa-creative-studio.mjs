import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import test from "node:test";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const sharp = require("sharp");
const axePath = require.resolve("axe-core/axe.min.js");
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000";
const outputSpecs = [
  { label: "Portrait", width: 1080, height: 1350, ratio: "4:5" },
  { label: "Square", width: 1080, height: 1080, ratio: "1:1" },
  { label: "Story", width: 1080, height: 1920, ratio: "9:16" },
  { label: "Landscape", width: 1200, height: 630, ratio: "1200:630" },
];

async function createFixture(page) {
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const context = canvas.getContext("2d");
    context.fillStyle = "#d52b2b";
    context.fillRect(0, 0, 320, 480);
    context.fillStyle = "#1c65bd";
    context.fillRect(320, 0, 320, 480);
    context.fillStyle = "#ffffff";
    context.font = "bold 42px sans-serif";
    context.fillText("AGRIVA TEST", 150, 240);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator('input[type="file"][aria-label="Upload a photograph"]').setInputFiles({
    name: "agriva-browser-fixture.png",
    mimeType: "image/png",
    buffer: Buffer.from(data, "base64"),
  });
  await page.getByText("Photo ready. Drag the preview", { exact: false }).waitFor();
}

async function runEditorJourney({ name, viewport, isMobile = false }) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(`${baseURL}/photo-frame-maker#studio-editor`, { waitUntil: "networkidle" });
    await page.locator("#studio-editor").waitFor();
    await createFixture(page);

    const canvas = page.locator("#studio-editor canvas");
    const before = await canvas.evaluate((node) => node.toDataURL());
    const moveRight = page.getByRole("button", { name: "Move photo right" });
    await moveRight.evaluate((element) => element.scrollIntoView({ block: "center", inline: "center" }));
    await moveRight.click();
    await page.locator("#photo-zoom").evaluate((element) => {
      const input = element;
      input.value = "1.5";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const after = await canvas.evaluate((node) => node.toDataURL());
    assert.notEqual(after, before, `${name}: keyboard reposition and zoom should redraw the preview`);
    const box = await canvas.boundingBox();
    assert.ok(box, `${name}: preview canvas should be visible`);
    if (isMobile) {
      const session = await context.newCDPSession(page);
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width * 0.35, y: box.y + box.height * 0.45 }] });
      await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + box.width * 0.55, y: box.y + box.height * 0.55 }] });
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await session.detach();
    } else {
      await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.45);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.55, { steps: 4 });
      await page.mouse.up();
    }
    const afterDrag = await canvas.evaluate((node) => node.toDataURL());
    assert.notEqual(afterDrag, after, `${name}: pointer drag should reposition the photo`);

    await page.getByLabel("Name", { exact: true }).fill("AGRIVA QA");
    await page.getByLabel("District", { exact: true }).fill("Dinajpur");
    await page.getByRole("button", { name: /Square 1:1/ }).click();

    for (const output of outputSpecs) {
      await page.getByRole("button", { name: new RegExp(`${output.label} ${output.ratio}`) }).click();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "DOWNLOAD IMAGE" }).click(),
      ]);
      const path = await download.path();
      assert.ok(path, `${name}: ${output.label} download should complete`);
      const metadata = await sharp(await readFile(path)).metadata();
      assert.equal(metadata.width, output.width, `${name}: ${output.label} width`);
      assert.equal(metadata.height, output.height, `${name}: ${output.label} height`);
      assert.equal(metadata.format, "png", `${name}: selected PNG output should be PNG`);
    }

    await page.getByRole("button", { name: "JPG", exact: true }).click();
    let jpgMetadata;
    for (const output of outputSpecs) {
      await page.getByRole("button", { name: new RegExp(`${output.label} ${output.ratio}`) }).click();
      const [jpgDownload] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "DOWNLOAD IMAGE" }).click(),
      ]);
      const jpgPath = await jpgDownload.path();
      jpgMetadata = await sharp(await readFile(jpgPath)).metadata();
      assert.equal(jpgMetadata.width, output.width, `${name}: JPG ${output.label} width`);
      assert.equal(jpgMetadata.height, output.height, `${name}: JPG ${output.label} height`);
      assert.equal(jpgMetadata.format, "jpeg", `${name}: JPG ${output.label} MIME/encoding`);
    }

    await page.addScriptTag({ path: axePath });
    const axe = await page.evaluate(async () => window.axe.run(document.querySelector("#studio-editor"), {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    }));
    const serious = axe.violations.filter((item) => ["critical", "serious"].includes(item.impact));
    assert.deepEqual(serious.map((item) => ({ id: item.id, impact: item.impact, help: item.help, nodes: item.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })) })), [], `${name}: serious accessibility violations`);
    assert.deepEqual(errors, [], `${name}: browser runtime errors`);
    return { viewport: name, outputs: outputSpecs.map((item) => item.label), jpg: jpgMetadata.format, axeViolations: axe.violations.length };
  } finally {
    await context.close();
    await browser.close();
  }
}

test("Photo Frame Maker editor works on desktop with real PNG/JPG exports", async () => {
  const result = await runEditorJourney({ name: "desktop", viewport: { width: 1440, height: 1000 } });
  assert.equal(result.outputs.length, 4);
});

test("Photo Frame Maker editor works on mobile with real PNG/JPG exports", async () => {
  const result = await runEditorJourney({
    name: "mobile",
    viewport: devices["iPhone 13"].viewport,
    isMobile: true,
  });
  assert.equal(result.outputs.length, 4);
});

test("farmer category visible breadcrumb matches its BreadcrumbList JSON-LD", async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  try {
    const response = await page.goto(`${baseURL}/farmer-photo-frame`, { waitUntil: "networkidle" });
    assert.ok(response?.ok(), "farmer category route should load");
    const visible = await page.locator('nav[aria-label="Breadcrumb"]').innerText();
    const breadcrumbs = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
      nodes.map((node) => JSON.parse(node.textContent || "{}")).filter((item) => item["@type"] === "BreadcrumbList")
    );
    assert.equal(breadcrumbs.length, 1);
    const items = breadcrumbs[0].itemListElement;
    assert.equal(items.length, 3);
    assert.match(visible, /AGRIVA/);
    assert.match(visible, /Photo Frame Maker/);
    assert.match(visible, /Farmer Photo Frame/i);
    assert.equal(new URL(items[1].item).pathname, "/photo-frame-maker");
    assert.equal(new URL(items[2].item).pathname, "/farmer-photo-frame");
  } finally {
    await browser.close();
  }
});

test("static frame detail breadcrumb and JSON-LD describe the same route", async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  try {
    const response = await page.goto(`${baseURL}/photo-frame-maker/proud-farmer-frame`, { waitUntil: "networkidle" });
    assert.ok(response?.ok(), "detail route should load");
    const breadcrumb = page.locator('nav[aria-label="Breadcrumb"]');
    const visible = await breadcrumb.innerText();
    const links = await breadcrumb.locator("a").evaluateAll((nodes) => nodes.map((node) => node.href));
    const breadcrumbs = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
      nodes.map((node) => JSON.parse(node.textContent || "{}")).filter((item) => item["@type"] === "BreadcrumbList")
    );
    assert.equal(breadcrumbs.length, 1, "detail page should publish one breadcrumb schema");
    assert.match(visible, /Photo Frame Maker/);
    assert.match(visible, /Proud Farmer/i);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    assert.equal(breadcrumbs[0].itemListElement.at(-1).item, canonical);
    assert.equal(new URL(breadcrumbs[0].itemListElement[0].item).pathname, new URL(links[0]).pathname);
    assert.equal(new URL(breadcrumbs[0].itemListElement[1].item).pathname, new URL(links[1]).pathname);
    const visibleLeaf = await breadcrumb.locator(' [aria-current="page"]').innerText();
    assert.equal(breadcrumbs[0].itemListElement.at(-1).name, visibleLeaf);
  } finally {
    await browser.close();
  }
});
