import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";

export const metadata = { title: "My Plant Market Orders | AGRIVA", robots: { index: false, follow: false } };

export default async function PlantMarketOrdersPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/plant-market/orders");

  const { data: orders, error } = await supabase.from("plant_market_orders")
    .select("id,seller_id,total_amount,status,payment_status,created_at,plant_market_order_items(product_name,quantity,unit_price,line_total)")
    .eq("buyer_id", user.id).order("created_at", { ascending: false }).limit(100);

  const labels: Record<string, string> = {
    processing: "প্রসেসিং", shipped: "পাঠানো হয়েছে", delivered: "ডেলিভারি হয়েছে",
    completed: "সম্পন্ন", cancelled: "বাতিল",
  };

  return (
    <main className="min-h-screen bg-[#f7f5ed] px-4 pb-28 py-10 text-[#263b2e] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link href="/plant-market" className="font-bold text-[#315d43] underline">← Plant Market</Link>
        <h1 className="mt-4 text-3xl font-black">আমার Plant Market Orders</h1>
        <p className="mt-2 text-sm text-slate-600">Plant Market-এর অর্ডার ইতিহাস Marketplace থেকে আলাদা।</p>
        {error ? (
          <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-5">অর্ডার লোড করা যায়নি। পরে আবার চেষ্টা করুন।</p>
        ) : orders?.length ? (
          <div className="mt-6 space-y-4">
            {orders.map(order => (
              <article key={order.id} className="rounded-2xl border border-[#e7e2d5] bg-[#fffefa] p-5">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-extrabold">Plant Order #{order.id.slice(0, 8)}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(order.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}</p>
                  </div>
                  <span className="rounded-full bg-[#edf1e6] px-3 py-1 text-xs font-bold text-[#315d43]">{labels[order.status] || order.status}</span>
                </div>
                {(order.plant_market_order_items || []).map((item, index) => (
                  <p key={index} className="mt-3 text-sm">{item.product_name} × {item.quantity} · ৳{Number(item.line_total).toLocaleString("bn-BD")}</p>
                ))}
                <p className="mt-3 border-t border-[#e7e2d5] pt-3 font-black">৳{Number(order.total_amount).toLocaleString("bn-BD")} · COD · {order.payment_status}</p>
              </article>
            ))}
          </div>
        ) : (
          <section className="mt-6 rounded-2xl border border-dashed border-[#d9e2d5] bg-[#fffefa] p-8 text-center">
            <p className="font-bold">এখনো কোনো Plant Market অর্ডার নেই।</p>
            <Link href="/plant-market" className="mt-3 inline-flex font-bold text-[#315d43] underline">Plant Market দেখুন</Link>
          </section>
        )}
      </div>
      <PlantMarketMobileNav />
    </main>
  );
}
