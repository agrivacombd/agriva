"use client";

import OptimizedImage from "@/components/ui/OptimizedImage";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";

type Item = {
  id: string;
  product_id: string;
  quantity: number;
  plant_market_products: {
    name: string;
    slug: string;
    price: number | string;
    stock: number;
    unit: string;
    image_url: string | null;
    status: string;
  } | null;
};

const unitLabels: Record<string, string> = {
  piece: "পিস", pcs: "পিস", kg: "কেজি", g: "গ্রাম",
  pack: "প্যাকেট", bag: "বস্তা", liter: "লিটার",
};

export default function PlantMarketCartClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyItem, setBusyItem] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/plant-market/cart", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "কার্ট লোড করা যায়নি।");
      setItems(data.items || []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Cart load failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function updateQuantity(item: Item, quantity: number) {
    if (busyItem || quantity < 1 || quantity > Math.min(Number(item.plant_market_products?.stock || 0), 100)) return;
    setBusyItem(item.id);
    setMessage("");
    try {
      const response = await fetch("/api/plant-market/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, quantity }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "পরিমাণ আপডেট করা যায়নি।");
      setItems(current => current.map(row => row.id === item.id ? { ...row, quantity } : row));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "পরিমাণ আপডেট করা যায়নি।");
      await load();
    } finally {
      setBusyItem(null);
    }
  }

  async function remove(itemId: string) {
    if (busyItem) return;
    setBusyItem(itemId);
    setMessage("");
    try {
      const response = await fetch("/api/plant-market/cart?itemId=" + encodeURIComponent(itemId), { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "পণ্যটি সরানো যায়নি।");
      setItems(current => current.filter(item => item.id !== itemId));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Item সরানো যায়নি");
    } finally {
      setBusyItem(null);
    }
  }

  const total = items.reduce((sum, item) => sum + Number(item.plant_market_products?.price || 0) * item.quantity, 0);
  const valid = items.every(item => item.plant_market_products?.status === "active" && item.quantity <= Number(item.plant_market_products?.stock || 0));

  if (loading) return <p className="rounded-2xl border border-[#e1e9e2] bg-[#fffefa] p-6 text-[#5b6d63]">গাছের বাজারের কার্ট লোড হচ্ছে…</p>;

  return (
    <section className="space-y-4" aria-label="গাছের বাজারের কার্ট">
      {message && <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">{message}</p>}
      {items.length ? (
        <>
          {items.map(item => {
            const product = item.plant_market_products;
            if (!product) return null;
            const stock = Number(product.stock || 0);
            const unit = unitLabels[String(product.unit || "piece").toLowerCase()] || product.unit || "পিস";
            const itemBusy = busyItem === item.id;
            const unavailable = product.status !== "active" || item.quantity > stock || stock < 1;

            return (
              <article key={item.id} className="grid gap-4 rounded-[1.4rem] border border-[#e1e9e2] bg-[#fffefa] p-4 shadow-[0_8px_24px_rgba(23,54,41,.045)] sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  {product.image_url
                    ? <OptimizedImage src={product.image_url} alt={product.name} className="h-20 w-20 shrink-0 rounded-xl bg-[#f0f2e9] object-contain sm:h-24 sm:w-24" />
                    : <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-[#f0f1e6] text-3xl">🪴</div>}
                  <div className="min-w-0">
                    <Link href={"/plant-market/" + encodeURIComponent(product.slug)} className="line-clamp-2 font-bold text-[#173629] underline underline-offset-4">{product.name}</Link>
                    <p className="mt-1 text-sm text-slate-600">৳{Number(product.price).toLocaleString("bn-BD")} / {unit}</p>
                    <p className={unavailable ? "mt-1 text-xs font-bold text-red-700" : "mt-1 text-xs font-semibold text-emerald-800"}>
                      {unavailable ? "এই পণ্যটি অর্ডারযোগ্য নয় — স্টক/পণ্যের অবস্থা যাচাই করুন অথবা কার্ট থেকে সরান।" : `স্টকে আছে · ${stock.toLocaleString("bn-BD")} ${unit}`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <div className="inline-flex h-10 items-center overflow-hidden rounded-xl border border-[#d9e2d5]" role="group" aria-label={product.name + " পরিমাণ"}>
                    <button type="button" aria-label="একটি কমান" disabled={itemBusy || item.quantity <= 1 || unavailable} onClick={() => void updateQuantity(item, item.quantity - 1)} className="grid h-10 w-10 place-items-center text-[#315d43] disabled:opacity-35"><Minus size={16}/></button>
                    <output aria-live="polite" className="min-w-9 text-center text-sm font-extrabold">{item.quantity}</output>
                    <button type="button" aria-label="একটি বাড়ান" disabled={itemBusy || item.quantity >= Math.min(stock, 100) || unavailable} onClick={() => void updateQuantity(item, item.quantity + 1)} className="grid h-10 w-10 place-items-center text-[#315d43] disabled:opacity-35"><Plus size={16}/></button>
                  </div>
                  <strong className="min-w-24 text-right text-base text-[#263b2e]">৳{(Number(product.price) * item.quantity).toLocaleString("bn-BD")}</strong>
                  <button type="button" onClick={() => void remove(item.id)} disabled={itemBusy} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
                    <Trash2 size={15}/> সরান
                  </button>
                </div>
              </article>
            );
          })}

          <div className="plant-market-cart-panel rounded-[1.4rem] border border-[#e1e9e2] bg-[#fffefa] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-lg font-semibold text-[#173629]">পণ্যের মোট</p>
              <p className="text-2xl font-semibold text-[#0b6b4f]">৳{total.toLocaleString("bn-BD")}</p>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">ডেলিভারি চার্জ ও চূড়ান্ত মূল্য অর্ডার নিশ্চিতকরণের পাতায় দেখানো হবে। একাধিক বিক্রেতা থাকলে তাঁদের জন্য আলাদা অর্ডার তৈরি হতে পারে।</p>
            {valid
              ? <div className="mt-4 flex flex-wrap gap-3">
                  <Link href="/plant-market/checkout" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#0b6b4f] px-6 py-3 font-bold text-white transition hover:bg-[#064b39]">অর্ডার সম্পন্ন করুন</Link>
                  <Link href="/plant-market" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#cbd8cb] px-5 py-3 font-bold text-[#315d43] transition hover:bg-[#eef3eb]">আরও গাছ দেখুন</Link>
                </div>
              : <p className="mt-4 text-sm font-bold text-red-700">অর্ডার নিশ্চিত করার আগে স্টক শেষ বা অকার্যকর পণ্য সরান।</p>}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#d9e2d5] bg-[#fffefa] p-8 text-center">
          <p className="font-bold text-[#263b2e]">আপনার গাছের বাজারের কার্ট এখনো খালি।</p>
          <Link href="/plant-market" className="mt-3 inline-flex min-h-11 items-center font-bold text-[#0b6b4f] underline underline-offset-4">গাছ ও পণ্য দেখুন</Link>
        </div>
      )}
      {items.length > 0 && valid && (
        <div className="plant-market-mobile-action md:hidden" aria-label="কার্ট থেকে অর্ডার">
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold text-[#68776a]">পণ্যের মোট</span>
            <strong className="block truncate text-base text-[#0b6b4f]">৳{total.toLocaleString("bn-BD")}</strong>
          </div>
          <Link href="/plant-market/checkout" className="plant-market-mobile-action__primary">অর্ডার করুন</Link>
        </div>
      )}
    </section>
  );
}
