import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Trade Documents | AGRIVA",
  robots: { index: false, follow: false },
};

const labels: Record<string, string> = {
  purchase_order: "Purchase Order",
  invoice: "Digital Invoice",
};

const money = (value: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(value);

export default async function TradeDocumentsPage() {
  const db = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect("/login?next=%2Faccount%2Fdocuments");

  // RLS returns only documents where this user is the buyer, seller, or an admin.
  const { data: documents, error } = await db
    .from("trade_documents")
    .select("id,document_number,document_type,source_type,total_amount,currency,payment_status,issued_at")
    .order("issued_at", { ascending: false })
    .limit(100);

  return (
    <main className="min-h-screen bg-[#f7f9f5] px-4 py-10 text-[#17351f]">
      <div className="mx-auto max-w-5xl">
        <Link href="/orders" className="text-sm font-bold text-emerald-800 underline">← My Orders</Link>
        <header className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">AGRIVA · Trade Management</p>
            <h1 className="mt-2 text-3xl font-black">আমার Invoice ও Purchase Order</h1>
            <p className="mt-2 text-sm text-slate-600">আপনার Buyer ও Seller transaction-এর issued documents এখানে থাকবে।</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold">{documents?.length ?? 0} documents</span>
        </header>

        {error ? (
          <p role="alert" className="mt-7 rounded-xl bg-amber-50 p-5 text-sm">ডকুমেন্ট লোড করা যায়নি। Database migration ও access policy যাচাই করুন।</p>
        ) : documents?.length ? (
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {documents.map((doc) => (
              <article key={doc.id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{labels[doc.document_type] ?? doc.document_type}</p>
                    <h2 className="mt-1 break-all text-base font-black">{doc.document_number}</h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold">Issue-time: {doc.payment_status}</span>
                </div>
                <p className="mt-4 text-2xl font-black">{money(Number(doc.total_amount))}</p>
                <p className="mt-1 text-xs text-slate-500">{new Date(doc.issued_at).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" })} · {doc.source_type.replaceAll("_", " ")}</p>
                <Link href={`/account/documents/${doc.id}`} className="mt-5 inline-flex rounded-xl border border-emerald-800 px-4 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-50">ডকুমেন্ট দেখুন</Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border border-dashed border-emerald-200 bg-white p-8 text-center">
            <h2 className="font-bold">এখনো কোনো Invoice বা Purchase Order তৈরি হয়নি</h2>
            <p className="mt-2 text-sm text-slate-600">Marketplace order অথবা Buyer-accepted Custom Order quotation হলে ডকুমেন্ট এখানে দেখা যাবে।</p>
            <Link href="/marketplace" className="mt-4 inline-flex font-bold text-emerald-800 underline">Marketplace দেখুন</Link>
          </div>
        )}
      </div>
    </main>
  );
}
