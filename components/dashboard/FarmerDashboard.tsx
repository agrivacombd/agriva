"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import FarmerDemandMatches from "@/components/dashboard/FarmerDemandMatches";

type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  status: string;
};
type Diary = { id: string; activity: string; entry_date: string };
type Farm = { id: string; name: string; district: string | null };
type MarketplaceOrder = { id: string; total_amount: number | string; status: string };

export default function FarmerDashboard() {
  const [tab, setTab] = useState<"overview" | "products" | "diary">("overview");
  const [userId, setUserId] = useState<string | null>(null);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [diary, setDiary] = useState<Diary[]>([]);
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [activity, setActivity] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setMessage("");

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      setUserId(null);
      setLoading(false);
      setMessage("কৃষক ড্যাশবোর্ড দেখতে আবার লগইন করুন।");
      return;
    }
    setUserId(user.id);

    const [farmResult, productResult, diaryResult, orderResult] = await Promise.all([
      supabase.from("farms").select("id,name,district").eq("owner_id", user.id)
        .order("created_at", { ascending: true }).limit(1).maybeSingle(),
      supabase.from("products").select("id,name,price,stock,status").eq("farmer_id", user.id)
        .order("created_at", { ascending: false }).limit(100),
      supabase.from("farm_diary").select("id,activity,entry_date").eq("owner_id", user.id)
        .order("entry_date", { ascending: false }).order("created_at", { ascending: false }).limit(20),
      supabase.from("marketplace_orders").select("id,total_amount,status").eq("farmer_id", user.id)
        .order("created_at", { ascending: false }).limit(100),
    ]);

    if (farmResult.error || productResult.error || diaryResult.error || orderResult.error) {
      setLoadFailed(true);
      setMessage("কিছু কৃষক-তথ্য লোড করা যায়নি। আবার চেষ্টা করুন; অসম্পূর্ণ তথ্যকে শূন্য হিসেবে দেখানো হচ্ছে না।");
    }

    setFarm(farmResult.data ?? null);
    setProducts((productResult.data ?? []) as Product[]);
    setDiary((diaryResult.data ?? []) as Diary[]);
    setOrders((orderResult.data ?? []) as MarketplaceOrder[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function addDiary() {
    if (!activity.trim() || !farm || !userId || saving) return;
    setSaving(true);
    setMessage("");
    const { error } = await supabase.from("farm_diary").insert({
      farm_id: farm.id,
      owner_id: userId,
      activity: activity.trim(),
    });
    if (error) {
      setMessage("খামারের ডায়েরি সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } else {
      setActivity("");
      setMessage("খামারের ডায়েরি সংরক্ষণ হয়েছে।");
      await load();
    }
    setSaving(false);
  }

  const totalStock = products.reduce((sum, product) => sum + Number(product.stock || 0), 0);
  const orderValue = orders
    .filter((order) => !["cancelled", "refunded"].includes(order.status))
    .reduce((sum, order) => sum + Number(order.total_amount || 0), 0);

  if (loading) return <div role="status" className="mt-8 rounded-3xl bg-white p-8 shadow-sm">কৃষক-তথ্য লোড হচ্ছে…</div>;
  if (!userId) return <div role="alert" className="mt-8 rounded-3xl bg-white p-8 shadow-sm">{message}</div>;

  return (
    <div className="mt-8">
      {message && <div role={loadFailed ? "alert" : "status"} className="mb-4 rounded-xl bg-[#eef5ed] p-4 text-sm font-semibold">{message}</div>}
      {loadFailed && <button type="button" onClick={() => void load()} className="mb-4 rounded-xl border border-[#17351f] px-4 py-2 text-sm font-bold">আবার চেষ্টা করুন</button>}

      <section aria-labelledby="farmer-quick-actions" className="mb-6 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><p className="text-xs font-extrabold tracking-wide text-emerald-700">আজকের কাজ</p><h2 id="farmer-quick-actions" className="mt-1 text-xl font-black text-[#17351f]">কী করতে চান?</h2></div>
          <Link href="/farms" className="text-xs font-bold text-emerald-800 underline underline-offset-4">সব খামার পরিচালনা করুন</Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { href: "/farms", icon: "🌱", label: "আমার খামার", hint: "জমি ও ফসল" },
            { href: "/sell-harvest", icon: "🧺", label: "ফসল বিক্রি", hint: "নতুন পোস্ট দিন" },
            { href: "/crop-disease", icon: "🔎", label: "রোগ শনাক্ত", hint: "ছবি দিয়ে দেখুন" },
            { href: "/marketplace", icon: "🛒", label: "কৃষি পণ্য", hint: "বীজ ও সার" },
            { href: "/weather", icon: "🌦️", label: "আবহাওয়া", hint: "কাজের আগে দেখুন" },
            { href: "/buyer-demands", icon: "📋", label: "ক্রেতার চাহিদা", hint: "বাজার খুঁজুন" },
          ].map((item) => <Link key={item.href} href={item.href} className="group flex min-h-[104px] flex-col rounded-2xl border border-slate-200 bg-[#f8fbf7] p-3 transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
            <span aria-hidden="true" className="text-xl">{item.icon}</span>
            <span className="mt-2 text-xs font-extrabold text-[#17351f] sm:text-sm">{item.label}</span>
            <span className="mt-1 text-[10px] leading-4 text-slate-500 sm:text-xs">{item.hint}</span>
          </Link>)}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card label="মোট পণ্য" value={products.length} />
        <Card label="মজুত (একক)" value={totalStock} />
        <Card label="মোট অর্ডার" value={orders.length} />
        <Card label="অর্ডারের মোট মূল্য*" value={orderValue} currency />
      </div>
      <p className="mt-2 text-xs text-[#647468]">* বাতিল ও রিফান্ড হওয়া অর্ডার বাদে অর্ডারের মোট মূল্য; এটি নিশ্চিত পেমেন্ট, কৃষকের পাওনা বা payout নয়।</p>

      <nav aria-label="কৃষক ড্যাশবোর্ড বিভাগ" className="mt-6 flex flex-wrap gap-2">
        {([["overview", "সারসংক্ষেপ"], ["products", "আমার পণ্য"], ["diary", "খামারের ডায়েরি"]] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === key ? "bg-[#17351f] text-white" : "bg-white"}`}>{label}</button>
        ))}
      </nav>

      {tab === "overview" && <>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">খামারের সারসংক্ষেপ</h2>
            <div className="mt-5 space-y-3 text-sm">
              <p className="rounded-xl bg-[#eef5ed] p-4"><b>খামার:</b> {farm?.name ?? "এখনো খামারের প্রোফাইল যোগ করা হয়নি"}</p>
              <p className="rounded-xl bg-[#eef5ed] p-4"><b>জেলা:</b> {farm?.district ?? "তথ্য দেওয়া হয়নি"}</p>
              <p className="rounded-xl bg-[#eef5ed] p-4"><b>সক্রিয় Marketplace তালিকা:</b> {products.filter((product) => product.status === "active").length}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/sell-harvest" className="rounded-xl bg-[#17351f] px-4 py-3 text-sm font-bold text-white">ফসল বিক্রি করুন</Link>
              <Link href="/dashboard/farmer/orders" className="rounded-xl border px-4 py-3 text-sm font-bold">আমার অর্ডার</Link>
              <Link href="/farms" className="rounded-xl border px-4 py-3 text-sm font-bold">খামার পরিচালনা</Link>
            </div>
          </section>
          <section className="rounded-3xl bg-[#17351f] p-6 text-white">
            <p className="text-xs uppercase tracking-wider text-white/60">AGRIVA Supply & Demand</p>
            <h2 className="mt-2 text-2xl font-black">আপনার ফসলের বাজার খুঁজুন</h2>
            <p className="mt-3 text-sm leading-6 text-white/80">ফসলের সরবরাহ প্রকাশ করুন, ক্রেতার চাহিদার সঙ্গে মিল খুঁজুন এবং প্রস্তাবের শর্ত যাচাই করে লেনদেন এগিয়ে নিন।</p>
            <Link href="/buyer-demands" className="mt-4 inline-flex rounded-xl bg-lime-300 px-4 py-3 text-sm font-bold text-[#17351f]">ক্রেতার চাহিদা দেখুন</Link>
          </section>
        </div>
        <FarmerDemandMatches productNames={products.filter((product) => product.status === "active").map((product) => product.name)} district={farm?.district ?? null} />
      </>}

      {tab === "products" && <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black">আপনার Marketplace পণ্য</h2>
          <Link href="/sell-harvest" className="rounded-xl bg-[#17351f] px-4 py-2 text-sm font-bold text-white">নতুন ফসলের পোস্ট</Link>
        </div>
        <div className="mt-5 space-y-3">
          {products.length ? products.map((product) => (
            <article key={product.id} className="flex flex-wrap justify-between gap-3 rounded-2xl border p-4">
              <div><b>{product.name}</b><p className="text-sm text-[#647468]">৳{Number(product.price).toFixed(2)} · মজুত {product.stock}</p></div>
              <span className="rounded-full bg-[#eef5ed] px-3 py-1 text-xs font-bold">{formatProductStatus(product.status)}</span>
            </article>
          )) : <p className="rounded-2xl bg-[#eef5ed] p-4 text-sm">কোনো Marketplace পণ্য পাওয়া যায়নি। কৃষকের ফসলের পোস্ট আলাদাভাবে Sell Harvest-এ পরিচালনা করুন।</p>}
        </div>
      </section>}

      {tab === "diary" && <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-black">খামারের ডায়েরি</h2>
        {!farm && <p className="mt-3 rounded-xl bg-amber-50 p-4 text-sm">ডায়েরি যোগ করার আগে <Link href="/farms" className="font-bold underline">খামারের প্রোফাইল তৈরি করুন</Link>।</p>}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input value={activity} onChange={(event) => setActivity(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void addDiary(); }}
            maxLength={1000} aria-label="খামারের কাজের বিবরণ" placeholder="যেমন: ধানের জমিতে সেচ দেওয়া হয়েছে" className="min-w-0 flex-1 rounded-xl border px-4 py-3" />
          <button type="button" disabled={saving || !farm || !activity.trim()} onClick={() => void addDiary()}
            className="rounded-xl bg-[#17351f] px-5 py-3 font-bold text-white disabled:opacity-50">{saving ? "সংরক্ষণ হচ্ছে…" : "যোগ করুন"}</button>
        </div>
        <div className="mt-5 space-y-3">
          {diary.length ? diary.map((entry) => <article key={entry.id} className="rounded-2xl border p-4"><b>{entry.activity}</b><p className="mt-1 text-xs text-[#647468]">{formatDiaryDate(entry.entry_date)}</p></article>)
            : <p className="rounded-2xl bg-[#eef5ed] p-4 text-sm text-[#647468]">এখনো কোনো ডায়েরি এন্ট্রি নেই।</p>}
        </div>
      </section>}
    </div>
  );
}

function Card({ label, value, currency = false }: { label: string; value: number; currency?: boolean }) {
  return <div className="rounded-3xl bg-white p-5 shadow-sm">
    <p className="text-sm text-[#647468]">{label}</p>
    <p className="mt-2 text-3xl font-black">{currency ? `৳${value.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : value.toLocaleString("bn-BD")}</p>
  </div>;
}


function formatProductStatus(status: string) {
  const labels: Record<string, string> = {
    active: "সক্রিয়",
    draft: "খসড়া",
    pending: "অপেক্ষমাণ",
    inactive: "নিষ্ক্রিয়",
    rejected: "অনুমোদিত হয়নি",
    archived: "সংরক্ষিত",
  };
  return labels[status.toLowerCase()] ?? status;
}

function formatDiaryDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}
