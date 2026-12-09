import "server-only";

import { postMetaCapiEvent } from "@/lib/meta-capi-core.mjs";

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

/**
 * Server-only Meta CAPI transport. Caller must establish marketing consent and
 * use a durable, stable event ID. No customer PII is accepted or transmitted.
 * The pure transport core is separately unit-tested with a mocked fetch.
 */
export async function sendMetaCapiEvent(input: MetaCapiEventInput): Promise<MetaCapiResult> {
  return postMetaCapiEvent(input);
}
