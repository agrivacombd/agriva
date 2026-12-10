import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const baseUrl = (process.env.PLAYWRIGHT_BASE_URL || "").replace(/\/$/, "");
assert.ok(baseUrl, "PLAYWRIGHT_BASE_URL is required");

const routes = ["/", "/en", "/marketplace", "/plant-market", "/marketplace/black-rice-seeds", "/plant-market/basor-lota-flower-plant", "/login"];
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

    const llmsResponse = await page.request.get(baseUrl + "/llms.txt");
    assert.equal(llmsResponse.status(), 200, "/llms.txt must be publicly accessible");
    assert.match(await llmsResponse.text(), /AGRIVA/);
    for (const route of routes) {
      const response = await page.goto(baseUrl + route, { waitUntil: "domcontentloaded", timeout: 60000 });
      assert.ok(response, `No document response for ${route}`);
      assert.equal(response.status(), 200, `${route} returned HTTP ${response.status()}`);
      await page.locator("body").waitFor({ state: "visible" });
      await page.waitForTimeout(1200);

      if (route === "/marketplace" || route === "/plant-market") {
        await page.locator('input[type="search"]').first().waitFor({ state: "visible" });
        const productLinks = await page.locator(route === "/marketplace" ? 'a[href^="/marketplace/"]' : 'a[href^="/plant-market/"]').count();
        assert.ok(productLinks > 0, `${route} did not render product links`);
      }
      if (route === "/marketplace/black-rice-seeds" || route === "/plant-market/basor-lota-flower-plant") {
        await page.getByRole("heading", { level: 1 }).waitFor({ state: "visible" });
        await page.getByRole("button", { name: /Add to Cart/i }).first().waitFor({ state: "visible" });
        await page.getByRole("button", { name: /Buy Now/i }).first().waitFor({ state: "visible" });
      }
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
      }));
      assert.ok(state.title, `${route} has no document title`);
      if (route === "/") {
        assert.equal(state.pathname, "/", `Bangla homepage unexpectedly redirected to ${state.pathname}`);
        assert.equal(state.language, "bn", `Bangla homepage rendered with lang=${state.language}`);
        assert.match(state.title, /কৃষি মার্কেটপ্লেস/, `Root route did not render the updated Bangla marketplace-first homepage: ${state.title}`);
      }
      if (route === "/en") {
        assert.equal(state.language, "en", `English homepage rendered with lang=${state.language}`);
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
