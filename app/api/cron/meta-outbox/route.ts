import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendMetaCapiEvent } from "@/lib/meta-capi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type OutboxRow = {
  id: string;
  event_name: "Purchase";
  event_id: string;
  event_time: number;
  payload: {
    value?: number;
    currency?: "BDT";
    content_ids?: string[];
    num_items?: number;
  };
};

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(request: NextRequest) {
  const cronSecret = process.env.META_OUTBOX_CRON_SECRET?.trim();
  const authorization = request.headers.get("authorization");
  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (process.env.META_CAPI_ENABLED !== "true") {
    return NextResponse.json({ error: "Meta CAPI delivery is disabled" }, { status: 503 });
  }

  const supabase = getServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Outbox service is not configured" }, { status: 503 });
  }

  const { data, error } = await supabase.rpc("claim_meta_event_outbox", { p_batch_size: 20 });
  if (error) {
    console.error("[meta-outbox] Claim failed", { code: error.code || "unknown" });
    return NextResponse.json({ error: "Could not claim outbox events" }, { status: 503 });
  }

  const rows = (data ?? []) as OutboxRow[];
  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    const result = await sendMetaCapiEvent({
      eventName: row.event_name,
      eventId: row.event_id,
      eventTime: Number(row.event_time),
      marketingConsent: true,
      value: Number(row.payload?.value),
      currency: row.payload?.currency,
      contentIds: row.payload?.content_ids,
      numItems: Number(row.payload?.num_items),
    });

    if (result.ok && result.eventsReceived > 0) {
      const ack = await supabase.rpc("complete_meta_event_outbox", { p_id: row.id });
      if (ack.error || ack.data !== true) {
        // Meta may already have accepted the stable event ID; let the lease expire
        // and retry with the same ID so Meta can deduplicate the delivery.
        failed += 1;
        console.warn("[meta-outbox] Ack failed", { code: ack.error?.code || "unknown" });
      } else {
        sent += 1;
      }
    } else {
      const retry = await supabase.rpc("fail_meta_event_outbox", {
        p_id: row.id,
        p_error_code: result.ok ? "meta_zero_events_received" : result.reason,
      });
      if (retry.error) console.warn("[meta-outbox] Retry scheduling failed", { code: retry.error.code || "unknown" });
      failed += 1;
    }
  }

  return NextResponse.json({ claimed: rows.length, sent, failed });
}
