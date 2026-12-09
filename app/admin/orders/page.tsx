import Link from "next/link";
import { AdminPage as AdminPageLayout } from "@/components/admin/ui/AdminPrimitives";
import AdminConfirmSubmitButton from "@/components/admin/AdminConfirmSubmitButton";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminPage, type AdminCapability } from "@/lib/admin/authz";
import { checkAdminPermission } from "@/lib/admin/permission-service";

type OrderStatus = "processing" | "shipped" | "delivered" | "completed" | "cancelled";

async function requireAdmin(capability: AdminCapability = "orders.read") {
  const { supabase } = await requireAdminPage(capability);
  return supabase;
}

async function updateOrderStatus(formData: FormData) {
  "use server";
  const orderId = String(formData.get("orderId") ?? "").trim();
  const status = String(formData.get("status") ?? "") as OrderStatus;
  const allowed: OrderStatus[] = ["processing", "shipped", "delivered", "completed", "cancelled"];
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !allowed.includes(status)) {
    redirect("/admin/orders?notice=invalid");
  }
  const supabase = await requireAdmin("orders.transition");
  const { error } = await supabase.rpc("set_marketplace_order_status", {
    p_order_id: orderId,
    p_status: status,
  });
  revalidatePath("/admin/orders");
  revalidatePath("/orders");
  redirect(error ? "/admin/orders?notice=error" : "/admin/orders?notice=saved");
}


async function recordDirectCodCollection(formData: FormData) {
  "use server";
  const orderId = String(formData.get("orderId") ?? "").trim();
  const amountText = String(formData.get("collectedAmount") ?? "").trim();
  const amount = Number(amountText);
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId) || !amountText || !Number.isFinite(amount) || amount < 0 || amount > 9999999999.99 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001) redirect("/admin/orders?notice=invalid");
  const permission = await checkAdminPermission("payments.reconcile");
  if (!permission.allowed) redirect(`/admin/orders?notice=${permission.reason === "authorization_unavailable" ? "authorization-unavailable" : "collection-forbidden"}`);
  const { error } = await permission.supabase.rpc("record_cod_order_collection", {
    p_order_id: orderId, p_collected_amount: amount, p_note: note || null,
  });
  revalidatePath("/admin/orders");
  revalidatePath("/orders");
  redirect(error ? "/admin/orders?notice=collection-error" : "/admin/orders?notice=collection-saved");
}

async function recordCodCollection(formData: FormData) {
  "use server";
  const checkoutId = String(formData.get("checkoutId") ?? "").trim();
  const amountText = String(formData.get("collectedAmount") ?? "").trim();
  const amount = Number(amountText);
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(checkoutId) || !amountText || !Number.isFinite(amount) || amount < 0 || amount > 9999999999.99 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001) redirect("/admin/orders?notice=invalid");
  const permission = await checkAdminPermission("payments.reconcile");
  if (!permission.allowed) redirect(`/admin/orders?notice=${permission.reason === "authorization_unavailable" ? "authorization-unavailable" : "collection-forbidden"}`);
  const { error } = await permission.supabase.rpc("record_cod_collection", {
    p_checkout_id: checkoutId, p_collected_amount: amount, p_note: note || null,
  });
  revalidatePath("/admin/orders");
  revalidatePath("/orders");
  redirect(error ? "/admin/orders?notice=collection-error" : "/admin/orders?notice=collection-saved");
}

const statusLabel: Record<string, string> = {
  pending: "নতুন / অপেক্ষমাণ",
  processing: "প্রসেসিং",
  shipped: "শিপড",
  delivered: "ডেলিভারি সম্পন্ন",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
  refunded: "রিফান্ড",
};

