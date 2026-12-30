"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { resolveMarketplaceCartUser } from "@/lib/marketplace/cart-auth";
import ContextHelp from "@/components/ux/ContextHelp";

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
  const [reviewedOrderIds, setReviewedOrderIds] = useState<string[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const filteredOrders = useMemo(() => orders.filter((order) => (statusFilter === "all" || order.status === statusFilter) && `${order.id} ${order.items}`.toLowerCase().includes(search.toLowerCase().trim())), [orders, statusFilter, search]);
  const selectedOrderId = selected?.id ?? null;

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
          reseller: order.attribution_code ? "রেফারেল অর্ডার" : "সরাসরি অর্ডার",
          payment: order.payment_method === "cod" ? "পণ্য পেয়ে টাকা দিন" : "অনলাইন পেমেন্ট",
          paymentStatus: ({ pending: "অপেক্ষমাণ", paid: "পরিশোধিত", failed: "ব্যর্থ", refunded: "ফেরত", cancelled: "বাতিল" } as Record<string, string>)[String(order.payment_status || "pending").toLowerCase()] ?? String(order.payment_status || "অপেক্ষমাণ"),
        })));
        const reviewableOrderIds = (data || [])
          .filter((order: any) => order.status === "delivered" || order.status === "completed")
          .map((order: any) => order.id);
        for (let offset = 0; offset < reviewableOrderIds.length; offset += 50) {
          const { data: reviewedIds, error: reviewLookupError } = await supabase.rpc(
            "get_my_marketplace_reviewed_orders",
            { p_order_ids: reviewableOrderIds.slice(offset, offset + 50) },
          );
          if (!reviewLookupError && active && Array.isArray(reviewedIds)) {
            setReviewedOrderIds((current) => [...new Set([...current, ...reviewedIds])]);
          }
        }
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
      <ContextHelp title="অর্ডারের অবস্থা ও পেমেন্ট বুঝতে সাহায্য">
        <p>অর্ডারের অবস্থা দিয়ে পণ্য প্রস্তুত, পাঠানো বা পৌঁছানোর ধাপ বোঝায়।</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><b>অপেক্ষমাণ:</b> অর্ডারটি প্রক্রিয়া শুরুর অপেক্ষায় আছে।</li>
          <li><b>প্রসেসিং:</b> অর্ডার প্রস্তুত করা হচ্ছে।</li>
          <li><b>পাঠানো হয়েছে:</b> পণ্য পাঠানোর ধাপে আছে।</li>
          <li><b>ডেলিভারি হয়েছে:</b> পণ্য পৌঁছে দেওয়া হয়েছে।</li>
        </ul>
        <p>পেমেন্টের অবস্থা আলাদা। এখানে টাকা পরিশোধিত, অপেক্ষমাণ, ব্যর্থ বা ফেরত হয়েছে কি না দেখুন। শুধু অর্ডার সম্পন্ন দেখালেই পেমেন্ট নিশ্চিত ধরে নেবেন না।</p>
        <Link href="/contact-us" className="inline-flex min-h-11 items-center font-bold text-sky-900 underline underline-offset-4">সমস্যা হলে সহায়তা নিন</Link>
      </ContextHelp>
      {loading && <div role="status" className="rounded-3xl bg-white p-8 text-[#647468]">অর্ডারের তথ্য লোড হচ্ছে…</div>}
      {notice && <div role="alert" className="mb-4 rounded-xl bg-[#eef5ed] p-4 text-sm font-semibold">{notice}<button type="button" onClick={() => window.location.reload()} className="ml-3 underline underline-offset-2">আবার চেষ্টা করুন</button></div>}
      {!loading && !notice && orders.length > 0 && (
        <section aria-label="অর্ডার খুঁজুন ও বাছাই করুন" className="mb-5 grid gap-3 rounded-2xl border border-emerald-950/10 bg-white p-4 sm:grid-cols-[1fr_12rem]">
          <label className="grid gap-1 text-sm font-bold text-slate-700">
            অর্ডার খুঁজুন
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="অর্ডার নম্বর বা পণ্যের নাম লিখুন" className="min-h-11 rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" />
          </label>
          <label className="grid gap-1 text-sm font-bold text-slate-700">
            অর্ডারের অবস্থা
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15">
              <option value="all">সব অর্ডার</option><option value="processing">প্রসেসিং</option><option value="shipped">পাঠানো হয়েছে</option><option value="delivered">ডেলিভারি হয়েছে</option><option value="completed">সম্পন্ন</option><option value="cancelled">বাতিল</option><option value="refunded">রিফান্ড</option><option value="pending">অপেক্ষমাণ</option>
            </select>
          </label>
        </section>
      )}
      {!loading && !notice && orders.length === 0 && (
        <div className="rounded-3xl bg-white p-8 text-[#647468]">
          এখনো কোনো অর্ডার পাওয়া যায়নি।
          <p className="mt-2 text-sm">Guest হিসেবে অর্ডার করলে একই browser ও device ব্যবহার করুন, যাতে আপনার guest order session পাওয়া যায়।</p>
          <Link href="/marketplace" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#17351f] px-5 py-3 text-sm font-bold text-white">মার্কেটপ্লেসে পণ্য খুঁজুন</Link>
        </div>
      )}
      <div className="space-y-4">
        {filteredOrders.map((order) => {
          const terminal = order.status === "cancelled" || order.status === "refunded";
          const current = order.status === "completed" ? steps.length - 1 : Math.max(0, steps.indexOf(order.status as typeof steps[number]));
          return (
            <article key={order.id} className="rounded-3xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#b58b28]">#{order.id.slice(0, 8)}</p>
                  <h2 className="mt-1 text-xl font-black">{order.items}</h2>
                  <p className="mt-1 text-sm text-[#647468]">{order.date} · ৳{order.total.toFixed(2)} · {order.reseller} · {order.payment}</p>
                  <p className="mt-2 text-sm font-semibold">পেমেন্টের অবস্থা: <span>{order.paymentStatus}</span></p>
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
        {!loading && !notice && orders.length > 0 && filteredOrders.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="font-bold text-slate-800">এই খোঁজে কোনো অর্ডার পাওয়া যায়নি</p>
            <p className="mt-2 text-sm text-slate-500">অর্ডার নম্বর বা পণ্যের নাম বদলে দেখুন, অথবা সব অর্ডার বেছে নিন।</p>
            <button type="button" onClick={() => { setSearch(""); setStatusFilter("all"); }} className="mt-4 min-h-10 rounded-xl border border-emerald-800 px-4 py-2 text-sm font-bold text-emerald-900">সব অর্ডার দেখুন</button>
          </div>
        )}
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
            {(selected.status === "delivered" || selected.status === "completed") && (
              <section className="mt-5 border-t border-slate-100 pt-5" aria-labelledby="marketplace-review-form-title">
                <h3 id="marketplace-review-form-title" className="text-lg font-extrabold">পণ্যের রিভিউ দিন</h3>
                {reviewedOrderIds.includes(selected.id) ? (
                  <p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">এই অর্ডারের পণ্যে আপনার রিভিউ জমা হয়েছে। ধন্যবাদ!</p>
                ) : (
                  <form className="mt-3 space-y-3" onSubmit={async (event) => {
                    event.preventDefault();
                    setReviewNotice("");
                    setReviewSaving(true);
                    try {
                      const { supabase, user } = await resolveMarketplaceCartUser();
                      if (!user?.id || !selectedOrderId) throw new Error("Authentication required");
                      const { error } = await supabase.rpc("submit_marketplace_product_review", {
                        p_order_id: selectedOrderId,
                        p_rating: reviewRating,
                        p_review: reviewText.trim(),
                      });
                      if (error) throw error;
                      setReviewedOrderIds((current) => [...new Set([...current, selectedOrderId])]);
                      setReviewText("");
                      setReviewNotice("আপনার যাচাইকৃত ক্রয়-রিভিউ জমা হয়েছে।");
                    } catch {
                      setReviewNotice("রিভিউ জমা দেওয়া যায়নি। অর্ডারটি ডেলিভারি সম্পন্ন কি না এবং আপনি সঠিক অ্যাকাউন্টে আছেন কি না যাচাই করুন।");
                    } finally {
                      setReviewSaving(false);
                    }
                  }}>
                    <label className="grid gap-1 text-sm font-bold text-slate-700">
                      রেটিং
                      <select value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3">
                        <option value={5}>৫ — অসাধারণ</option>
                        <option value={4}>৪ — ভালো</option>
                        <option value={3}>৩ — মোটামুটি</option>
                        <option value={2}>২ — ভালো নয়</option>
                        <option value={1}>১ — খারাপ</option>
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm font-bold text-slate-700">
                      আপনার অভিজ্ঞতা (কমপক্ষে ১০ অক্ষর)
                      <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} minLength={10} maxLength={1500} required rows={4} className="rounded-xl border border-slate-200 p-3 font-normal leading-6" placeholder="পণ্যের মান, প্যাকেজিং বা ব্যবহার সম্পর্কে আপনার অভিজ্ঞতা লিখুন…" />
                    </label>
                    <button type="submit" disabled={reviewSaving || reviewText.trim().length < 10} className="min-h-11 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
                      {reviewSaving ? "জমা হচ্ছে…" : "রিভিউ জমা দিন"}
                    </button>
                    {reviewNotice && <p role="status" className="text-sm text-slate-600">{reviewNotice}</p>}
                    <p className="text-xs leading-5 text-slate-500">শুধু এই অ্যাকাউন্টের ডেলিভারি সম্পন্ন অর্ডার থেকেই রিভিউ গ্রহণ করা হবে। আপনার নাম ও অর্ডার নম্বর প্রকাশ করা হবে না।</p>
                  </form>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
