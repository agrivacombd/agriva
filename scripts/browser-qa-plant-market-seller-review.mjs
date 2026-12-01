import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.AGRIVA_QA_ADMIN_EMAIL;
const adminPassword = process.env.AGRIVA_QA_ADMIN_PASSWORD;
const adminId = process.env.AGRIVA_QA_ADMIN_USER_ID;
const nurseryAppId = process.env.AGRIVA_QA_PLANT_NURSERY_APP_ID;
const nurseryUserId = process.env.AGRIVA_QA_PLANT_NURSERY_USER_ID;
const growerAppId = process.env.AGRIVA_QA_PLANT_GROWER_APP_ID;
const growerUserId = process.env.AGRIVA_QA_PLANT_GROWER_USER_ID;
const sellerEmail = process.env.AGRIVA_QA_PLANT_SELLER_EMAIL;
const sellerPassword = process.env.AGRIVA_QA_PLANT_SELLER_PASSWORD;
const sellerUserId = process.env.AGRIVA_QA_PLANT_SELLER_USER_ID;

for (const [name, value] of Object.entries({
  supabaseUrl, serviceKey, adminEmail, adminPassword, adminId,
  nurseryAppId, nurseryUserId, growerAppId, growerUserId,
  sellerEmail, sellerPassword, sellerUserId,
})) assert.ok(value, `${name} is required for authenticated seller-review browser QA`);

