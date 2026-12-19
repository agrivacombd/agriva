import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkModuleAccess, findMarketplaceOrganizationWithAccess } from "@/lib/authz/module-access";

export const metadata = { title: "বিক্রেতা ড্যাশবোর্ড | AGRIVA", robots: { index: false, follow: false } };

const orderStatusLabels: Record<string, string> = {
  pending: "অপেক্ষমাণ",
  confirmed: "নিশ্চিত",
  processing: "প্রক্রিয়াধীন",
  shipped: "পাঠানো হয়েছে",
  delivered: "ডেলিভারি সম্পন্ন",
  completed: "সম্পন্ন",
  cancelled: "বাতিল",
  refunded: "ফেরত দেওয়া হয়েছে",
};

export default async function SellerDashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/seller/dashboard");
  const access = await findMarketplaceOrganizationWithAccess("read");
  if (!access.allowed) redirect("/account/verification?module=marketplace");
  const orderAccess = await checkModuleAccess("marketplace", "manage_orders", { type: "organization", id: access.organizationId });
  if (!orderAccess.allowed) redirect("/account/verification?module=marketplace");

  const [{ count: productsCount }, { data: orders, error: ordersError }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("farmer_id", user.id).eq("marketplace_channel", "marketplace"),
    supabase.from("marketplace_orders").select("id,status,total_amount,created_at,products(name)").eq("farmer_id", user.id).order("created_at", { ascending: false }).limit(5),
  ]);
  const rows = orders ?? [];
  const pendingCount = rows.filter((order) => ["processing", "shipped"].includes(order.status)).length;
  const deliveredCount = rows.filter((order) => ["delivered", "completed"].includes(order.status)).length;
  const money = rows.reduce((sum, order) => sum + Number(order.total_amount || 0), 0);

  return <main className="min-h-screen bg-[#f5f8f1] px-4 py-8 text-[#17351f] sm:px-6">
    <div className="mx-auto max-w-6xl">
      <header className="rounded-3xl bg-[#123b27] p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-100">AGRIVA · বিক্রেতা কেন্দ্র</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">আপনার ব্যবসার ড্যাশবোর্ড</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/80">পণ্য, ক্রেতার অর্ডার এবং বিক্রির অগ্রগতি এক জায়গা থেকে দেখুন।</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/seller/products/new" className="inline-flex min-h-11 items-center rounded-xl bg-lime-300 px-5 py-3 text-sm font-extrabold text-[#17351f]">+ নতুন পণ্য যোগ করুন</Link>
          <Link href="/seller/orders" className="inline-flex min-h-11 items-center rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white">সব অর্ডার দেখুন</Link>
        </div>
      </header>
      <section aria-label="ব্যবসার সারসংক্ষেপ" className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[[ "মোট পণ্য", productsCount ?? 0 ],[ "সাম্প্রতিক ৫ অর্ডারে প্রক্রিয়াধীন", pendingCount ],[ "সাম্প্রতিক ৫ অর্ডারে ডেলিভারি সম্পন্ন", deliveredCount ],[ "সাম্প্রতিক ৫ অর্ডারের মোট মূল্য", "৳" + money.toLocaleString("bn-BD") ]].map(([label,value]) => <article key={label} className="rounded-2xl border border-emerald-950/5 bg-white p-4 shadow-sm sm:p-5"><p className="text-xs font-bold text-[#647468] sm:text-sm">{label}</p><p className="mt-2 text-2xl font-black sm:text-3xl">{value}</p></article>)}
      </section>
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <Link href="/seller/products" className="rounded-2xl border border-emerald-950/5 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span className="text-2xl" aria-hidden="true">📦</span><h2 className="mt-3 font-black">আমার পণ্য</h2><p className="mt-1 text-sm text-[#647468]">পণ্যের তালিকা ও প্রকাশের অবস্থা পরিচালনা করুন</p><span className="mt-4 inline-block text-sm font-bold text-emerald-800">পণ্য দেখুন →</span></Link>
        <Link href="/seller/orders" className="rounded-2xl border border-emerald-950/5 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span className="text-2xl" aria-hidden="true">🧾</span><h2 className="mt-3 font-black">অর্ডার ম্যানেজমেন্ট</h2><p className="mt-1 text-sm text-[#647468]">ক্রেতার তথ্য ও অর্ডার ডেলিভারির ধাপ দেখুন</p><span className="mt-4 inline-block text-sm font-bold text-emerald-800">অর্ডার দেখুন →</span></Link>
        <Link href="/marketplace" className="rounded-2xl border border-emerald-950/5 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span className="text-2xl" aria-hidden="true">🛍️</span><h2 className="mt-3 font-black">মার্কেটপ্লেস</h2><p className="mt-1 text-sm text-[#647468]">ক্রেতার কাছে প্রকাশিত পণ্য দেখুন</p><span className="mt-4 inline-block text-sm font-bold text-emerald-800">মার্কেটপ্লেস খুলুন →</span></Link>
      </section>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">সাম্প্রতিক অর্ডার</h2><p className="mt-1 text-sm text-[#647468]">সর্বশেষ পাঁচটি অর্ডারের সারসংক্ষেপ</p></div><Link href="/seller/orders" className="text-sm font-bold text-emerald-800 underline">সব অর্ডার</Link></div>
        {ordersError ? <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm">অর্ডারের সারসংক্ষেপ লোড করা যায়নি।</p> : rows.length ? <div className="mt-4 divide-y divide-[#edf1ea]">{rows.map((order) => { const product = Array.isArray(order.products) ? order.products[0] : order.products; return <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-bold">{product?.name ?? "Marketplace পণ্য"}</p><p className="mt-1 text-xs text-[#647468]">#{order.id.slice(0,8)} · {new Date(order.created_at).toLocaleDateString("bn-BD",{timeZone:"Asia/Dhaka"})}</p></div><div className="text-right"><p className="font-black">৳{Number(order.total_amount).toLocaleString("bn-BD")}</p><p className="mt-1 text-xs font-bold text-emerald-800">{orderStatusLabels[order.status] ?? order.status}</p></div></div>})}</div> : <div className="mt-4 rounded-xl border border-dashed p-6 text-center"><p className="font-bold">এখনো কোনো অর্ডার নেই</p><p className="mt-1 text-sm text-[#647468]">পণ্য প্রকাশ হলে ক্রেতার অর্ডার এখানে দেখা যাবে।</p><Link href="/seller/products/new" className="mt-4 inline-flex rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white">পণ্য যোগ করুন</Link></div>}
      </section>
      <p className="mt-4 text-xs leading-5 text-[#718074]">সারসংক্ষেপে সর্বশেষ পাঁচটি অর্ডার দেখানো হয়েছে; পূর্ণ ও হালনাগাদ তালিকার জন্য অর্ডার ম্যানেজমেন্ট খুলুন। এখানে দেখানো অর্ডার মূল্য নিশ্চিত পেমেন্ট বা বিক্রেতার পাওনা/পেআউট নয়।</p>
    </div>
  </main>;
}
