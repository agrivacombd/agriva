import test from "node:test";
import assert from "node:assert/strict";
import { buildMetaCapiEvent, postMetaCapiEvent } from "../lib/meta-capi-core.mjs";

const validInput = {
  eventName: "Purchase",
  eventId: "purchase:order-123",
  marketingConsent: true,
  eventTime: 1_800_000_000,
  value: 1250,
  currency: "BDT",
  contentIds: ["seed-1"],
  numItems: 2,
};
const validEnv = {
  META_CAPI_ENABLED: "true",
  META_PIXEL_ID: "123456789012345",
  META_CONVERSIONS_API_ACCESS_TOKEN: "server-secret",
  META_GRAPH_API_VERSION: "v24.0",
};

test("builds a minimal event with a stable event ID and no customer PII", () => {
  const event = buildMetaCapiEvent(validInput, validEnv);
  assert.equal(event.event_name, "Purchase");
  assert.equal(event.event_id, validInput.eventId);
  assert.equal(event.action_source, "website");
  assert.equal(event.event_source_url, "https://agriva.com.bd/");
  assert.deepEqual(event.custom_data, {
    value: 1250, currency: "BDT", content_type: "product", content_ids: ["seed-1"], num_items: 2,
  });
  assert.equal(JSON.stringify(event).includes("server-secret"), false);
  assert.equal(JSON.stringify(event).includes("phone"), false);
  assert.equal(JSON.stringify(event).includes("email"), false);
});

test("preview requires an explicit non-production source URL", () => {
  assert.equal(buildMetaCapiEvent(validInput, { ...validEnv, VERCEL_ENV: "preview" }), null);
  assert.equal(buildMetaCapiEvent(validInput, {
    ...validEnv,
    VERCEL_ENV: "preview",
    META_CAPI_EVENT_SOURCE_URL: "https://agriva.com.bd/",
  }), null);
  const staging = buildMetaCapiEvent(validInput, {
    ...validEnv,
    VERCEL_ENV: "preview",
    META_CAPI_EVENT_SOURCE_URL: "https://agriva-preview.vercel.app/",
  });
  assert.equal(staging.event_source_url, "https://agriva-preview.vercel.app/");
  assert.equal(buildMetaCapiEvent(validInput, {
    ...validEnv,
    VERCEL_ENV: "preview",
    META_CAPI_EVENT_SOURCE_URL: "http://agriva-preview.vercel.app/",
  }), null);
  assert.equal(buildMetaCapiEvent(validInput, {
    ...validEnv,
    VERCEL_ENV: "preview",
    META_CAPI_EVENT_SOURCE_URL: "https://agriva.com.bd/?phone=123",
  }), null);
});

test("rejects missing consent and malformed event IDs", () => {
  assert.equal(buildMetaCapiEvent({ ...validInput, marketingConsent: false }, validEnv), null);
  assert.equal(buildMetaCapiEvent({ ...validInput, eventId: "bad id" }, validEnv), null);
  assert.equal(buildMetaCapiEvent({ ...validInput, eventId: "x".repeat(129) }, validEnv), null);
});

test("rejects invalid currency, value, item count and content IDs", () => {
  assert.equal(buildMetaCapiEvent({ ...validInput, currency: "USD" }, validEnv), null);
  assert.equal(buildMetaCapiEvent({ ...validInput, value: -1 }, validEnv), null);
  assert.equal(buildMetaCapiEvent({ ...validInput, numItems: 0 }, validEnv), null);
  assert.equal(buildMetaCapiEvent({ ...validInput, contentIds: [""] }, validEnv), null);
});

test("does not call Meta when feature flag or server credentials are missing", async () => {
  let calls = 0;
  const fetchMock = async () => { calls += 1; throw new Error("must not call"); };
  assert.deepEqual(await postMetaCapiEvent(validInput, { ...validEnv, META_CAPI_ENABLED: "false" }, fetchMock),
    { ok: false, reason: "not_configured" });
  assert.deepEqual(await postMetaCapiEvent(validInput, { ...validEnv, META_CONVERSIONS_API_ACCESS_TOKEN: "" }, fetchMock),
    { ok: false, reason: "not_configured" });
  assert.equal(calls, 0);
});

test("sends a form-encoded Test Event with stable event ID", async () => {
  let captured;
  const fetchMock = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
  };
  const result = await postMetaCapiEvent(validInput,
    { ...validEnv, META_CAPI_TEST_EVENT_CODE: "TEST123" }, fetchMock);
  assert.deepEqual(result, { ok: true, eventsReceived: 1 });
  assert.equal(captured.url, "https://graph.facebook.com/v24.0/123456789012345/events");
  const body = new URLSearchParams(captured.options.body);
  assert.equal(body.get("access_token"), "server-secret");
  assert.equal(body.get("test_event_code"), "TEST123");
  const event = JSON.parse(body.get("data"))[0];
  assert.equal(event.event_id, validInput.eventId);
  assert.equal(event.event_source_url, "https://agriva.com.bd/");
});

test("retries a transient server error once with the same event ID", async () => {
  const bodies = [];
  let calls = 0;
  const fetchMock = async (_url, options) => {
    calls += 1;
    bodies.push(new URLSearchParams(options.body).get("data"));
    return calls === 1
      ? new Response("temporary", { status: 503 })
      : new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
  };
  const result = await postMetaCapiEvent(validInput, validEnv, fetchMock);
  assert.deepEqual(result, { ok: true, eventsReceived: 1 });
  assert.equal(calls, 2);
  assert.equal(bodies[0], bodies[1]);
});

test("does not retry client errors", async () => {
  let calls = 0;
  const result = await postMetaCapiEvent(validInput, validEnv, async () => {
    calls += 1;
    return new Response("bad request", { status: 400 });
  });
  assert.deepEqual(result, { ok: false, reason: "request_failed" });
  assert.equal(calls, 1);
});
