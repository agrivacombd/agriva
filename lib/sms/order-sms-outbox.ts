import { createClient } from "@supabase/supabase-js";
import { getVerifiedAuthPhone } from "@/lib/auth/verified-phone";
import { DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE, sendOrderConfirmationSms, sendSellerOrderSms } from "@/lib/sms/order-confirmation";

type SmsModule = "marketplace" | "plant_market";
type SmsEventType = "buyer_confirmation" | "seller_notification";
type QueueEvent = {
  event_key: string;
  event_type: SmsEventType;
  module: SmsModule;
  recipient_user_id: string;
  order_ids: string[];
  display_order_id: string;
  total_amount: number;
  product_summary: string | null;
};

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function validIds(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)))].slice(0, 100);
}

async function persistEvents(events: QueueEvent[]) {
  if (!events.length) return;
  const supabase = serviceClient();
  if (!supabase) {
    console.error("[sms-outbox] Service role is not configured; queue insert skipped");
    return;
  }
  const { error } = await supabase.from("order_sms_outbox").upsert(events, {
    onConflict: "event_key",
    ignoreDuplicates: true,
  });
  if (error) console.error("[sms-outbox] Queue insert failed", { code: error.code ?? "unknown" });
}

export async function enqueueMarketplaceOrderNotifications(input: {
  buyerId: string;
  orderIds: unknown;
  checkoutId?: string | null;
  total: number;
}) {
  const ids = validIds(input.orderIds);
  if (!ids.length || !Number.isFinite(input.total) || input.total < 0) return;
  const supabase = serviceClient();
  if (!supabase) return;
  const { data: orders, error } = await supabase.from("marketplace_orders")
    .select("id,farmer_id,product_id,quantity,total_amount")
    .in("id", ids);
  if (error || !orders?.length) {
    console.error("[sms-outbox] Marketplace order lookup failed", { code: error?.code ?? "missing_orders" });
    return;
  }

  const events: QueueEvent[] = [];
  const buyerDisplayId = input.checkoutId || ids[0];
  if (process.env.ONE9_ORDER_CONFIRMATION_SMS_ENABLED === "true") {
    events.push({
      event_key: "buyer:marketplace:" + buyerDisplayId,
      event_type: "buyer_confirmation",
      module: "marketplace",
      recipient_user_id: input.buyerId,
      order_ids: ids,
      display_order_id: buyerDisplayId,
      total_amount: input.total,
      product_summary: null,
    });
  }

  if (process.env.ONE9_SELLER_ORDER_NOTIFICATION_SMS_ENABLED === "true") {
    const productIds = [...new Set(orders.map((order) => order.product_id))];
    const { data: products } = await supabase.from("products").select("id,name").in("id", productIds);
    const names = new Map<string, string>((products ?? []).map((product) => [product.id, product.name] as [string, string]));
    const groups = new Map<string, { ids: string[]; total: number; lines: string[] }>();
    for (const order of orders) {
      if (!order.farmer_id) continue;
      const group = groups.get(order.farmer_id) ?? { ids: [], total: 0, lines: [] };
      group.ids.push(order.id);
      group.total += Number(order.total_amount || 0);
      group.lines.push(`${names.get(order.product_id) || "পণ্য"} × ${order.quantity}`);
      groups.set(order.farmer_id, group);
    }
    for (const [sellerId, group] of groups) {
      const firstOrderId = group.ids[0];
      const keySuffix = input.checkoutId || firstOrderId;
      events.push({
        event_key: "seller:marketplace:" + keySuffix + ":" + sellerId,
        event_type: "seller_notification",
        module: "marketplace",
        recipient_user_id: sellerId,
        order_ids: group.ids,
        display_order_id: firstOrderId,
        total_amount: group.total,
        product_summary: group.lines.join(", ").slice(0, 55),
      });
    }
  }
  await persistEvents(events);
}

