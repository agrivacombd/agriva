import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/authz";
import { AdminPage as AdminPageLayout } from "@/components/admin/ui/AdminPrimitives";

const dateTime = (value: string | null) => value
  ? new Date(value).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })
  : "—";

export default async function AdminOrderSmsPage() {
  await requireAdminPage("dashboard.read");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return <AdminPageLayout className="mx-auto w-full max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-black">Order SMS Queue</h1>
      <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Server-side Supabase service role configuration পাওয়া যায়নি। Queue status নিরাপদে লোড করা যাচ্ছে না।</p>
    </AdminPageLayout>;
  }

  const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const [pending, processing, sent, dead, recent] = await Promise.all([
    supabase.from("order_sms_outbox").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("order_sms_outbox").select("id", { count: "exact", head: true }).eq("status", "processing"),
    supabase.from("order_sms_outbox").select("id", { count: "exact", head: true }).eq("status", "sent"),
    supabase.from("order_sms_outbox").select("id", { count: "exact", head: true }).eq("status", "dead"),
    supabase.from("order_sms_outbox")
      .select("id,event_type,module,order_ids,display_order_id,total_amount,status,attempts,available_at,sent_at,last_error,created_at")
      .order("created_at", { ascending: false }).limit(100),
  ]);

  const unavailable = [pending.error, processing.error, sent.error, dead.error, recent.error].some(Boolean);
  return <AdminPageLayout className="mx-auto w-full max-w-[1600px] px-4 py-6 text-[#173b2d] sm:px-6 sm:py-8">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-xs font-black uppercase tracking-[.18em] text-amber-700">Messaging operations</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">Order SMS Queue</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Buyer ও সংশ্লিষ্ট Seller-এর transactional SMS queue, retry এবং dead-letter অবস্থা দেখুন। এখানে কোনো ফোন নম্বর বা ব্যক্তিগত contact তথ্য দেখানো হয় না।</p>
      </div>
      <Link href="/admin" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold">Admin Dashboard</Link>
    </div>

    {unavailable ? <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Outbox migration প্রয়োগ করা হয়নি অথবা queue পড়া যাচ্ছে না। Migration status ও server-side permission যাচাই করুন।</p> : <>
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Pending", pending.count ?? 0],
          ["Processing", processing.count ?? 0],
          ["Sent", sent.count ?? 0],
          ["Dead letter", dead.count ?? 0],
        ].map(([label, count]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-black tabular-nums">{count}</p>
        </div>)}
      </section>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr><th className="p-3">Type</th><th className="p-3">Module</th><th className="p-3">Order</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Attempts</th><th className="p-3">Next attempt</th><th className="p-3">Last error</th><th className="p-3">Created</th></tr>
          </thead>
          <tbody>
            {(recent.data ?? []).map((event) => <tr key={event.id} className="border-t border-slate-100 align-top">
              <td className="p-3 font-semibold">{event.event_type === "buyer_confirmation" ? "Buyer" : "Seller"}</td>
              <td className="p-3">{event.module === "plant_market" ? "Plant Market" : "Marketplace"}</td>
              <td className="p-3 font-mono text-xs">{String(event.display_order_id).slice(0, 12)}</td>
              <td className="p-3 tabular-nums">৳{Number(event.total_amount).toLocaleString("en-BD")}</td>
              <td className="p-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold">{event.status}</span></td>
              <td className="p-3 tabular-nums">{event.attempts}</td>
              <td className="p-3 text-xs">{event.status === "sent" ? dateTime(event.sent_at) : dateTime(event.available_at)}</td>
              <td className="max-w-48 p-3 text-xs text-slate-600">{event.last_error || "—"}</td>
              <td className="p-3 text-xs">{dateTime(event.created_at)}</td>
            </tr>)}
            {!recent.data?.length && <tr><td colSpan={9} className="p-8 text-center text-slate-500">এখনো কোনো Order SMS event নেই।</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">সর্বশেষ ১০০টি event দেখানো হচ্ছে। Provider-এর accepted response মানেই handset delivery নিশ্চিত নয়। Dead-letter retry বা provider delivery report আলাদা operational workflow।</p>
    </>}
  </AdminPageLayout>;
}
