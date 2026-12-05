import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import PlantMarketHeader from "@/components/plant-market/PlantMarketHeader";

export const metadata = { title: "আমার Plant Market অর্ডার | AGRIVA", robots: { index: false, follow: false } };

export default async function PlantMarketOrdersPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/plant-market/orders");

  const { data: orders, error } = await supabase.from("plant_market_orders")
    .select("id,seller_id,total_amount,status,payment_status,created_at,plant_market_order_items(product_name,quantity,unit_price,line_total)")
    .eq("buyer_id", user.id).order("created_at", { ascending: false }).limit(100);

  const progressSteps = [
    { key: "processing", label: "অর্ডার গ্রহণ" },
    { key: "shipped", label: "পাঠানো হয়েছে" },
    { key: "delivered", label: "ডেলিভারি" },
    { key: "completed", label: "সম্পন্ন" },
  ];

  const paymentLabels: Record<string, string> = { pending: "অপেক্ষমাণ", paid: "পরিশোধিত", failed: "ব্যর্থ", refunded: "ফেরত দেওয়া হয়েছে", cancelled: "বাতিল" };

  const labels: Record<string, string> = {
    processing: "প্রসেসিং", shipped: "পাঠানো হয়েছে", delivered: "ডেলিভারি হয়েছে",
    completed: "সম্পন্ন", cancelled: "বাতিল",
  };

  return (
    <main className="plant-market-theme min-h-screen bg-[#f6f8f5] pb-28 pt-0 text-[#173629]">
      <PlantMarketHeader />
      <div className="mx-auto mt-8 max-w-4xl px-4 sm:px-6">
        <Link href="/plant-market" className="font-semibold text-[#0b6b4f] underline underline-offset-4">← Plant Market</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#173629] sm:text-4xl">আমার অর্ডার</h1>
        <p className="mt-2 text-sm text-slate-600">Plant Market-এর অর্ডার ইতিহাস Marketplace থেকে আলাদা।</p>
        {error ? (
          <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-5">অর্ডার লোড করা যায়নি। পরে আবার চেষ্টা করুন।</p>
        ) : orders?.length ? (
          <div className="mt-6 space-y-4">
            {orders.map(order => (
              <article key={order.id} className="rounded-[1.4rem] border border-[#e1e9e2] bg-[#fffefa] p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#173629]">অর্ডার #{order.id.slice(0, 8)}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(order.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}</p>
                  </div>
                  <span className={"rounded-full px-3 py-1 text-xs font-bold " + (order.status === "cancelled" ? "bg-red-50 text-red-700" : "bg-[#edf1e6] text-[#315d43]")}>{labels[order.status] || order.status}</span>
                </div>
                {order.status === "cancelled" ? (
                  <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">এই অর্ডারটি বাতিল করা হয়েছে। সহায়তার প্রয়োজন হলে AGRIVA support-এর সঙ্গে যোগাযোগ করুন।</p>
                ) : (
                  <ol aria-label="অর্ডার অগ্রগতির ধাপ" className="mt-5 grid grid-cols-4 gap-2">
                    {progressSteps.map((step, stepIndex) => {
                      const activeIndex = Math.max(0, progressSteps.findIndex((item) => item.key === order.status));
                      const isDone = stepIndex <= activeIndex;
                      return (
                        <li key={step.key} className="min-w-0 text-center">
                          <span className={"mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-black " + (isDone ? "bg-emerald-800 text-white" : "bg-slate-100 text-slate-500")} aria-label={isDone ? "সম্পন্ন" : "অপেক্ষমাণ"}>{isDone ? "✓" : stepIndex + 1}</span>
                          <span className={"mt-2 block text-[10px] leading-4 sm:text-xs " + (isDone ? "font-bold text-emerald-900" : "text-slate-500")}>{step.label}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
                {(order.plant_market_order_items || []).map((item, index) => (
                  <p key={index} className="mt-3 text-sm">{item.product_name} × {item.quantity} · ৳{Number(item.line_total).toLocaleString("bn-BD")}</p>
                ))}
                <p className="mt-3 border-t border-[#e7e2d5] pt-3 font-black">৳{Number(order.total_amount).toLocaleString("bn-BD")} · ক্যাশ অন ডেলিভারি · {paymentLabels[order.payment_status] || order.payment_status}</p><p className="mt-2 text-xs leading-5 text-slate-500">অগ্রগতির ধাপ অর্ডারের বর্তমান status থেকে দেখানো হচ্ছে; কুরিয়ার live tracking নয়।</p>
              </article>
            ))}
          </div>
        ) : (
          <section className="mt-6 rounded-2xl border border-dashed border-[#d9e2d5] bg-[#fffefa] p-8 text-center">
            <p className="font-bold">এখনো কোনো Plant Market অর্ডার নেই।</p>
            <Link href="/plant-market" className="mt-3 inline-flex font-bold text-[#0b6b4f] underline underline-offset-4">Plant Market দেখুন</Link>
          </section>
        )}
      </div>
      <div className="plant-market-mobile-action md:hidden" aria-label="আরও গাছ কেনাকাটা">
        <Link href="/plant-market#plant-catalogue" className="plant-market-mobile-action__primary">আরও গাছ দেখুন</Link>
        <Link href="/plant-market/cart" className="plant-market-mobile-action__secondary">কার্ট</Link>
      </div>
      <PlantMarketMobileNav />
    </main>
  );
}
