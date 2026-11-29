import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PrintDocumentButton from "@/components/trade-documents/PrintDocumentButton";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Trade Document | AGRIVA",
  robots: { index: false, follow: false },
};

type Snapshot = {
  buyer?: Record<string, unknown>;
  seller?: Record<string, unknown>;
  items?: Array<Record<string, unknown>>;
  amounts?: Record<string, unknown>;
  payment?: Record<string, unknown>;
  delivery_area?: Record<string, unknown>;
  quotation?: Record<string, unknown>;
  terms?: Record<string, unknown>;
};

const value = (input: unknown) =>
  typeof input === "string" || typeof input === "number" ? String(input) : "";

const money = (input: unknown) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(Number(input ?? 0));

export default async function TradeDocumentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) redirect(`/login?next=${encodeURIComponent(`/account/documents/${id}`)}`);

  const { data: document, error } = await db
    .from("trade_documents")
    .select("id,document_number,document_type,source_type,total_amount,subtotal,shipping_fee,extra_fee,discount_amount,tax_amount,currency,payment_method,payment_status,snapshot,issued_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !document) notFound();

  const snapshot = (document.snapshot ?? {}) as Snapshot;
  const buyer = snapshot.buyer ?? {};
  const seller = snapshot.seller ?? {};
  const amounts = snapshot.amounts ?? {};
  const items = Array.isArray(snapshot.items) ? snapshot.items : [];
  const buyerAddress = buyer.address && typeof buyer.address === "object"
    ? Object.values(buyer.address as Record<string, unknown>).map(value).filter(Boolean).join(", ")
    : "";
  const quotationDetails = value(snapshot.quotation?.details);
  const isInvoice = document.document_type === "invoice";

  return (
    <main className="min-h-screen bg-[#f7f9f5] px-4 py-8 text-[#17351f]">
      <div className="mx-auto max-w-4xl">
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
          <Link href="/account/documents" className="text-sm font-bold text-emerald-800 underline">← সব ডকুমেন্ট</Link>
          <PrintDocumentButton />
        </div>

        <article className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-9 print:mt-0 print:border-0 print:p-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <p className="text-sm font-black tracking-[.18em] text-emerald-800">AGRIVA</p>
              <h1 className="mt-2 text-2xl font-black sm:text-3xl">{isInvoice ? "DIGITAL INVOICE" : "PURCHASE ORDER"}</h1>
              <p className="mt-2 break-all text-sm font-semibold">{document.document_number}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-bold">{new Date(document.issued_at).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })}</p>
              <p className="mt-1 text-slate-500">Currency: {document.currency}</p>
              <p className="mt-1 capitalize text-slate-600">Payment status at issue: {document.payment_status}</p>
            </div>
          </header>

          <section className="grid gap-5 border-b border-slate-200 py-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Buyer</p>
              <h2 className="mt-2 font-bold">{value(buyer.name) || "Buyer"}</h2>
              {value(buyer.business_name) && <p className="text-sm">{value(buyer.business_name)}</p>}
              {value(buyer.phone) && <p className="text-sm">{value(buyer.phone)}</p>}
              {buyerAddress && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{buyerAddress}</p>}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Seller</p>
              <h2 className="mt-2 font-bold">{value(seller.name) || "Seller"}</h2>
              {value(seller.business_name) && <p className="text-sm">{value(seller.business_name)}</p>}
              {value(seller.address) && <p className="text-sm text-slate-600">{value(seller.address)}</p>}
              {value(seller.district) && <p className="text-sm text-slate-600">{value(seller.district)}</p>}
            </div>
          </section>

          {snapshot.delivery_area && (
            <p className="border-b border-slate-200 py-4 text-sm">
              <strong>Delivery area:</strong> {[value(snapshot.delivery_area.upazila), value(snapshot.delivery_area.district)].filter(Boolean).join(", ")}
            </p>
          )}

          <section className="py-6">
            <h2 className="mb-3 font-bold">Order Items</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead><tr className="border-y border-slate-200 text-left"><th className="py-3 pr-3">Description</th><th className="py-3 pr-3">Qty</th><th className="py-3 pr-3">Unit price</th><th className="py-3 text-right">Line total</th></tr></thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={index} className="border-b border-slate-100 align-top">
                      <td className="py-3 pr-3"><p className="font-semibold">{value(item.name)}</p>{value(item.specification) && <p className="mt-1 text-xs text-slate-500">{value(item.specification)}</p>}</td>
                      <td className="py-3 pr-3">{value(item.quantity)} {value(item.unit)}</td>
                      <td className="py-3 pr-3">{money(item.unit_price)}</td>
                      <td className="py-3 text-right">{money(item.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="ml-auto max-w-sm border-t border-slate-200 pt-4 text-sm">
            <div className="flex justify-between py-1"><span>Subtotal</span><strong>{money(amounts.subtotal ?? document.subtotal)}</strong></div>
            <div className="flex justify-between py-1"><span>Delivery / Shipping</span><strong>{money(amounts.shipping_fee ?? document.shipping_fee)}</strong></div>
            <div className="flex justify-between py-1"><span>Other fees</span><strong>{money(amounts.extra_fee ?? document.extra_fee)}</strong></div>
            <div className="flex justify-between py-1"><span>Discount</span><strong>−{money(amounts.discount ?? document.discount_amount)}</strong></div>
            <div className="flex justify-between py-1"><span>Tax</span><strong>{money(amounts.tax ?? document.tax_amount)}</strong></div>
            <div className="mt-3 flex justify-between border-t border-slate-300 pt-3 text-lg"><span className="font-black">Total</span><strong>{money(amounts.total ?? document.total_amount)}</strong></div>
          </section>

          <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
            <p>Payment method: {value(snapshot.payment?.method) || document.payment_method}</p>
            {value(snapshot.quotation?.lead_days) && <p className="mt-1">Estimated lead time: {value(snapshot.quotation?.lead_days)} days</p>}
            {quotationDetails && <p className="mt-1 whitespace-pre-line">{quotationDetails}</p>}
            <p className="mt-3">This document reflects the agreed order snapshot recorded by AGRIVA. It does not add tax or represent a tax invoice unless applicable tax details are separately verified and included.</p>
          </footer>
        </article>
      </div>
    </main>
  );
}
