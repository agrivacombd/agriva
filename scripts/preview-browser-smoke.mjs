import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const baseUrl = (process.env.PLAYWRIGHT_BASE_URL || "").replace(/\/$/, "");
assert.ok(baseUrl, "PLAYWRIGHT_BASE_URL is required");

const routes = ["/", "/en", "/marketplace", "/plant-market", "/marketplace/category/premium-food-grains", "/marketplace/category/seeds/rice-seeds", "/marketplace/category/seeds/vegetable-seeds", "/marketplace/category/premium-food-grains/edible-seeds", "/marketplace/black-rice-seeds", "/plant-market/basor-lota-flower-plant", "/login"];
const browser = await chromium.launch({ headless: true });
const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const extraHTTPHeaders = bypassSecret ? { "x-vercel-protection-bypass": bypassSecret } : {};
const results = [];
const pageErrors = [];

try {
  for (const viewport of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1440, height: 1000 },
  ]) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, extraHTTPHeaders });
    page.on("pageerror", error => pageErrors.push({ route: page.url(), message: error.message }));
    // The CI runner is outside Bangladesh. Persist the Bangla locale choice so
    // the root route tests the actual Bangladesh-first homepage, not /en.
    await page.context().addCookies([{
      name: "agriva-locale",
      value: "bn",
      domain: new URL(baseUrl).hostname,
      path: "/",
      secure: true,
      sameSite: "Lax",
    }]);

    for (const route of routes) {
      const response = await page.goto(baseUrl + route, { waitUntil: "domcontentloaded", timeout: 60000 });
      assert.ok(response, `No document response for ${route}`);
      assert.equal(response.status(), 200, `${route} returned HTTP ${response.status()}`);
      await page.locator("body").waitFor({ state: "visible" });
      await page.waitForTimeout(1200);

      if (route === "/login") {
        await page.getByRole("heading", { name: /আপনার AGRIVA অ্যাকাউন্টে লগইন করুন|Sign in to your AGRIVA account/i }).waitFor({ state: "visible" });
        await page.locator('input[type="email"]').waitFor({ state: "visible" });
        await page.locator('input[autocomplete="current-password"]').waitFor({ state: "visible" });
        await page.locator('button[type="submit"]').waitFor({ state: "visible" });
      }


      const state = await page.evaluate(() => ({
        title: document.title,
        headingCount: document.querySelectorAll("h1").length,
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyTextLength: (document.body?.innerText || "").trim().length,
        language: document.documentElement.lang,
        pathname: window.location.pathname,
        structuredDataTypes: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).flatMap(script => {
          try {
            const collectTypes = value => {
              if (Array.isArray(value)) return value.flatMap(collectTypes);
              if (!value || typeof value !== "object") return [];
              return [
                ...(Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]].filter(Boolean)),
                ...Object.entries(value).filter(([key]) => key !== "@type").flatMap(([, nested]) => collectTypes(nested)),
              ];
            };
            return collectTypes(JSON.parse(script.textContent || "null"));
          } catch {
            return ["INVALID_JSON_LD"];
          }
        }),
      }));
      assert.ok(state.title, `${route} has no document title`);
      if (route === "/") {
        assert.equal(state.pathname, "/", `Bangla homepage unexpectedly redirected to ${state.pathname}`);
        assert.equal(state.language, "bn", `Bangla homepage rendered with lang=${state.language}`);
        assert.match(state.title, /বাংলাদেশের কৃষি/, `Root route did not render the Bangladesh-first homepage: ${state.title}`);
      }
      if (route === "/en") {
        assert.equal(state.language, "en", `English homepage rendered with lang=${state.language}`);
      }
      if (route === "/") {
        for (const type of ["Organization", "WebSite", "WebPage", "ItemList", "FAQPage"]) {
          assert.ok(state.structuredDataTypes.includes(type), `Homepage is missing ${type} structured data: ${JSON.stringify(state.structuredDataTypes)}`);
        }
      }
      if (route === "/marketplace" || route === "/plant-market" || route.startsWith("/marketplace/category/")) {
        for (const type of ["CollectionPage", "ItemList", "BreadcrumbList"]) {
          assert.ok(state.structuredDataTypes.includes(type), `${route} is missing ${type} structured data: ${JSON.stringify(state.structuredDataTypes)}`);
        }
      }
      if (route.startsWith("/marketplace/category/")) {
        assert.ok(state.structuredDataTypes.includes("FAQPage"), `${route} is missing FAQPage structured data`);
        assert.ok(await page.locator("body").innerText().then(text => /সাধারণ প্রশ্ন ও উত্তর/.test(text)),
          `${route} is missing its visible buyer guide and FAQ content`);
      }
      if ((route.startsWith("/marketplace/") && !route.startsWith("/marketplace/category/")) || route.startsWith("/plant-market/")) {
        for (const type of ["Product", "BreadcrumbList"]) {
          assert.ok(state.structuredDataTypes.includes(type), `${route} is missing ${type} structured data: ${JSON.stringify(state.structuredDataTypes)}`);
        }
        // Package-priced products have quantity-dependent tiers, so the base
        // database price must not be published as a misleading single Offer.
        if (route === "/marketplace/black-rice-seeds") {
          assert.ok(!state.structuredDataTypes.includes("Offer"),
            `${route} must not expose a single-price Offer for package-tier pricing`);
        } else {
          assert.ok(state.structuredDataTypes.includes("Offer"),
            `${route} is missing Offer structured data: ${JSON.stringify(state.structuredDataTypes)}`);
        }
      }
      if (route.startsWith("/marketplace/") && !route.startsWith("/marketplace/category/")) {
        assert.ok([...state.title].length <= 60, `${route} product title exceeds 60 characters: ${state.title}`);
        assert.ok(!/\bin(?: Bangladesh)? \| AGRIVA$/i.test(state.title), `${route} product title retains a redundant or truncated country suffix: ${state.title}`);
      }
      assert.ok(!/^login\b/i.test(state.title.trim()), `${route} rendered the Vercel authentication page instead of the application: ${state.title}`);
      assert.ok(!/vercel/i.test(await page.locator("body").innerText()), `${route} rendered Vercel protection content instead of the application`);
      assert.ok(state.headingCount > 0, `${route} has no visible page heading`);
      assert.ok(state.bodyTextLength > 80, `${route} rendered almost no visible text`);
      assert.ok(state.documentWidth <= state.viewportWidth + 1,
        `${route} horizontal overflow at ${viewport.width}px: ${JSON.stringify(state)}`);

      await mkdir("test-results/preview-smoke", { recursive: true });
      await page.screenshot({
        path: `test-results/preview-smoke/${route.slice(1)}-${viewport.name}.png`,
        fullPage: true,
        animations: "disabled",
      });
      if (route === "/marketplace") {
        const search = page.getByRole("searchbox", { name: "কৃষিপণ্য খুঁজুন" });
        await search.fill("কালো ধানের বীজ");
        const card = page.locator('[data-storefront-product="marketplace"]').filter({ hasText: /কালো ধানের বীজ/i }).first();
        await card.waitFor({ state: "visible", timeout: 10000 });
        await card.locator('a[aria-label$="পণ্যের বিস্তারিত দেখুন"]').first().click();
        await page.waitForURL(url => url.pathname === "/marketplace/black-rice-seeds", { timeout: 15000 });
        await page.getByRole("heading", { level: 1 }).waitFor({ state: "visible" });
        const sharedProductSections = ["পণ্যের পরিচিতি", "ক্যাটাগরি অনুযায়ী স্পেসিফিকেশন", "ব্যবহার ও নির্দেশনা", "পণ্যের বৈশিষ্ট্য", "ওজন ও ডেলিভারি তথ্য"];
        for (const title of sharedProductSections) {
          await page.locator("#product-details summary").filter({ hasText: title }).waitFor({ state: "visible" });
        }
        await page.screenshot({ path: `test-results/preview-smoke/marketplace-product-details-${viewport.name}.png`, fullPage: true, animations: "disabled" });
        // Verify the purchase area without submitting an order. Public sample
        // products are intentionally non-purchasable; live listings expose Buy Now.
        const purchaseOptions = page.locator("#purchase-options");
        await purchaseOptions.waitFor({ state: "visible" });
        const sampleNotice = purchaseOptions.getByText("এটি শুধু UI প্রিভিউ। নমুনা পণ্যে অর্ডার করা যাবে না।");
        if (await sampleNotice.isVisible().catch(() => false)) {
          assert.ok(await purchaseOptions.isVisible(), "Sample product must clearly disclose that ordering is disabled");
          assert.equal(await purchaseOptions.getByRole("button", { name: "Buy Now" }).count(), 0,
            "Non-purchasable sample product must not expose a Buy Now action");
        } else {
          // Live listings expose cart/checkout controls, not a literal "Buy Now" button.
          const purchaseAction = purchaseOptions.getByRole("button").first();
          await purchaseAction.waitFor({ state: "visible" });
          // A live listing can still be temporarily unavailable (e.g. zero stock
          // or missing valid price); verify the purchase UI renders without
          // requiring an orderable state from preview fixture data.
          assert.ok(await purchaseAction.isVisible(), "Live listing must render its purchase control");
        }
        await page.goto(baseUrl + route, { waitUntil: "domcontentloaded", timeout: 60000 });
      }
      if (route === "/plant-market") {
        const search = page.getByRole("searchbox", { name: "গাছ, চারা বা টব খুঁজুন" });
        await search.fill("বাসরলতা");
        const card = page.locator('[data-storefront-product="plant"]').filter({ hasText: /বাসরলতা/i }).first();
        await card.waitFor({ state: "visible", timeout: 10000 });
        await card.locator('a[aria-label$="পণ্যের বিস্তারিত দেখুন"]').first().click();
        await page.waitForURL(url => url.pathname === "/plant-market/basor-lota-flower-plant", { timeout: 15000 });
        await page.getByRole("heading", { level: 1 }).waitFor({ state: "visible" });
        await page.goto(baseUrl + route, { waitUntil: "domcontentloaded", timeout: 60000 });
      }
      results.push({ route, viewport: viewport.name, status: "passed", ...state });
    }
    // Anonymous dashboard access must return to login with a safe local next path.
    const guardPage = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, extraHTTPHeaders });
    const guardResponse = await guardPage.goto(baseUrl + "/dashboard", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert.ok(guardResponse, "No response for protected dashboard");
    await guardPage.waitForURL(url => url.pathname === "/login" && url.searchParams.get("next") === "/dashboard", { timeout: 15000 });
    results.push({ route: "/dashboard", viewport: viewport.name, status: "redirected-to-login" });
    await guardPage.close();
    await page.close();
  }

  assert.deepEqual(pageErrors, [], `Uncaught browser page errors: ${JSON.stringify(pageErrors)}`);
  console.log(JSON.stringify({ status: "passed", baseUrl, results, pageErrors }, null, 2));
} finally {
  await browser.close();
}
