"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { resolveMarketplaceCartUser } from "@/lib/marketplace/cart-auth";

type Order = {
  id: string;
  items: string;
  total: number;
  status: string;
  date: string;
  reseller: string;
  payment: string;
  paymentStatus: string;
};

const steps = ["processing", "shipped", "delivered"] as const;
const statusLabels: Record<string, string> = {
  processing: "প্রসেসিং",
  shipped: "পাঠানো হয়েছে",
  delivered: "ডেলিভারি হয়েছে",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
  refunded: "রিফান্ড",
  pending: "অপেক্ষমাণ",
};

export default function OrderTracking() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<Order | null>(null);
  const [notice, setNotice] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const filteredOrders = useMemo(() => orders.filter((order) => (statusFilter === "all" || order.status === statusFilter) && `${order.id} ${order.items}`.toLowerCase().includes(search.toLowerCase().trim())), [orders, statusFilter, search]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const returnedPayment = params.get("payment");
    if (returnedPayment === "pending") {
      setPaymentNotice("পেমেন্ট গেটওয়ে থেকে ফিরে এসেছেন। পেমেন্ট এখনো যাচাই হচ্ছে—অর্ডারের Payment status দেখে নিশ্চিত হোন। শুধু redirect দেখে পেমেন্ট সফল ধরে নেবেন না।");
    } else if (returnedPayment === "failed") {
      setPaymentNotice("পেমেন্ট সম্পন্ন হয়নি বলে গেটওয়ে জানিয়েছে। নিচে অর্ডারের Payment status যাচাই করুন; ইতিমধ্যে টাকা কাটা হয়ে থাকলে আবার পেমেন্ট না করে সাপোর্টে যোগাযোগ করুন।");
    } else if (returnedPayment === "cancelled") {
      setPaymentNotice("আপনি পেমেন্ট প্রক্রিয়া বাতিল করেছেন। অর্ডারের Payment status যাচাই করুন; পেমেন্ট pending থাকলে পরে আবার চেষ্টা করতে পারবেন।");
    }

    let active = true;
    (async () => {
      try {
        const { supabase, user } = await resolveMarketplaceCartUser();
        const { data, error } = await supabase
          .from("marketplace_orders")
          .select("id,total_amount,status,payment_method,payment_status,created_at,attribution_code,products(name),quantity")
          .eq("buyer_id", user.id)
          .order("created_at", { ascending: false });
        if (error) throw error;
        if (!active) return;
        setOrders((data || []).map((order: any) => ({
          id: order.id,
          items: `${order.products?.name || "Farm product"} × ${order.quantity}`,
          total: Number(order.total_amount),
          status: order.status,
          date: new Date(order.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" }),
          reseller: order.attribution_code ? "Referral attributed" : "Direct order",
          payment: order.payment_method === "cod" ? "Cash on Delivery" : "Online",
          paymentStatus: String(order.payment_status || "pending"),
        })));
      } catch {
        if (active) setNotice("অর্ডারের তথ্য লোড করা যায়নি। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="mt-8">
      {paymentNotice && <div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-950">{paymentNotice}</div>}
      {loading && <div role="status" className="rounded-3xl bg-white p-8 text-[#647468]">অর্ডারের তথ্য লোড হচ্ছে…</div>}
      {notice && <div role="alert" className="mb-4 rounded-xl bg-[#eef5ed] p-4 text-sm font-semibold">{notice}</div>}
      {!loading && !notice && orders.length === 0 && (
        <div className="rounded-3xl bg-white p-8 text-[#647468]">
          এখনো কোনো অর্ডার পাওয়া যায়নি।
          <p className="mt-2 text-sm">Guest হিসেবে অর্ডার করলে একই browser ও device ব্যবহার করুন, যাতে আপনার guest order session পাওয়া যায়।</p>
          <Link href="/marketplace" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#17351f] px-5 py-3 text-sm font-bold text-white">মার্কেটপ্লেসে পণ্য খুঁজুন</Link>
        </div>
      )}
      <div className="space-y-4">
        {orders.map((order) => {
          const terminal = order.status === "cancelled" || order.status === "refunded";
          const current = order.status === "completed" ? steps.length - 1 : Math.max(0, steps.indexOf(order.status as typeof steps[number]));
          return (
            <article key={order.id} className="rounded-3xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#b58b28]">#{order.id.slice(0, 8)}</p>
                  <h2 className="mt-1 text-xl font-black">{order.items}</h2>
                  <p className="mt-1 text-sm text-[#647468]">{order.date} · ৳{order.total.toFixed(2)} · {order.reseller} · {order.payment}</p>
                  <p className="mt-2 text-sm font-semibold">Payment status: <span className="capitalize">{order.paymentStatus}</span></p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${terminal ? "bg-rose-50 text-rose-800" : "bg-[#eef5ed]"}`}>{statusLabels[order.status] ?? order.status}</span>
              </div>
              {terminal ? (
                <p className="mt-5 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">
                  {order.status === "refunded" ? "এই অর্ডারটি রিফান্ড করা হয়েছে।" : "এই অর্ডারটি বাতিল করা হয়েছে।"} অর্ডারের বিস্তারিত থেকে পেমেন্টের অবস্থা যাচাই করুন।
                </p>
              ) : (
                <div className="mt-6 grid grid-cols-3 gap-2">
                  {steps.map((step, index) => (
                    <div key={step}>
                      <div className={`h-2 rounded-full ${current >= index ? "bg-[#17351f]" : "bg-[#dce5da]"}`} />
                      <p className="mt-2 text-xs font-semibold">{({ processing: "প্রসেসিং", shipped: "পাঠানো", delivered: "ডেলিভারি" } as const)[step]}</p>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => setSelected(order)} className="mt-5 rounded-xl border px-4 py-2 text-sm font-bold">বিস্তারিত দেখুন</button>
            </article>
          );
        })}
      </div>
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" role="presentation" onClick={() => setSelected(null)}>
          <div className="w-full max-w-lg rounded-3xl bg-white p-6" role="dialog" aria-modal="true" aria-labelledby="order-detail-title" onClick={(event) => event.stopPropagation()}>
            <div className="flex justify-between gap-4">
              <h2 id="order-detail-title" className="text-2xl font-black">অর্ডার #{selected.id.slice(0, 8)}</h2>
              <button type="button" onClick={() => setSelected(null)} className="text-xl" aria-label="বিস্তারিত বন্ধ করুন">×</button>
            </div>
            <div className="mt-5 space-y-3 text-sm">
              <p className="rounded-xl bg-[#f5f7f2] p-4"><b>পণ্য:</b> {selected.items}</p>
              <p className="rounded-xl bg-[#f5f7f2] p-4"><b>মোট:</b> ৳{selected.total.toFixed(2)}</p>
              <p className="rounded-xl bg-[#f5f7f2] p-4"><b>পেমেন্ট:</b> {selected.payment}</p>
              <p className="rounded-xl bg-[#f5f7f2] p-4"><b>পেমেন্ট অবস্থা:</b> {selected.paymentStatus}</p>
              <p className="rounded-xl bg-[#f5f7f2] p-4"><b>রেফারেল:</b> {selected.reseller}</p>
              <p className="rounded-xl bg-[#f5f7f2] p-4"><b>অর্ডার অবস্থা:</b> {statusLabels[selected.status] ?? selected.status}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
