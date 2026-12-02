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
const draftApiResponses = [];
const applicationApiResponses = [];
await mkdir("test-results/plant-market-seller-review", { recursive: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.on("pageerror", (error) => pageErrors.push(error.message));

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
  sellerPage.on("response", async (response) => {
    const pathname = new URL(response.url()).pathname;
    if (pathname === "/api/identity/applications" && response.request().method() === "POST") {
      let body = "";
      try { body = await response.text(); } catch {}
      applicationApiResponses.push({ status: response.status(), body });
    }
    if (pathname === "/api/identity/drafts" && response.request().method() === "PUT") {
      let body = "";
      try { body = await response.text(); } catch {}
      draftApiResponses.push({ status: response.status(), body });
    }
  });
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
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.locator('input[name="contactName"]').fill("Synthetic Authenticated Seller");
  // Keep the phone provisioned and confirmed by the isolated Supabase Auth fixture.
  // Replacing it with an arbitrary number correctly clears the verified state in the UI.
  const verifiedAuthPhone = await sellerPage.locator('input[name="contactPhone"]').inputValue();
  assert.match(verifiedAuthPhone, /^\+8801[3-9]\d{8}$/, "Seller fixture must load its confirmed Bangladesh Auth phone");
  await sellerPage.getByText("ফোন নম্বর যাচাই সম্পন্ন", { exact: true }).waitFor({ timeout: 10000 });
  await sellerPage.locator('select[name="district"]').selectOption({ label: "দিনাজপুর (Dinajpur)" });
  const plantUpazila = sellerPage.locator('select[name="upazila"] option[value="দিনাজপুর সদর"]');
  await plantUpazila.waitFor({ state: "attached", timeout: 10000 });
  await sellerPage.locator('select[name="upazila"]').selectOption({ value: "দিনাজপুর সদর" });
  await sellerPage.locator('textarea[name="fullAddress"]').fill("দিনাজপুর সদর, দিনাজপুর — authenticated UI submission test");
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.locator('input[name="gardeningTypes"][value="fruit_saplings"]').check();
  await sellerPage.locator('select[name="operatingModel"]').selectOption("own_grown");
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.locator('textarea[name="sourceDeclaration"]').fill("নিজস্বভাবে উৎপাদিত ফলের চারা ও কলম বিক্রি করি; প্রতিটি চারার উৎস ও পরিচর্যার তথ্য দিতে পারব।");
  await sellerPage.getByRole("button", { name: "Draft সংরক্ষণ" }).click();
  await sellerPage.getByText("আপনার ফর্মের তথ্য নিরাপদে Draft হিসেবে সংরক্ষণ হয়েছে", { exact: false }).waitFor({ timeout: 20000 });
  await sellerPage.reload({ waitUntil: "domcontentloaded" });
  await sellerPage.getByText("আপনার আগের Draft ফিরিয়ে আনা হয়েছে", { exact: false }).waitFor({ timeout: 20000 });
  assert.equal(await sellerPage.locator('input[name="contactName"]').inputValue(), "Synthetic Authenticated Seller", "Draft must restore applicant contact details");
  assert.equal(await sellerPage.locator('input[name="contactPhone"]').inputValue(), verifiedAuthPhone, "Draft must restore the Auth-verified phone number");
  assert.equal(await sellerPage.locator('input[name="gardeningTypes"][value="fruit_saplings"]').isChecked(), true, "Draft must restore selected Plant Market checkbox groups");
  assert.equal(await sellerPage.locator('select[name="operatingModel"]').inputValue(), "own_grown", "Draft must restore the selected operating model");
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  assert.equal(await sellerPage.locator('textarea[name="sourceDeclaration"]').inputValue(), "নিজস্বভাবে উৎপাদিত ফলের চারা ও কলম বিক্রি করি; প্রতিটি চারার উৎস ও পরিচর্যার তথ্য দিতে পারব।", "Draft must restore source declaration");
  // Evidence inputs are on step 4; keep that step visible while selecting camera/gallery files.
  // Hobby-gardener category deliberately leaves experience and nursery details blank to verify optional/conditional fields.
  const visibleEvidenceStep = sellerPage.locator('section[data-onboarding-step="4"]:visible');
  const mobileCameraInputs = visibleEvidenceStep.locator('input[type="file"][capture="environment"]');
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
  await visibleEvidenceStep.locator('input[type="file"][multiple][accept="image/*,.pdf"]').setInputFiles([
    { name: "nursery-support-1.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 1\\n%%EOF\\n") },
    { name: "nursery-support-2.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 2\\n%%EOF\\n") },
    { name: "nursery-support-3.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 3\\n%%EOF\\n") },
    { name: "nursery-support-4.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\\nSynthetic support 4\\n%%EOF\\n") },
  ]);
  assert.equal(await visibleEvidenceStep.locator('input[type="file"][multiple][accept="image/*,.pdf"]').count(), 1);
  const mobileEvidenceDebug = await mobileCameraInputs.evaluateAll((inputs) => inputs.map((input) => ({
    capture: input.getAttribute("capture"),
    files: Array.from(input.files || []).map((file) => file.name),
  })));
  console.log("mobile evidence selection debug", JSON.stringify(mobileEvidenceDebug));
  await sellerPage.screenshot({ path: "test-results/plant-market-seller-review/seller-upload-step.png", fullPage: true });
  await visibleEvidenceStep.getByText("সামনের অংশ নির্বাচন করা হয়েছে", { exact: true }).waitFor();
  await visibleEvidenceStep.getByText("পেছনের অংশ নির্বাচন করা হয়েছে", { exact: true }).waitFor();
  for (const fileName of ["synthetic-nid-front.jpg","synthetic-nid-back.jpg","nursery-support-1.pdf","nursery-support-2.pdf","nursery-support-3.pdf","nursery-support-4.pdf"]) {
    await visibleEvidenceStep.getByText(fileName, { exact: true }).waitFor();
  }
  await visibleEvidenceStep.getByText("সর্বোচ্চ ২০টি নথি", { exact: false }).waitFor();

  await sellerPage.locator('input[name="policyAccepted"]').check();
  const invalidFormFields = await sellerPage.locator('form[novalidate]').evaluate((form) =>
    Array.from(form.querySelectorAll(":invalid")).map((field) => ({
      name: (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) ? field.name : "",
      value: (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) ? field.value : "",
      step: field.closest("[data-onboarding-step]")?.getAttribute("data-onboarding-step") || null,
      hidden: Boolean(field.closest("[hidden]")),
    }))
  );
  if (invalidFormFields.length) throw new Error(`Seller application has invalid required fields: ${JSON.stringify(invalidFormFields)}`);
  // Capture the exact stage at which private evidence submission stalls in isolated CI.
  const evidenceNetworkEvents = [];
  sellerPage.on("request", (request) => {
    if (request.url().includes("/storage/v1/object/") || request.url().includes("/api/identity/applications")) {
      evidenceNetworkEvents.push(`request ${request.method()} ${new URL(request.url()).pathname}`);
    }
  });
  sellerPage.on("requestfinished", (request) => {
    if (request.url().includes("/storage/v1/object/") || request.url().includes("/api/identity/applications")) {
      evidenceNetworkEvents.push(`finished ${request.method()} ${new URL(request.url()).pathname}`);
    }
  });
  sellerPage.on("requestfailed", (request) => {
    if (request.url().includes("/storage/v1/object/") || request.url().includes("/api/identity/applications")) {
      evidenceNetworkEvents.push(`failed ${request.method()} ${new URL(request.url()).pathname}: ${request.failure()?.errorText || "unknown"}`);
    }
  });
  const plantSubmitResponsePromise = sellerPage.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/identity/applications" && response.request().method() === "POST",
    { timeout: 120000 },
  );
  await sellerPage.getByRole("button", { name: "আবেদন জমা দিন" }).click();
  let plantSubmitResponse;
  try {
    plantSubmitResponse = await plantSubmitResponsePromise;
  } catch (cause) {
    const visibleMessage = await sellerPage.locator('[role="status"]').allInnerTexts().catch(() => []);
    await sellerPage.screenshot({ path: "test-results/plant-market-seller-review/plant-market-submit-timeout.png", fullPage: true });
    throw new Error(`Seller submission timed out. Network: ${JSON.stringify(evidenceNetworkEvents)}. Status: ${JSON.stringify(visibleMessage)}. Page: ${(await sellerPage.locator("main").innerText()).slice(-1800)}. Cause: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
  const plantSubmitBody = await plantSubmitResponse.json().catch(() => null);
  if (!plantSubmitResponse.ok()) {
    throw new Error(`Plant Market application API returned ${plantSubmitResponse.status()}: ${JSON.stringify(plantSubmitBody)}`);
  }
  try {
    await sellerPage.getByText("আপনার আবেদন জমা হয়েছে।", { exact: false }).waitFor({ timeout: 20000 });
  } catch {
    await sellerPage.screenshot({ path: "test-results/plant-market-seller-review/plant-market-submit-message.png", fullPage: true });
    throw new Error(`Application API succeeded but confirmation was not shown. Page text: ${(await sellerPage.locator("main").innerText()).slice(-3000)}`);
  }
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

  // Admin requests a correction; the applicant edits and resubmits the same application.
  await page.goto(`${baseUrl}/admin/plant-market-applications?status=pending`, { waitUntil: "domcontentloaded" });
  const applicantCard = page.locator("article").filter({ hasText: submittedRows[0].id });
  await applicantCard.getByRole("textbox", { name: "Review note" }).fill("Please clarify the source declaration for this application.");
  page.once("dialog", (dialog) => dialog.accept());
  await applicantCard.getByRole("button", { name: "Request correction" }).click();
  await applicantCard.waitFor({ state: "detached", timeout: 15000 });
  await sellerPage.reload({ waitUntil: "domcontentloaded" });
  await sellerPage.getByText("Admin note: Please clarify the source declaration for this application.", { exact: true }).waitFor({ timeout: 15000 });
  await sellerPage.getByRole("button", { name: "সংশোধন করে আবার জমা দিন" }).click();
  // startCorrection restores the application into the four-step form via React state.
  // Wait for that asynchronous hydration before advancing, otherwise the browser
  // can click through empty required fields and remain on step one.
  await sellerPage.locator('form[novalidate]').waitFor({ state: "visible", timeout: 15000 });
  assert.equal(
    await sellerPage.locator('form[novalidate]').getAttribute("data-correction-application"),
    submittedRows[0].id,
    "Correction mode must retain the original application ID throughout resubmission",
  );
  try {
    await sellerPage.waitForFunction(() => {
      const form = document.querySelector('form[novalidate]');
      const name = form?.querySelector('input[name="contactName"]');
      const phone = form?.querySelector('input[name="contactPhone"]');
      const source = form?.querySelector('textarea[name="sourceDeclaration"]');
      return Boolean(name?.value && phone?.value && source?.value);
    }, { timeout: 15000 });
  } catch (cause) {
    await sellerPage.screenshot({ path: "test-results/plant-market-seller-review/correction-hydration-failure.png", fullPage: true });
    const formState = await sellerPage.locator('form[novalidate]').evaluate((form) => ({
      text: form.innerText.slice(0, 1600),
      fields: Array.from(form.querySelectorAll('input[name="contactName"],input[name="contactPhone"],textarea[name="sourceDeclaration"]')).map((field) => ({ name: field.name, value: field.value })),
    })).catch(() => null);
    throw new Error(`Correction form did not hydrate: ${JSON.stringify(formState)}. Page: ${(await sellerPage.locator("main").innerText()).slice(-2500)}. Cause: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.locator('textarea[name="sourceDeclaration"]').fill("সংশোধিত তথ্য: নিজস্বভাবে উৎপাদিত ফলের চারা ও কলম বিক্রি করি এবং প্রতিটি চারার উৎসের রেকর্ড সংরক্ষণ করি।");
  const correctionSubmitButton = sellerPage.getByRole("button", { name: "সংশোধিত আবেদন জমা দিন" });
  const correctionSubmitDebug = await correctionSubmitButton.evaluate((button) => ({
    text: button.innerText,
    disabled: button.disabled,
    visible: Boolean(button.getClientRects().length),
    step: button.closest("form")?.querySelector("[data-onboarding-step]:not([hidden])")?.getAttribute("data-onboarding-step") || null,
  }));
  console.log("correction submit button debug", JSON.stringify(correctionSubmitDebug));
  await sellerPage.screenshot({ path: "test-results/plant-market-seller-review/correction-submit-step.png", fullPage: true });
  assert.match(correctionSubmitDebug.text, /সংশোধিত আবেদন জমা দিন/, "Correction form must show the resubmission action");
  await correctionSubmitButton.click();
  await sellerPage.getByText("সংশোধিত আবেদন আবার জমা হয়েছে", { exact: false }).waitFor({ timeout: 20000 });
  const correctedRows = await serviceRead(`/rest/v1/module_access_applications?id=eq.${submittedRows[0].id}&select=id,status,applicant_data`);
  assert.equal(correctedRows[0].status, "pending", "Correction resubmission must return the same application to pending");
  assert.match(correctedRows[0].applicant_data.source_declaration, /সংশোধিত তথ্য/);
  const correctionEvents = await serviceRead(`/rest/v1/module_access_application_events?application_id=eq.${submittedRows[0].id}&select=event_type,note`);
  assert.ok(correctionEvents.some((event) => event.event_type === "correction_requested"));
  assert.ok(correctionEvents.some((event) => event.event_type === "resubmitted"));
  results.push({ test: "Admin correction request and applicant resubmission preserve the same application and lifecycle history", status: "passed" });

  // The same authenticated account may apply independently to Marketplace.
  await sellerPage.locator('select[name="module"]').selectOption("marketplace");
  await sellerPage.locator('select[name="sellerCategory"]').selectOption("retailer");
  await sellerPage.locator('select[name="sellerLevel"]').selectOption("basic");
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.locator('input[name="contactName"]').fill("Synthetic Authenticated Seller");
  await sellerPage.locator('input[name="contactPhone"]').fill(verifiedAuthPhone);
  await sellerPage.locator('select[name="district"]').selectOption({ label: "দিনাজপুর (Dinajpur)" });
  await sellerPage.locator('select[name="upazila"] option[value="দিনাজপুর সদর"]').waitFor({ state: "attached", timeout: 10000 });
  await sellerPage.locator('select[name="upazila"]').selectOption({ value: "দিনাজপুর সদর" });
  await sellerPage.locator('textarea[name="fullAddress"]').fill("দিনাজপুর সদর, দিনাজপুর — Marketplace authenticated UI submission test");
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
  await sellerPage.locator('input[name="organizationName"]').fill("Synthetic AGRIVA Retail Shop");
  // Basic Seller may leave trade licence and business registration documents blank.
  await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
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
  async function submitAdditionalModule(module) {
    const moduleSelect = sellerPage.locator('select[name="module"]');
    await moduleSelect.selectOption(module);
    // The native select value changes before React commits the controlled state.
    // Wait for the actual module-specific DOM, not the select's already-mutated value.
    const stepThreeField = module === "sell_harvest" ? 'input[name="farmingTypes"][value="rice"]'
      : module === "transport" ? 'select[name="vehicleType"]'
      : module === "farm_management" ? 'input[name="farmName"]'
      : 'input[name="employerName"]';
    await sellerPage.locator(stepThreeField).waitFor({ state: "attached", timeout: 10000 });
    await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
    await sellerPage.locator('[data-onboarding-step="2"]:visible').waitFor({ state: "visible", timeout: 10000 });
    await sellerPage.locator('input[name="contactName"]').fill("Synthetic Authenticated Seller");
    await sellerPage.locator('input[name="contactPhone"]').fill(verifiedAuthPhone);
    await sellerPage.locator('select[name="district"]').selectOption({ label: "দিনাজপুর (Dinajpur)" });
    await sellerPage.locator('select[name="upazila"] option[value="দিনাজপুর সদর"]').waitFor({ state: "attached", timeout: 10000 });
    await sellerPage.locator('select[name="upazila"]').selectOption({ value: "দিনাজপুর সদর" });
    await sellerPage.locator('textarea[name="fullAddress"]').fill(`দিনাজপুর সদর, দিনাজপুর — ${module} mobile verification test`);
    await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
    await sellerPage.locator('[data-onboarding-step="3"]:visible').waitFor({ state: "visible", timeout: 10000 });
    await sellerPage.locator(stepThreeField).waitFor({ state: "visible", timeout: 10000 });
    if (module === "sell_harvest") {
      await sellerPage.locator('input[name="farmingTypes"][value="rice"]').check();
      await sellerPage.locator('textarea[name="farmDescription"]').fill("আমরা নিজস্ব জমিতে মৌসুমি ধান উৎপাদন করি এবং ফসলের পরিমাণ ও সংগ্রহের তথ্য সংরক্ষণ করি।");
    } else if (module === "transport") {
      await sellerPage.locator('select[name="vehicleType"]').selectOption("truck");
      await sellerPage.locator('input[name="capacityKg"]').fill("5000");
      await sellerPage.locator('input[name="vehicleRegistration"]').fill("DINA-TRUCK-1234");
      await sellerPage.locator('textarea[name="serviceArea"]').fill("দিনাজপুর সদর, বিরল ও পার্শ্ববর্তী উপজেলায় কৃষিপণ্য পরিবহন সেবা দিই।");
    } else if (module === "farm_management") {
      await sellerPage.locator('input[name="farmName"]').fill("Synthetic Farm Management Unit");
      await sellerPage.locator('input[name="farmSize"]').fill("২ একর");
      await sellerPage.locator('textarea[name="farmDescription"]').fill("এই খামারে ফসল উৎপাদন, শ্রমিক ব্যবস্থাপনা ও মৌসুমি কৃষি কার্যক্রম পরিচালনা করা হয়।");
    } else {
      await sellerPage.locator('input[name="employerName"]').fill("Synthetic AGRIVA Employer Ltd");
      await sellerPage.locator('input[name="employerAddress"]').fill("দিনাজপুর সদর, দিনাজপুর");
      await sellerPage.locator('input[name="hiringTypes"][value="full_time"]').check();
      await sellerPage.locator('textarea[name="employerDescription"]').fill("আমাদের কৃষি প্রতিষ্ঠানে মৌসুমি ও পূর্ণকালীন কর্মী নিয়োগের প্রয়োজন রয়েছে।");
    }
    await sellerPage.getByRole("button", { name: "পরবর্তী ধাপ" }).click();
    await sellerPage.locator('section[data-onboarding-step="4"]:visible').waitFor({ state: "visible", timeout: 10000 });
    await sellerPage.locator('textarea[name="sourceDeclaration"]').fill("নিজস্ব উৎপাদন ও স্থানীয় কৃষি কার্যক্রমের সত্য তথ্য ও উৎস সংরক্ষণ করি।");
    const camera = sellerPage.locator('section[data-onboarding-step="4"]:visible input[type="file"][capture="environment"]');
    await camera.nth(0).setInputFiles({ name: `${module}-nid-front.jpg`, mimeType: "image/jpeg", buffer: Buffer.from([0xff,0xd8,0xff,0xd9]) });
    await camera.nth(1).setInputFiles({ name: `${module}-nid-back.jpg`, mimeType: "image/jpeg", buffer: Buffer.from([0xff,0xd8,0xff,0xd9]) });
    await sellerPage.locator('div[data-onboarding-step="4"]:visible input[name="policyAccepted"]').check();
    const submitResponsePromise = sellerPage.waitForResponse((response) =>
      new URL(response.url()).pathname === "/api/identity/applications" &&
      response.request().method() === "POST", { timeout: 20000 });
    await sellerPage.getByRole("button", { name: "আবেদন জমা দিন" }).click();
    let submitResponse;
    try {
      submitResponse = await submitResponsePromise;
    } catch (cause) {
      const pageText = (await sellerPage.locator("main").innerText()).slice(-2500);
      await sellerPage.screenshot({ path: `test-results/plant-market-seller-review/${module}-submit-failure.png`, fullPage: true });
      throw new Error(`${module} did not call the application API. Page state: ${pageText}. Cause: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
    const responseBody = await submitResponse.json().catch(() => null);
    assert.ok(submitResponse.ok(), `${module} application API failed: ${submitResponse.status()} ${JSON.stringify(responseBody)}`);
    // The API response is the submission acknowledgement. The success notice is
    // transient UI state and can be replaced by the refreshed application list;
    // assert the persisted application below instead of waiting on that notice.
    const rows = await serviceRead(`/rest/v1/module_access_applications?user_id=eq.${sellerUserId}&module=eq.${module}&select=id,user_id,module,status,applicant_type,applicant_data`);
    assert.equal(rows.length, 1, `${module} must create one application`);
    assert.equal(rows[0].status, "pending");
    results.push({ test: `authenticated mobile seller flow submits ${module} through the shared four-step application`, status: "passed" });
  }

  await submitAdditionalModule("sell_harvest");
  await submitAdditionalModule("transport");
  await submitAdditionalModule("farm_management");
  await submitAdditionalModule("employer");
  const laterEvidenceInput = sellerPage.locator('[data-application-module="employer"] input[type="file"][multiple][accept="image/*,.pdf"]');
  await laterEvidenceInput.setInputFiles({
    name: "additional-employer-proof.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\\nSynthetic additional evidence\\n%%EOF\\n"),
  });
  await sellerPage.getByText("1টি নতুন নথি আবেদনে যুক্ত হয়েছে", { exact: false }).waitFor({ timeout: 20000 });
  const employerRowsAfterEvidence = await serviceRead(`/rest/v1/module_access_applications?user_id=eq.${sellerUserId}&module=eq.employer&select=id,applicant_data`);
  assert.equal(employerRowsAfterEvidence[0].applicant_data.evidence_paths.length, 3, "additional evidence must be appended to the existing application");
  const evidenceEvents = await serviceRead(`/rest/v1/module_access_application_events?application_id=eq.${employerRowsAfterEvidence[0].id}&event_type=eq.documents_added&select=id`);
  assert.equal(evidenceEvents.length, 1, "additional evidence must create an applicant-visible status event");
  results.push({ test: "applicant can attach additional private evidence after submitting the application", status: "passed" });
  await sellerContext.close();

  assert.deepEqual(pageErrors, [], `Uncaught browser runtime errors: ${pageErrors.join("; ")}`);
  results.push({ test: "no uncaught browser runtime errors", status: "passed" });
  console.log(JSON.stringify({ status: "passed", results }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ status: "failed", results, draftApiResponses, applicationApiResponses, error: error?.stack ?? String(error) }, null, 2));
  throw error;
} finally {
  await browser.close();
}
