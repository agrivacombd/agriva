import type { MetaCapiEventInput } from "./meta-capi";

export type MetaCapiEventPayload = {
  event_name: "Lead" | "Purchase";
  event_time: number;
  event_id: string;
  action_source: "website";
  event_source_url: string;
  custom_data?: {
    value?: number;
    currency?: "BDT";
    content_type?: "product";
    content_ids?: string[];
    num_items?: number;
  };
};

export function buildMetaCapiEvent(
  input: MetaCapiEventInput,
  env?: Record<string, string | undefined>,
): MetaCapiEventPayload | null;
export function postMetaCapiEvent(
  input: MetaCapiEventInput,
  env?: Record<string, string | undefined>,
  fetchImpl?: typeof fetch,
): Promise<
  | { ok: true; eventsReceived: number }
  | { ok: false; reason: "consent_required" | "not_configured" | "invalid_event" | "request_failed" }
>;