export async function enqueuePlantMarketOrderNotifications(input: {
  buyerId: string;
  orderIds: unknown;
  checkoutId: string;
  total: number;
}) {
  const ids = validIds(input.orderIds);
  if (!ids.length || !Number.isFinite(input.total) || input.total < 0) return;
  const supabase = serviceClient();
  if (!supabase) return;
  const { data: orders, error } = await supabase.from("plant_market_orders")
    .select("id,seller_id,total_amount")
    .in("id", ids);
  if (error || !orders?.length) {
    console.error("[sms-outbox] Plant Market order lookup failed", { code: error?.code ?? "missing_orders" });
    return;
  }

  const events: QueueEvent[] = [];
  if (process.env.ONE9_ORDER_CONFIRMATION_SMS_ENABLED === "true") {
    events.push({
      event_key: "buyer:plant_market:" + input.checkoutId,
      event_type: "buyer_confirmation",
      module: "plant_market",
      recipient_user_id: input.buyerId,
      order_ids: ids,
      display_order_id: input.checkoutId,
      total_amount: input.total,
      product_summary: null,
    });
  }

  if (process.env.ONE9_SELLER_ORDER_NOTIFICATION_SMS_ENABLED === "true") {
    const groups = new Map<string, { ids: string[]; total: number; lines: string[] }>();
    for (const order of orders) {
      if (!order.seller_id) continue;
      const group = groups.get(order.seller_id) ?? { ids: [], total: 0, lines: [] };
      group.ids.push(order.id);
      group.total += Number(order.total_amount || 0);
      groups.set(order.seller_id, group);
    }
    for (const [sellerId, group] of groups) {
      const { data: items } = await supabase.from("plant_market_order_items")
        .select("product_name,quantity").in("order_id", group.ids);
      for (const item of items ?? []) group.lines.push(`${item.product_name} × ${item.quantity}`);
      events.push({
        event_key: "seller:plant_market:" + input.checkoutId + ":" + sellerId,
        event_type: "seller_notification",
        module: "plant_market",
        recipient_user_id: sellerId,
        order_ids: group.ids,
        display_order_id: group.ids[0],
        total_amount: group.total,
        product_summary: (group.lines.join(", ") || "Plant Market order").slice(0, 55),
      });
    }
  }
  await persistEvents(events);
}

export async function processOrderSmsOutboxBatch(limit = 2) {
  const supabase = serviceClient();
  if (!supabase) return { claimed: 0, sent: 0, retried: 0, dead: 0, error: "service_role_unavailable" };
  const { data: events, error } = await supabase.rpc("claim_order_sms_outbox", { p_limit: Math.min(Math.max(limit, 1), 2) });
  if (error) {
    console.error("[sms-outbox] Claim failed", { code: error.code ?? "unknown" });
    return { claimed: 0, sent: 0, retried: 0, dead: 0, error: "claim_failed" };
  }

  const { data: settings } = await supabase.rpc("get_public_site_settings");
  const template = String((settings ?? []).find((setting: { key: string; value: string }) =>
    setting.key === "order_confirmation_sms_template")?.value ?? DEFAULT_ORDER_CONFIRMATION_SMS_TEMPLATE);

  const results = await Promise.all((events ?? []).map(async (event: {
    id: string;
    recipient_user_id: string;
    event_type: SmsEventType;
    display_order_id: string;
    total_amount: number | string;
    product_summary: string | null;
    attempts: number;
  }) => {
    let accepted = false;
    let failure = "provider_not_accepted";
    try {
      const { data, error: authError } = await supabase.auth.admin.getUserById(event.recipient_user_id);
      if (authError || !data.user) failure = "recipient_auth_lookup_failed";
      else {
        const phone = getVerifiedAuthPhone(data.user);
        if (!phone) failure = "recipient_phone_not_verified";
        else if (event.event_type === "buyer_confirmation") {
          accepted = await sendOrderConfirmationSms(phone, event.display_order_id, Number(event.total_amount), template);
        } else {
          accepted = await sendSellerOrderSms(phone, event.display_order_id, Number(event.total_amount), String(event.product_summary || "New order"));
        }
      }
    } catch {
      failure = "dispatch_exception";
    }

    const attempts = Number(event.attempts || 1);
    const isDead = !accepted && attempts >= 8;
    const delayMinutes = Math.min(2 ** Math.min(attempts, 10), 360);
    const update = accepted
      ? { status: "sent", sent_at: new Date().toISOString(), locked_until: null, last_error: null, updated_at: new Date().toISOString() }
      : {
          status: isDead ? "dead" : "pending",
          available_at: new Date(Date.now() + delayMinutes * 60_000).toISOString(),
          locked_until: null,
          last_error: failure,
          updated_at: new Date().toISOString(),
        };
    const { error: updateError } = await supabase.from("order_sms_outbox")
      .update(update).eq("id", event.id).eq("status", "processing");
    if (updateError) {
      console.error("[sms-outbox] Event state update failed", { code: updateError.code ?? "unknown" });
      return "update_failed" as const;
    }
    if (accepted) return "sent" as const;
    if (isDead) return "dead" as const;
    return "retried" as const;
  }));

  return {
    claimed: (events ?? []).length,
    sent: results.filter((result) => result === "sent").length,
    retried: results.filter((result) => result === "retried").length,
    dead: results.filter((result) => result === "dead").length,
  };
}