async function serviceRead(path) {
  const response = await fetch(`${supabaseUrl}${path}`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  const text = await response.text();
  assert.equal(response.status, 200, `Service verification query failed: ${path} — ${text}`);
  return text ? JSON.parse(text) : null;
}

const browser = await chromium.launch({ headless: true });
const results = [];
const pageErrors = [];
await mkdir("test-results/plant-market-seller-review", { recursive: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => {
    if (request.url().includes("/storage/v1/object/identity-verification/")) {
      console.error("verification storage request failed", request.method(), request.url(), request.failure()?.errorText || "unknown");
    }
  });
  page.on("response", (response) => {
    if (response.url().includes("/storage/v1/object/identity-verification/")) {
      console.log("verification storage response", response.status(), response.request().method());
    }
  });

  await page.goto(`${baseUrl}/login?next=%2Fadmin%2Fplant-market-applications`, { waitUntil: "domcontentloaded" });
  const consentDialog = page.getByRole("dialog", { name: "কুকি ও গোপনীয়তা পছন্দ" });
  await consentDialog.waitFor({ state: "visible", timeout: 10000 });
  await consentDialog.getByRole("button", { name: "শুধু প্রয়োজনীয়", exact: true }).click();
  await consentDialog.waitFor({ state: "hidden" });
  await page.getByLabel("ইমেইল ঠিকানা").fill(adminEmail);
  await page.locator('input[autocomplete="current-password"]').fill(adminPassword);
  await page.getByRole("button", { name: "লগইন করুন", exact: true }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/admin"), { timeout: 15000 });

  const route = "/admin/plant-market-applications";
  await page.goto(`${baseUrl}${route}?status=pending&category=nursery_owner`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Plant Market seller verification" }).waitFor();
  await page.getByRole("heading", { name: "Nursery & plant seller checks" }).waitFor();
  await page.getByText("Synthetic Green Nursery", { exact: true }).first().waitFor();
  assert.equal(await page.getByText("Synthetic Plant Grower", { exact: true }).count(), 0, "Nursery category filter must exclude plant growers");
  await page.getByText("Nursery name & location").waitFor();
  await page.getByText("Seller policy consent").waitFor();
  await page.getByText("Application history (1 events)").waitFor();
  await page.getByRole("link", { name: /Nursery \/ plant photos/ }).waitFor();
  results.push({ test: "authenticated Plant Market queue renders nursery application, checklist, lifecycle history and private evidence link", status: "passed" });

  await page.goto(`${baseUrl}${route}?status=pending&category=plant_grower`, { waitUntil: "domcontentloaded" });
  await page.getByText("Synthetic Plant Grower", { exact: true }).first().waitFor();
  assert.equal(await page.getByText("Synthetic Green Nursery", { exact: true }).count(), 0, "Plant grower category filter must exclude nursery owners");
  results.push({ test: "Plant Market category filter isolates plant growers from nursery owners", status: "passed" });

  const widths = [390, 768, 1024, 1440];
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    assert.ok(dimensions.document <= dimensions.viewport + 1, `Plant Market review workspace overflows at ${width}px: ${JSON.stringify(dimensions)}`);
    await page.screenshot({
      path: `test-results/plant-market-seller-review/plant-market-review-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    results.push({ test: `Plant Market review responsive layout at ${width}px`, status: "passed", ...dimensions });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/admin/command-center`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Open admin navigation" }).click();
  const nav = page.getByRole("dialog", { name: "Admin navigation" });
  await nav.getByRole("textbox", { name: "Search admin pages" }).fill("Plant Market verification");
  await nav.locator('a[href="/admin/plant-market-applications"]').waitFor({ state: "visible" });
  await nav.locator('a[href="/admin/plant-market-applications"]').click();
  await page.getByRole("heading", { name: "Plant Market seller verification" }).waitFor();
  results.push({ test: "mobile Admin navigation search opens the dedicated Plant Market verification workspace", status: "passed" });

  await page.goto(`${baseUrl}${route}?status=pending&category=nursery_owner`, { waitUntil: "domcontentloaded" });
  const nurseryCard = page.locator("article").filter({ hasText: "Synthetic Green Nursery" });
  await nurseryCard.getByRole("button", { name: "Approve & grant access" }).waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await nurseryCard.getByRole("button", { name: "Approve & grant access" }).click();
  await nurseryCard.waitFor({ state: "detached", timeout: 15000 });
  await page.goto(`${baseUrl}${route}?status=approved&category=nursery_owner`, { waitUntil: "domcontentloaded" });
  await page.getByText("Synthetic Green Nursery", { exact: true }).first().waitFor();
  await page.getByText("approved", { exact: true }).first().waitFor();
  results.push({ test: "Admin confirms and approves a Plant Market nursery application", status: "passed" });

  const nurseryRows = await serviceRead(`/rest/v1/module_access_applications?id=eq.${nurseryAppId}&select=id,user_id,module,status,reviewed_by,review_note`);
  assert.equal(nurseryRows.length, 1);
  assert.equal(nurseryRows[0].status, "approved");
  assert.equal(nurseryRows[0].module, "plant_market");
  assert.equal(nurseryRows[0].reviewed_by, adminId);
  const nurseryGrants = await serviceRead(`/rest/v1/user_module_grants?user_id=eq.${nurseryUserId}&module=eq.plant_market&select=permission,status,scope_type,scope_id`);
  assert.deepEqual(new Set(nurseryGrants.filter((grant) => grant.status === "active").map((grant) => grant.permission)), new Set(["read", "create", "update"]));
  assert.ok(nurseryGrants.filter((grant) => grant.status === "active").every((grant) => grant.scope_type === "global" && grant.scope_id === null), "Plant Market grants must remain global");
  const nurseryProfile = await serviceRead(`/rest/v1/gardener_profiles?user_id=eq.${nurseryUserId}&select=verification_status,district`);
  assert.equal(nurseryProfile[0]?.verification_status, "verified");
  const nurseryEvents = await serviceRead(`/rest/v1/module_access_application_events?application_id=eq.${nurseryAppId}&select=event_type,note`);
  assert.ok(nurseryEvents.some((event) => event.event_type === "approved"), "Approval must create a lifecycle event");
  results.push({ test: "approved nursery receives verified gardener profile, global read/create grants and approval audit event", status: "passed" });

  await page.goto(`${baseUrl}${route}?status=pending&category=plant_grower`, { waitUntil: "domcontentloaded" });
  const growerCard = page.locator("article").filter({ hasText: "Synthetic Plant Grower" });
  await growerCard.getByRole("textbox", { name: "Review note" }).fill("Synthetic review rejected: supplier provenance evidence is incomplete.");
  page.once("dialog", (dialog) => dialog.accept());
  await growerCard.getByRole("button", { name: "Reject" }).click();
  await growerCard.waitFor({ state: "detached", timeout: 15000 });
  await page.goto(`${baseUrl}${route}?status=rejected&category=plant_grower`, { waitUntil: "domcontentloaded" });
  await page.getByText("Synthetic Plant Grower", { exact: true }).first().waitFor();
  results.push({ test: "Admin rejects a Plant Market grower application with a mandatory review note", status: "passed" });

  const growerRows = await serviceRead(`/rest/v1/module_access_applications?id=eq.${growerAppId}&select=id,user_id,module,status,reviewed_by,review_note`);
  assert.equal(growerRows.length, 1);
  assert.equal(growerRows[0].status, "rejected");
  assert.equal(growerRows[0].module, "plant_market");
  assert.equal(growerRows[0].reviewed_by, adminId);
  assert.match(growerRows[0].review_note || "", /supplier provenance evidence is incomplete/);
  const growerGrants = await serviceRead(`/rest/v1/user_module_grants?user_id=eq.${growerUserId}&module=eq.plant_market&select=permission,status`);
  assert.equal(growerGrants.filter((grant) => grant.status === "active").length, 0, "Rejected applicant must not receive active module grants");
  const growerProfile = await serviceRead(`/rest/v1/gardener_profiles?user_id=eq.${growerUserId}&select=verification_status`);
  assert.equal(growerProfile[0]?.verification_status, "rejected");
  const growerEvents = await serviceRead(`/rest/v1/module_access_application_events?application_id=eq.${growerAppId}&select=event_type,note`);
  assert.ok(growerEvents.some((event) => event.event_type === "rejected" && /supplier provenance/.test(event.note || "")), "Rejection must create a note-bearing lifecycle event");
  results.push({ test: "rejected grower receives rejected profile, no seller grant and note-bearing audit event", status: "passed" });

  // Copy only the persisted consent preference into a fresh context; do not share the Admin auth session.
  const consentStorage = await page.evaluate(() =>
    Object.entries(window.localStorage).filter(([key]) => /consent|cookie/i.test(key))
  );
  const consentCookies = (await page.context().cookies()).filter((cookie) => /consent|cookie/i.test(cookie.name));
  const sellerContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    storageState: { cookies: consentCookies, origins: [] },
  });
  await sellerContext.addInitScript((entries) => {
    for (const [key, value] of entries) window.localStorage.setItem(key, value);
  }, consentStorage);
  const sellerPage = await sellerContext.newPage();
  sellerPage.on("pageerror", (error) => pageErrors.push(error.message));
  sellerPage.on("request", (request) => {
    if (request.url().includes("/storage/v1/object/identity-verification/")) {
      console.log("verification storage request started", request.method(), request.url());
    }
  });
  sellerPage.on("requestfailed", (request) => {
    if (request.url().includes("/storage/v1/object/identity-verification/")) {
      console.error("verification storage request failed", request.method(), request.url(), request.failure()?.errorText || "unknown");
    }
  });
  sellerPage.on("response", (response) => {
    if (response.url().includes("/storage/v1/object/identity-verification/")) {
      console.log("verification storage response", response.status(), response.request().method());
    }
  });
  await sellerPage.goto(`${baseUrl}/login?next=%2Faccount%2Fverification%3Fmodule%3Dplant_market`, { waitUntil: "domcontentloaded" });
  await sellerPage.getByLabel("ইমেইল ঠিকানা").fill(sellerEmail);
  await sellerPage.locator('input[autocomplete="current-password"]').fill(sellerPassword);
  await sellerPage.getByRole("button", { name: "লগইন করুন", exact: true }).click();
  await sellerPage.waitForURL((url) => url.pathname === "/account/verification", { timeout: 15000 });
  await sellerPage.getByRole("heading", { name: "বিক্রেতা আবেদন ও যাচাই" }).waitFor();
  await sellerPage.locator('select[name="sellerCategory"]').selectOption("hobby_gardener");
  await sellerPage.locator('input[name="contactName"]').fill("Synthetic Authenticated Seller");
  await sellerPage.locator('input[name="contactPhone"]').fill("01700000000");
  await sellerPage.locator('select[name="district"]').selectOption({ label: "দিনাজপুর (Dinajpur)" });
  const plantUpazila = sellerPage.locator('select[name="upazila"] option[value="দিনাজপুর সদর"]');
  await plantUpazila.waitFor({ state: "attached", timeout: 10000 });
  await sellerPage.locator('select[name="upazila"]').selectOption({ value: "দিনাজপুর সদর" });
  await sellerPage.locator('textarea[name="fullAddress"]').fill("দিনাজপুর সদর, দিনাজপুর — authenticated UI submission test");
  await sellerPage.locator('input[name="gardeningTypes"][value="fruit_saplings"]').check();
  await sellerPage.locator('select[name="operatingModel"]').selectOption("own_grown");
  await sellerPage.locator('textarea[name="sourceDeclaration"]').fill("নিজস্বভাবে উৎপাদিত ফলের চারা ও কলম বিক্রি করি; প্রতিটি চারার উৎস ও পরিচর্যার তথ্য দিতে পারব।");
  // Hobby-gardener category deliberately leaves experience and nursery details blank to verify optional/conditional fields.
  const mobileCameraInputs = sellerPage.locator('form.mt-7.space-y-6 input[type="file"][capture="environment"]');
  await mobileCameraInputs.nth(0).setInputFiles({
    name: "synthetic-nid-front.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
  });
  await mobileCameraInputs.nth(1).setInputFiles({
    name: "synthetic-nid-back.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
  });
  await sellerPage.locator('form.mt-7.space-y-6 input[type="file"][multiple][accept="image/*,.pdf"]').setInputFiles([
    { name: "nursery-support-1.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 1\\n%%EOF\\n") },
    { name: "nursery-support-2.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 2\\n%%EOF\\n") },
    { name: "nursery-support-3.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 3\\n%%EOF\\n") },
    { name: "nursery-support-4.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 4\\n%%EOF\\n") },
  ]);
  assert.equal(await sellerPage.locator('form.mt-7.space-y-6 input[type="file"][multiple][accept="image/*,.pdf"]').count(), 1);
  const mobileEvidenceDebug = await mobileCameraInputs.evaluateAll((inputs) => inputs.map((input) => ({
    capture: input.getAttribute("capture"),
    files: Array.from(input.files || []).map((file) => file.name),
  })));
  console.log("mobile evidence selection debug", JSON.stringify(mobileEvidenceDebug));
  await sellerPage.screenshot({ path: "test-results/plant-market-seller-review/seller-upload-step.png", fullPage: true });
  await sellerPage.getByText("সামনের অংশ নির্বাচন করা হয়েছে", { exact: true }).waitFor();
  await sellerPage.getByText("পেছনের অংশ নির্বাচন করা হয়েছে", { exact: true }).waitFor();
  for (const fileName of ["synthetic-nid-front.jpg","synthetic-nid-back.jpg","nursery-support-1.pdf","nursery-support-2.pdf","nursery-support-3.pdf","nursery-support-4.pdf"]) {
    await sellerPage.getByText(fileName, { exact: true }).waitFor();
  }
  await sellerPage.getByText("সর্বোচ্চ ২০টি নথি", { exact: false }).waitFor();
  await sellerPage.locator('input[name="policyAccepted"]').check();
  await sellerPage.getByRole("button", { name: "আবেদন জমা দিন" }).click();
  const plantSubmissionStatus = sellerPage.getByRole("status");
  await plantSubmissionStatus.waitFor({ state: "visible", timeout: 30000 });
  const plantSubmissionMessage = (await plantSubmissionStatus.innerText()).trim();
  assert.match(plantSubmissionMessage, /আপনার আবেদন জমা হয়েছে/, `Plant Market application submission failed: ${plantSubmissionMessage}`);
  const submittedRows = await serviceRead(`/rest/v1/module_access_applications?user_id=eq.${sellerUserId}&module=eq.plant_market&select=id,user_id,module,status,applicant_data`);
  assert.equal(submittedRows.length, 1, "Authenticated seller form must create exactly one Plant Market application");
  assert.equal(submittedRows[0].status, "pending");
  assert.equal(submittedRows[0].applicant_data.seller_category, "hobby_gardener");
  assert.equal(submittedRows[0].applicant_data.experience_note, null, "Optional experience note must be accepted blank");
  assert.equal(submittedRows[0].applicant_data.nursery_name, null, "Non-nursery seller must not need nursery details");
  assert.equal(submittedRows[0].applicant_data.evidence_paths.length, 6, "Plant Market must accept more than the legacy five-document cap");
  assert.deepEqual(new Set(submittedRows[0].applicant_data.evidence_types), new Set(["nid_front", "nid_back", "other"]));
  const sellerEvents = await serviceRead(`/rest/v1/module_access_application_events?application_id=eq.${submittedRows[0].id}&select=event_type`);
  assert.ok(sellerEvents.some((event) => event.event_type === "submitted"), "Seller submission must write a lifecycle event");
  results.push({ test: "authenticated seller submits the real Plant Market form with private NID evidence and optional experience/nursery fields blank", status: "passed" });

  // The same authenticated account may apply independently to Marketplace.
  await sellerPage.getByRole("button", { name: /Marketplace/ }).click();
  await sellerPage.locator('select[name="sellerCategory"]').selectOption("retailer");
  await sellerPage.locator('input[name="contactName"]').fill("Synthetic Authenticated Seller");
  await sellerPage.locator('input[name="contactPhone"]').fill("01700000000");
  await sellerPage.locator('select[name="district"]').selectOption({ label: "দিনাজপুর (Dinajpur)" });
  await sellerPage.locator('select[name="upazila"] option[value="দিনাজপুর সদর"]').waitFor({ state: "attached", timeout: 10000 });
  await sellerPage.locator('select[name="upazila"]').selectOption({ value: "দিনাজপুর সদর" });
  await sellerPage.locator('textarea[name="fullAddress"]').fill("দিনাজপুর সদর, দিনাজপুর — Marketplace authenticated UI submission test");
  await sellerPage.locator('input[name="organizationName"]').fill("Synthetic AGRIVA Retail Shop");
  // Business description, trade licence and website are intentionally left blank.
  await sellerPage.locator('textarea[name="sourceDeclaration"]').fill("কৃষি উপকরণ ও বাগান সামগ্রী নির্ভরযোগ্য স্থানীয় সরবরাহকারীর কাছ থেকে সংগ্রহ করে বিক্রি করি।");
  const marketplaceCameraInputs = sellerPage.locator('form.mt-7.space-y-6 input[type="file"][capture="environment"]');
  await marketplaceCameraInputs.nth(0).setInputFiles({
    name: "marketplace-nid-front.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
  });
  await marketplaceCameraInputs.nth(1).setInputFiles({
    name: "marketplace-nid-back.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
  });
  await sellerPage.locator('input[name="policyAccepted"]').check();
  await sellerPage.getByRole("button", { name: "আবেদন জমা দিন" }).click();
  await sellerPage.getByText("আপনার আবেদন জমা হয়েছে।", { exact: false }).waitFor({ timeout: 20000 });
  const marketplaceRows = await serviceRead(`/rest/v1/module_access_applications?user_id=eq.${sellerUserId}&module=eq.marketplace&select=id,user_id,module,status,organization_id,applicant_data`);
  assert.equal(marketplaceRows.length, 1, "Authenticated seller form must create exactly one Marketplace application");
  assert.equal(marketplaceRows[0].status, "pending");
  assert.equal(marketplaceRows[0].applicant_data.seller_category, "retailer");
  assert.equal(marketplaceRows[0].applicant_data.business_description, "", "Optional business description must be accepted blank");
  assert.equal(marketplaceRows[0].applicant_data.trade_license, "", "Trade licence must remain optional for this test category");
  assert.ok(marketplaceRows[0].organization_id, "Marketplace application must be linked to its pending organization");
  const orgRows = await serviceRead(`/rest/v1/organizations?id=eq.${marketplaceRows[0].organization_id}&owner_id=eq.${sellerUserId}&select=id,name,organization_type,status`);
  assert.equal(orgRows.length, 1);
  assert.equal(orgRows[0].name, "Synthetic AGRIVA Retail Shop");
  assert.equal(orgRows[0].status, "pending");
  results.push({ test: "authenticated seller independently submits Marketplace application with optional business description, trade licence and website blank", status: "passed" });
  await sellerContext.close();

  assert.deepEqual(pageErrors, [], `Uncaught browser runtime errors: ${pageErrors.join("; ")}`);
  results.push({ test: "no uncaught browser runtime errors", status: "passed" });
  console.log(JSON.stringify({ status: "passed", results }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ status: "failed", results, error: error?.stack ?? String(error) }, null, 2));
  throw error;
} finally {
  await browser.close();
}
