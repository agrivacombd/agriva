const EVENT_ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;
const GRAPH_VERSION_PATTERN = /^v\d+\.\d+$/;

export function buildMetaCapiEvent(input, env = process.env) {
  if (!input || input.marketingConsent !== true) return null;
  if (input.eventName !== "Lead" && input.eventName !== "Purchase") return null;
  if (typeof input.eventId !== "string" || !EVENT_ID_PATTERN.test(input.eventId)) return null;
  if (input.eventTime !== undefined && (!Number.isSafeInteger(input.eventTime) || input.eventTime <= 0)) return null;
  if (input.value !== undefined && (!Number.isFinite(input.value) || input.value < 0)) return null;
  if (input.numItems !== undefined && (!Number.isSafeInteger(input.numItems) || input.numItems <= 0)) return null;
  if (input.currency !== undefined && input.currency !== "BDT") return null;
  if (input.contentIds !== undefined && (!Array.isArray(input.contentIds) || input.contentIds.length > 100 ||
      input.contentIds.some((id) => typeof id !== "string" || id.length === 0 || id.length >= 128))) return null;

  const configuredSourceUrl = env.META_CAPI_EVENT_SOURCE_URL?.trim();
  // Preview deployments must never silently label staging events as production traffic.
  if (env.VERCEL_ENV === "preview" && !configuredSourceUrl) return null;
  const sourceUrl = configuredSourceUrl || "https://agriva.com.bd/";
  let eventSourceUrl;
  try {
    const parsed = new URL(sourceUrl);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    const hostname = parsed.hostname.toLowerCase();
    if (env.VERCEL_ENV === "preview" && (hostname === "agriva.com.bd" || hostname.endsWith(".agriva.com.bd"))) return null;
    eventSourceUrl = parsed.toString();
  } catch {
    return null;
  }

  const customData = {};
  if (input.value !== undefined) customData.value = input.value;
  if (input.currency) customData.currency = input.currency;
  if (input.contentIds?.length) {
    customData.content_type = "product";
    customData.content_ids = input.contentIds;
  }
  if (input.numItems !== undefined) customData.num_items = input.numItems;

  return {
    event_name: input.eventName,
    event_time: input.eventTime ?? Math.floor(Date.now() / 1000),
    event_id: input.eventId,
    action_source: "website",
    event_source_url: eventSourceUrl,
    ...(Object.keys(customData).length ? { custom_data: customData } : {}),
  };
}

export async function postMetaCapiEvent(input, env = process.env, fetchImpl = fetch) {
  if (!input?.marketingConsent) return { ok: false, reason: "consent_required" };
  const event = buildMetaCapiEvent(input, env);
  if (!event) return { ok: false, reason: "invalid_event" };

  if (env.META_CAPI_ENABLED !== "true") return { ok: false, reason: "not_configured" };
  const pixelId = env.META_PIXEL_ID?.trim() || env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  const accessToken = env.META_CONVERSIONS_API_ACCESS_TOKEN?.trim();
  const graphVersion = env.META_GRAPH_API_VERSION?.trim();
  if (!pixelId || !/^\d{10,25}$/.test(pixelId) || !accessToken ||
      !graphVersion || !GRAPH_VERSION_PATTERN.test(graphVersion)) {
    return { ok: false, reason: "not_configured" };
  }

  const body = new URLSearchParams({
    access_token: accessToken,
    data: JSON.stringify([event]),
  });
  const testEventCode = env.META_CAPI_TEST_EVENT_CODE?.trim();
  if (testEventCode) body.set("test_event_code", testEventCode);

  const endpoint = `https://graph.facebook.com/${graphVersion}/${pixelId}/events`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) {
        const result = await response.json().catch(() => null);
        const received = Number(result?.events_received);
        return Number.isSafeInteger(received) && received >= 0
          ? { ok: true, eventsReceived: received }
          : { ok: false, reason: "request_failed" };
      }
      if (response.status < 500 || attempt === 1) return { ok: false, reason: "request_failed" };
    } catch {
      if (attempt === 1) return { ok: false, reason: "request_failed" };
    }
  }
  return { ok: false, reason: "request_failed" };
}