function addressLine(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

export default async function AdminOrdersPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const notice = typeof params?.notice === "string" ? params.notice : "";
  const selectedStatus = typeof params?.status === "string" ? params.status : "";
  const supabase = await requireAdmin();
  const codPermission = await checkAdminPermission("payments.reconcile");
  const canReconcileCod = codPermission.allowed;
  const { data: orders, error: ordersError } = await supabase
    .from("marketplace_orders")
    .select("id,checkout_id,total_amount,delivery_fee,unit_price,quantity,status,payment_method,payment_status,created_at,paid_at,shipped_at,delivered_at,reseller_id,shipping_address,products(name)")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);

  const checkoutIds = Array.from(new Set((orders ?? []).map((order) => order.checkout_id).filter(Boolean)));
  const directOrderIds = (orders ?? []).filter((order) => !order.checkout_id && order.payment_method === "cod").map((order) => order.id);
  const { data: directCollectionEvents } = directOrderIds.length
    ? await supabase.from("cod_order_collection_events").select("id,order_id,collected_amount,cumulative_collected,discrepancy_amount,collected_by,created_at,note").in("order_id", directOrderIds).order("created_at", { ascending: false })
    : { data: [] };
  const directEventsByOrder = new Map<string, typeof directCollectionEvents>([]);
  for (const event of directCollectionEvents ?? []) {
    const existing = directEventsByOrder.get(event.order_id) ?? [];
    directEventsByOrder.set(event.order_id, [...existing, event]);
  }
  const { data: checkouts } = checkoutIds.length
    ? await supabase.from("marketplace_checkouts").select("id,total_amount,payment_status,collection_status").in("id", checkoutIds)
    : { data: [] };
  const { data: collectionEvents } = checkoutIds.length
    ? await supabase.from("cod_collection_events").select("id,checkout_id,collected_amount,cumulative_collected,discrepancy_amount,collected_by,created_at,note").in("checkout_id", checkoutIds).order("created_at", { ascending: false })
    : { data: [] };
  const checkoutMap = new Map((checkouts ?? []).map((checkout) => [checkout.id, checkout]));
  const collectionEventsByCheckout = new Map<string, typeof collectionEvents>([]);
  for (const event of collectionEvents ?? []) {
    const existing = collectionEventsByCheckout.get(event.checkout_id) ?? [];
    collectionEventsByCheckout.set(event.checkout_id, [...existing, event]);
  }

  const filtered = (orders ?? []).filter((o) => !selectedStatus || selectedStatus === "all" || o.status === selectedStatus);
  const counts = (orders ?? []).reduce<Record<string, number>>((acc, order) => {
    acc[order.status] = (acc[order.status] ?? 0) + 1;
    return acc;
  }, {});

  return <AdminPageLayout className="min-h-[calc(100vh-68px)] w-full max-w-[1600px] px-4 py-5 text-[#17351f] sm:px-6 sm:py-7 xl:px-8">
    <div className="min-w-0">
      <p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#a47b20]">COD order operations · বাংলাদেশ</p>
      <h1 className="mt-2 text-2xl font-black sm:text-3xl">অর্ডার ও ডেলিভারি ম্যানেজমেন্ট</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-[#637266]">অর্ডারের ঠিকানা, COD-তে আদায়যোগ্য টাকা এবং ডেলিভারির অবস্থা এক জায়গা থেকে দেখুন। Delivered মানেই টাকা আদায় হয়েছে—এমন ধরে নেওয়া হয় না।</p>

      {notice && <p role="status" className={`mt-5 rounded-xl border p-3 text-sm font-semibold ${notice === "saved" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
        {notice === "saved" ? "অর্ডারের অবস্থা আপডেট হয়েছে।" : notice === "collection-saved" ? "COD collection audit সংরক্ষিত হয়েছে।" : notice === "collection-error" ? "COD collection সংরক্ষণ করা যায়নি।" : notice === "collection-forbidden" ? "COD collection রেকর্ড করতে payments.reconcile permission প্রয়োজন।" : notice === "authorization-unavailable" ? "Permission যাচাই করা যায়নি; নিরাপত্তার জন্য action বন্ধ রাখা হয়েছে।" : notice === "invalid" ? "অর্ডার বা status সঠিক নয়।" : "অবস্থা আপডেট করা যায়নি। অর্ডার বন্ধ হয়ে থাকলে বা permission না থাকলে transition প্রত্যাখ্যাত হতে পারে।"}
      </p>}
      {ordersError && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">অর্ডার তালিকা লোড করা যায়নি। Database schema এবং admin access যাচাই করুন।</p>}

      <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {[
          ["all", "সব অর্ডার", (orders ?? []).length],
          ["processing", "নতুন / প্রসেসিং", (counts.processing ?? 0) + (counts.pending ?? 0)],
          ["shipped", "শিপড", counts.shipped ?? 0],
          ["delivered", "ডেলিভারি সম্পন্ন", counts.delivered ?? 0],
          ["cancelled", "বাতিল", counts.cancelled ?? 0],
          ["completed", "সম্পন্ন", counts.completed ?? 0],
        ].map(([key, label, count]) => <Link key={key} href={key === "all" ? "/admin/orders?status=all" : `/admin/orders?status=${key}`} className={`rounded-2xl border bg-white p-4 transition hover:border-emerald-700 ${selectedStatus === key || (!selectedStatus && key === "all") ? "border-emerald-800 ring-1 ring-emerald-800" : "border-[#dfe8dc]"}`}>
          <p className="text-xs font-bold text-[#68786b]">{label}</p><p className="mt-2 text-2xl font-black">{count}</p>
        </Link>)}
      </section>

      <section className="mt-6 space-y-4">
        {filtered.map((o) => {
          const address = o.shipping_address && typeof o.shipping_address === "object" && !Array.isArray(o.shipping_address) ? o.shipping_address as Record<string, unknown> : {};
          const buyerName = addressLine(address.fullName ?? address.name) || "নাম দেওয়া নেই";
          const phone = addressLine(address.phone);
          const district = addressLine(address.district ?? address.city);
          const fullAddress = [addressLine(address.division), district, addressLine(address.upazila), addressLine(address.unionOrArea ?? address.area ?? address.union), addressLine(address.villageRoadHouse ?? address.village ?? address.address), address.postalCode ? `পোস্ট কোড ${addressLine(address.postalCode)}` : ""].filter(Boolean).join(", ");
          const product = Array.isArray(o.products) ? o.products[0] : o.products;
          const status = o.status;
          const checkout = o.checkout_id ? checkoutMap.get(o.checkout_id) : null;
          const firstCheckoutOrder = !o.checkout_id || (orders ?? []).find((candidate) => candidate.checkout_id === o.checkout_id)?.id === o.id;
          return <article id={`order-${o.id}`} key={o.id} className="min-w-0 scroll-mt-28 rounded-2xl border border-[#dfe8dc] bg-white p-4 shadow-sm target:border-emerald-600 target:ring-2 target:ring-emerald-500 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <Link href={`/admin/orders#order-${o.id}`} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"><p className="text-xs font-extrabold uppercase tracking-wider text-[#9a7625]">Order #{o.id.slice(0, 8)}</p><h2 className="mt-1 text-lg font-black text-emerald-950 hover:underline">{buyerName}</h2><p className="mt-1 text-xs text-[#748074]">{new Date(o.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}</p><p className="mt-1 text-xs font-bold text-emerald-800">অর্ডারে যান ↗</p></Link>
              <span className="rounded-full bg-[#edf4e9] px-3 py-1.5 text-xs font-extrabold">{statusLabel[status] ?? status}</span>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr_.8fr]">
              <div className="rounded-xl bg-[#f7faf5] p-4">
                <p className="font-bold">{product?.name ?? "পণ্য"}</p><p className="mt-1 text-sm text-[#647468]">পরিমাণ: {o.quantity} · একক মূল্য: ৳{Number(o.unit_price ?? 0).toLocaleString("bn-BD")}</p>
                <p className="mt-2 text-xl font-black">COD: ৳{Number(o.total_amount ?? 0).toLocaleString("bn-BD")}</p>
                <p className="mt-1 text-xs text-[#647468]">ডেলিভারি চার্জ: ৳{Number(o.delivery_fee ?? 0).toLocaleString("bn-BD")} · পেমেন্ট: Cash on Delivery</p>
                <p className="mt-2 text-xs font-semibold text-amber-800">আদায়ের অবস্থা: {o.payment_status === "paid" ? "পেইড হিসেবে রেকর্ড আছে" : "এখনো আদায়/পেইড হিসেবে রেকর্ড নেই"}</p>
              </div>
              <div className="rounded-xl border border-[#e4ebe1] p-4">
                <p className="text-sm font-extrabold">ডেলিভারি তথ্য</p><p className="mt-2 text-sm">{phone || "মোবাইল নম্বর নেই"}</p><p className="mt-1 text-sm font-semibold">{district || "জেলা দেওয়া নেই"}</p><p className="mt-1 whitespace-pre-wrap text-sm text-[#647468]">{fullAddress || "সম্পূর্ণ ঠিকানা দেওয়া নেই"}</p>
                {addressLine(address.landmark) && <p className="mt-2 text-xs text-[#647468]">ল্যান্ডমার্ক: {addressLine(address.landmark)}</p>}
                {addressLine(address.deliveryInstructions) && <p className="mt-2 text-xs text-[#647468]">নির্দেশনা: {addressLine(address.deliveryInstructions)}</p>}
              </div>
              <div className="rounded-xl border border-[#e4ebe1] p-4">
                <p className="text-sm font-extrabold">ডেলিভারি অবস্থা</p>
                <form action={updateOrderStatus} className="mt-3 space-y-3">
                  <input type="hidden" name="orderId" value={o.id}/>
                  <label className="block text-xs font-bold text-[#647468]">নতুন status
                    <select name="status" defaultValue={status === "pending" ? "processing" : status} className="mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 text-sm">
                      <option value="processing">প্রসেসিং / নতুন</option><option value="shipped">শিপড</option><option value="delivered">ডেলিভারি সম্পন্ন</option><option value="completed">সম্পন্ন</option><option value="cancelled">বাতিল</option>
                    </select>
                  </label>
                  <AdminConfirmSubmitButton confirmMessage="এই অর্ডারের delivery status পরিবর্তন করবেন? পরিবর্তনটি customer-facing workflow-তে প্রভাব ফেলতে পারে।" className="w-full rounded-xl bg-[#17452c] px-4 py-2.5 text-sm font-extrabold text-white">অবস্থা আপডেট করুন</AdminConfirmSubmitButton>
                </form>
                <p className="mt-3 text-xs leading-5 text-[#748074]">Status update database authorization মেনে চলে। বাতিল করলে বর্তমান database RPC stock ফেরত দেওয়ার চেষ্টা করে।</p>
              </div>

              {!o.checkout_id && o.payment_method === "cod" && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 lg:col-span-3">
                <p className="text-sm font-extrabold">Direct Buy Now · COD collection audit</p>
                {(directEventsByOrder.get(o.id) ?? []).map((event) => <p key={event.id} className="mt-2 border-t border-amber-200 pt-2 text-xs leading-5 text-[#654b18]">
                  {new Date(event.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })} · Admin {String(event.collected_by).slice(0, 8)} · আদায় ৳{Number(event.collected_amount).toLocaleString("bn-BD")} · মোট ৳{Number(event.cumulative_collected).toLocaleString("bn-BD")} · পার্থক্য ৳{Number(event.discrepancy_amount).toLocaleString("bn-BD")}{event.note ? ` · ${event.note}` : ""}
                </p>)}
                {o.payment_status !== "paid" && canReconcileCod && <form action={recordDirectCodCollection} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
                  <input type="hidden" name="orderId" value={o.id}/>
                  <label className="text-xs font-bold">এবার আদায় (৳)<input required name="collectedAmount" type="number" min="0" step="0.01" className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" placeholder="0.00"/></label>
                  <label className="text-xs font-bold">নোট / পার্থক্যের কারণ<input name="note" maxLength={500} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" placeholder="ঐচ্ছিক"/></label>
                  <AdminConfirmSubmitButton confirmMessage="এই Direct Buy Now COD collection amount audit ledger-এ স্থায়ীভাবে রেকর্ড করবেন? Amount ও note যাচাই করুন।" className="self-end rounded-lg bg-[#17452c] px-4 py-2.5 text-sm font-bold text-white">আদায় রেকর্ড</AdminConfirmSubmitButton>
                </form>}
                {o.payment_status !== "paid" && !canReconcileCod && <p className="mt-3 text-xs text-amber-900">COD collection action-এর জন্য delegated <strong>payments.reconcile</strong> permission প্রয়োজন।</p>}
              </div>}
              {checkout && firstCheckoutOrder && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 lg:col-span-3">
                <p className="text-sm font-extrabold">COD collection audit · Checkout #{String(checkout.id).slice(0, 8)}</p>
                <p className="mt-1 text-sm">Expected: ৳{Number(checkout.total_amount).toLocaleString("bn-BD")} · Status: {checkout.collection_status} · Payment: {checkout.payment_status}</p>
                {(collectionEventsByCheckout.get(checkout.id) ?? []).map((event) => <p key={event.id} className="mt-2 border-t border-amber-200 pt-2 text-xs leading-5 text-[#654b18]">
                  {new Date(event.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })} · Admin {String(event.collected_by).slice(0, 8)} · আদায় ৳{Number(event.collected_amount).toLocaleString("bn-BD")} · মোট ৳{Number(event.cumulative_collected).toLocaleString("bn-BD")} · পার্থক্য ৳{Number(event.discrepancy_amount).toLocaleString("bn-BD")}{event.note ? ` · ${event.note}` : ""}
                </p>)}
                {checkout.payment_status !== "paid" && canReconcileCod && <form action={recordCodCollection} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
                  <input type="hidden" name="checkoutId" value={checkout.id}/>
                  <label className="text-xs font-bold">এবার আদায় (৳)<input required name="collectedAmount" type="number" min="0" step="0.01" className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" placeholder="0.00"/></label>
                  <label className="text-xs font-bold">নোট / পার্থক্যের কারণ<input name="note" maxLength={500} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" placeholder="ঐচ্ছিক"/></label>
                  <AdminConfirmSubmitButton confirmMessage="এই COD collection amount audit ledger-এ স্থায়ীভাবে রেকর্ড করবেন? Amount ও note যাচাই করুন।" className="self-end rounded-lg bg-[#17452c] px-4 py-2.5 text-sm font-bold text-white">আদায় রেকর্ড</AdminConfirmSubmitButton>
                </form>}
                {checkout.payment_status !== "paid" && !canReconcileCod && <p className="mt-3 text-xs text-amber-900">COD collection action-এর জন্য delegated <strong>payments.reconcile</strong> permission প্রয়োজন।</p>}
              </div>}
            </div>
          </article>;
        })}
        {!ordersError && !orders?.length && <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#647468]">এখনো কোনো অর্ডার নেই।</div>}
        {!ordersError && Boolean(orders?.length) && filtered.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#647468]">এই ফিল্টারে কোনো অর্ডার নেই।</div>}
      </section>

    </div>
  </AdminPageLayout>;
}
