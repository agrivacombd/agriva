"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

type Status = "processing" | "shipped" | "delivered" | "completed" | "cancelled" | "refunded";
type Order = {
  id: string;
  items: string;
  total: number;
  status: Status;
  referral: string;
  date: string;
};

const filters: Array<"all" | Status> = ["all", "processing", "shipped", "delivered", "completed", "cancelled", "refunded"];
const statusLabels: Record<Status, string> = {
  processing: "প্রক্রিয়াধীন",
  shipped: "পাঠানো হয়েছে",
  delivered: "ডেলিভারি হয়েছে",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
  refunded: "রিফান্ড হয়েছে",
};
const filterLabels: Record<(typeof filters)[number], string> = {
  all: "সব অর্ডার",
  ...statusLabels,
};

export default function FarmerOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingOrder, setSavingOrder] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setNotice("");
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      setLoadFailed(true);
      setNotice("অর্ডার দেখতে আবার লগইন করুন।");
      setOrders([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("marketplace_orders")
      .select("id,total_amount,status,created_at,reseller_id,quantity,products(name)")
      .eq("farmer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setLoadFailed(true);
      setNotice("কৃষকের অর্ডার লোড করা যায়নি। আবার চেষ্টা করুন।");
      setOrders([]);
      setLoading(false);
      return;
    }

    setOrders((data ?? []).map((order: any) => ({
      id: order.id,
      items: `${order.products?.name || "খামারের পণ্য"} × ${order.quantity}`,
      total: Number(order.total_amount),
      status: order.status as Status,
      referral: order.reseller_id ? "রিসেলার রেফারেল" : "সরাসরি অর্ডার",
      date: new Date(order.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" }),
    })));
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function update(id: string, status: "shipped" | "delivered" | "cancelled") {
    if (savingOrder) return;
    setSavingOrder(id);
    setNotice("");
    const { error } = await supabase.rpc("set_marketplace_order_status", {
      p_order_id: id,
      p_status: status,
    });
    if (error) {
      setNotice("অর্ডারের অবস্থা পরিবর্তন করা যায়নি। আপনার অনুমতি ও অর্ডারের বর্তমান অবস্থা যাচাই করুন।");
    } else {
      setNotice("অর্ডারের অবস্থা আপডেট হয়েছে।");
      await load();
    }
    setSavingOrder(null);
  }

  const visible = orders.filter((order) => filter === "all" || order.status === filter);

  if (loading) return <div role="status" className="mt-8 rounded-3xl bg-white p-8 shadow-sm">অর্ডার লোড হচ্ছে…</div>;

  return (
    <div className="mt-8">
      {notice && <p role={loadFailed ? "alert" : "status"} className="mb-4 rounded-xl bg-[#eef5ed] p-4 text-sm font-semibold">{notice}</p>}
      {loadFailed && <button type="button" onClick={() => void load()} className="mb-4 rounded-xl border border-[#17351f] px-4 py-2 text-sm font-bold">আবার চেষ্টা করুন</button>}
      <div className="flex flex-wrap gap-2" aria-label="অর্ডার ফিল্টার">
        {filters.map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${filter === value ? "bg-[#17351f] text-white" : "bg-white"}`}>
            {filterLabels[value]}
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-4">
        {visible.map((order) => (
          <article key={order.id} className="rounded-3xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#b58b28]">#{order.id.slice(0, 8)}</p>
                <h2 className="mt-1 text-xl font-black">{order.items}</h2>
                <p className="mt-1 text-sm text-[#647468]">{order.date} · {order.referral} · ৳{order.total.toLocaleString("bn-BD", { maximumFractionDigits: 2 })}</p>
              </div>
              <span className="rounded-full bg-[#eef5ed] px-3 py-1 text-xs font-bold">{statusLabels[order.status] ?? order.status}</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {order.status === "processing" && <>
                <button type="button" disabled={savingOrder !== null} onClick={() => void update(order.id, "shipped")} className="rounded-xl bg-[#17351f] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                  {savingOrder === order.id ? "আপডেট হচ্ছে…" : "পণ্য পাঠানো হয়েছে"}
                </button>
                <button type="button" disabled={savingOrder !== null} onClick={() => void update(order.id, "cancelled")} className="rounded-xl border px-4 py-2 text-sm font-bold disabled:opacity-50">অর্ডার বাতিল</button>
              </>}
              {order.status === "shipped" && <button type="button" disabled={savingOrder !== null} onClick={() => void update(order.id, "delivered")} className="rounded-xl bg-[#17351f] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">ডেলিভারি সম্পন্ন</button>}
            </div>
            {order.referral === "রিসেলার রেফারেল" && <p className="mt-4 rounded-xl bg-[#fff8e8] p-3 text-xs leading-5">রিসেলার attribution সার্ভারে সংরক্ষিত। অর্ডার বাতিল বা রিফান্ড হলে কমিশন স্বয়ংক্রিয়ভাবে সমন্বয় হয়।</p>}
          </article>
        ))}
        {!visible.length && <p className="rounded-3xl bg-white p-8 text-sm text-[#647468]">{orders.length ? "এই ফিল্টারে কোনো অর্ডার নেই।" : "এখনো কোনো অর্ডার পাওয়া যায়নি।"}</p>}
      </div>
    </div>
  );
}
