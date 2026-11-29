import { createClient } from "@supabase/supabase-js";
import { sendSellerOrderSms } from "@/lib/sms/order-confirmation";
import { getVerifiedAuthPhone } from "@/lib/auth/verified-phone";

type MarketplaceOrder = {
  id: string;
  farmer_id: string;
  product_id: string;
  quantity: number;
  total_amount: number | string;
};

function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function getVerifiedSellerPhone(supabase: NonNullable<ReturnType<typeof createServiceClient>>, sellerId: string): Promise<string | null> {\n  const { data, error } = await supabase.auth.admin.getUserById(sellerId);\n  if (error || !data.user) {\n    console.error("[sms] Verified seller phone lookup failed", { code: error?.code ?? "missing_user" });\n    return null;\n  }\n  return getVerifiedAuthPhone(data.user);\n}\n\nexport async function notifyMarketplaceSeller(orderId: string) {
  const supabase = createServiceClient();
  if (!supabase) return;
  const { data: order, error } = await supabase
    .from("marketplace_orders")
    .select("id,farmer_id,product_id,quantity,total_amount")
    .eq("id", orderId)
    .maybeSingle();
  const marketplaceOrder = order as MarketplaceOrder | null;
  if (error || !marketplaceOrder?.farmer_id) {
    console.error("[sms] Marketplace seller notification lookup failed", { code: error?.code ?? "missing_order" });
    return;
  }
  const [{ data: profile }, { data: product }] = await Promise.all([
    supabase.from("profiles").select("phone").eq("id", marketplaceOrder.farmer_id).maybeSingle(),
    supabase.from("products").select("name").eq("id", marketplaceOrder.product_id).maybeSingle(),
  ]);
  if (!profile?.phone) return;
  await sendSellerOrderSms(
    profile.phone,
    marketplaceOrder.id,
    Number(marketplaceOrder.total_amount),
    `${product?.name || "আপনার পণ্য"} × ${marketplaceOrder.quantity}`,
  );
}

export async function notifyMarketplaceCartSellers(orderIds: unknown) {
  if (!Array.isArray(orderIds) || orderIds.length === 0 || orderIds.length > 100) return;
  const supabase = createServiceClient();
  if (!supabase) return;
  const ids = orderIds.filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id));
  if (!ids.length) return;
  const { data: orders, error } = await supabase
    .from("marketplace_orders")
    .select("id,farmer_id,product_id,quantity,total_amount")
    .in("id", ids);
  if (error || !orders?.length) {
    console.error("[sms] Marketplace cart seller lookup failed", { code: error?.code ?? "missing_orders" });
    return;
  }
  const sellerGroups = new Map<string, { total: number; lines: string[]; orderId: string }>();
  const productIds = [...new Set(orders.map((order) => order.product_id))];
  const { data: products } = await supabase.from("products").select("id,name").in("id", productIds);
  const names = new Map<string, string>((products ?? []).map((product) => [product.id, product.name] as [string, string]));
  for (const order of orders) {
    if (!order.farmer_id) continue;
    const group: { total: number; lines: string[]; orderId: string } = sellerGroups.get(order.farmer_id) ?? { total: 0, lines: [], orderId: order.id };
    group.total += Number(order.total_amount || 0);
    group.lines.push(`${names.get(order.product_id) || "পণ্য"} × ${order.quantity}`);
    sellerGroups.set(order.farmer_id, group);
  }
  for (const [sellerId, group] of sellerGroups) {
    const { data: profile } = await supabase.from("profiles").select("phone").eq("id", sellerId).maybeSingle();
    if (profile?.phone) await sendSellerOrderSms(profile.phone, group.orderId, group.total, group.lines.join(", "));
  }
}

export async function notifyPlantMarketSeller(orderId: string) {
  const supabase = createServiceClient();
  if (!supabase) return;
  const { data: order, error } = await supabase
    .from("plant_market_orders")
    .select("id,seller_id,total_amount")
    .eq("id", orderId)
    .maybeSingle();
  if (error || !order?.seller_id) {
    console.error("[sms] Plant Market seller notification lookup failed", { code: error?.code ?? "missing_order" });
    return;
  }
  const [{ data: profile }, { data: items }] = await Promise.all([
    supabase.from("profiles").select("phone").eq("id", order.seller_id).maybeSingle(),
    supabase.from("plant_market_order_items").select("product_name,quantity").eq("order_id", order.id),
  ]);
  if (!profile?.phone) return;
  const summary = (items ?? []).map((item) => `${item.product_name} × ${item.quantity}`).join(", ");
  await sendSellerOrderSms(profile.phone, order.id, Number(order.total_amount), summary || "Plant Market order");
}
