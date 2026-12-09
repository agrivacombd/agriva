import "server-only";

export type MetaCapiEventName = "Lead" | "Purchase";

export type MetaCapiEventInput = {
  eventName: MetaCapiEventName;
  eventId: string;
  marketingConsent: boolean;
  eventTime?: number;
  value?: number;
  currency?: "BDT";
  contentIds?: string[];
  numItems?: number;
};

type MetaCapiResult =
  | { ok: true; eventsReceived: number }
  | { ok: false; reason: "consent_required" | "not_configured" | "invalid_event" | "request_failed" };

const EVENT_ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;
const GRAPH_VERSION_PATTERN = /^v\d+\.\d+$/;

function buildEvent(input: MetaCapiEventInput) {
  if (!input.marketingConsent) return null;
  if (!EVENT_ID_PATTERN.test(input.eventId)) return null;
  if (input.eventTime !== undefined && (!Number.isSafeInteger(input.eventTime) || input.eventTime <= 0)) return null;
  if (input.value !== undefined && (!Number.isFinite(input.value) || input.value < 0)) return null;
  if (input.numItems !== undefined && (!Number.isSafeInteger(input.numItems) || input.numItems <= 0)) return null;
  if (input.currency !== undefined && input.currency !== "BDT") return null;
  if (input.contentIds && (!Array.isArray(input.contentIds) || input.contentIds.length > 100 ||
      input.contentIds.some((id) => typeof id !== "string" || id.length === 0 || id.length >= 128))) return null;

  const customData: Record<string, unknown> = {};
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
    event_source_url: "https://agriva.com.bd/",
    ...(Object.keys(customData).length ? { custom_data: customData } : {}),
  };
}

/**
 * Server-only Meta CAPI transport. Caller must establish marketing consent and
 * use a durable, stable event ID. No customer PII is accepted or transmitted.
 *
 * The same event_name + event_id pair must be used by the browser Pixel copy.
 */
export async function sendMetaCapiEvent(input: MetaCapiEventInput): Promise<MetaCapiResult> {
  if (!input.marketingConsent) return { ok: false, reason: "consent_required" };
  const event = buildEvent(input);
  if (!event) return { ok: false, reason: "invalid_event" };

  if (process.env.META_CAPI_ENABLED !== "true") return { ok: false, reason: "not_configured" };
  const pixelId = process.env.META_PIXEL_ID?.trim() || process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  const accessToken = process.env.META_CONVERSIONS_API_ACCESS_TOKEN?.trim();
  const graphVersion = process.env.META_GRAPH_API_VERSION?.trim();
  if (!pixelId || !/^\d{10,25}$/.test(pixelId) || !accessToken ||
      !graphVersion || !GRAPH_VERSION_PATTERN.test(graphVersion)) {
    return { ok: false, reason: "not_configured" };
  }

  const body = new URLSearchParams({
    access_token: accessToken,
    data: JSON.stringify([event]),
  });
  const testEventCode = process.env.META_CAPI_TEST_EVENT_CODE?.trim();
  if (testEventCode) body.set("test_event_code", testEventCode);

  const endpoint = `https://graph.facebook.com/${graphVersion}/${pixelId}/events`;
  // Retry once with the exact same event ID. Meta can deduplicate an ambiguous
  // first attempt if it reached Meta but the response was lost.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) {
        const result = await response.json().catch(() => null) as { events_received?: unknown } | null;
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
