"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { trackAnalyticsEvent } from "@/lib/analytics";

export default function PlantMarketAddToCart({
  productId, stock = 0, price, unit, disabled = false,
}: {
  productId: string;
  stock?: number;
  price: number;
  unit: string;
  disabled?: boolean;
}) {
  const available = Math.max(0, Math.floor(Number(stock) || 0));
  const [quantity,setQuantity] = useState(1);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [needsLogin,setNeedsLogin] = useState(false);
  const [pendingBuyNow,setPendingBuyNow] = useState(false);
  const [pendingLoginQuantity,setPendingLoginQuantity] = useState(1);
  const resumedIntentRef = useRef(false);
  const router = useRouter();

  const add = useCallback(async (buyNow = false, requestedQuantity = quantity) => {
    if (busy || disabled || available < 1) return;
    if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity < 1 || requestedQuantity > Math.min(available,100)) {
      setMessage("স্টক অনুযায়ী সঠিক পরিমাণ নির্বাচন করুন।");
      return;
    }
    setBusy(true);setMessage("");setNeedsLogin(false);
    try {
      const response = await fetch("/api/plant-market/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: requestedQuantity }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setPendingBuyNow(buyNow);
        setPendingLoginQuantity(requestedQuantity);
        setNeedsLogin(true);setMessage("কার্ট ও Checkout ব্যবহার করতে লগইন করুন।");return;
      }
      if (!response.ok) {
        setMessage(typeof data.error === "string" ? data.error : "স্টক যাচাই করে আবার চেষ্টা করুন।");return;
      }
      trackAnalyticsEvent("add_to_cart", { item_id: productId, quantity: requestedQuantity, item_category: "plant_market" });
      if (buyNow) {
        // Checkout deliberately shows the full existing cart and its total.
        router.push("/plant-market/checkout");
      } else {
        setMessage(`${requestedQuantity}টি পণ্য কার্টে যোগ হয়েছে।`);
        router.refresh();
      }
    } catch {
      setMessage("সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {setBusy(false);}
  }, [busy, disabled, available, productId, quantity, router]);

  useEffect(() => {
    if (resumedIntentRef.current) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("intent") !== "plant-cart-add") return;
    resumedIntentRef.current = true;
    const rawQuantity = url.searchParams.get("quantity");
    const requestedQuantity = rawQuantity && /^\d{1,3}$/.test(rawQuantity) ? Number(rawQuantity) : 0;
    const buyNow = url.searchParams.get("buyNow") === "1";
    url.searchParams.delete("intent");
    url.searchParams.delete("quantity");
    url.searchParams.delete("buyNow");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity < 1 || requestedQuantity > Math.min(available,100)) {
      setMessage("আগের নির্বাচিত পরিমাণটি এখন স্টকে নেই। নতুন পরিমাণ বেছে নিন।");
      return;
    }
    setQuantity(requestedQuantity);
    void add(buyNow, requestedQuantity);
  }, [add, available]);

  const loginReturnPath = typeof window === "undefined" ? "/plant-market" : (() => {
    const url = new URL(window.location.href);
    url.searchParams.set("intent", "plant-cart-add");
    url.searchParams.set("quantity", String(pendingLoginQuantity));
    url.searchParams.set("buyNow", pendingBuyNow ? "1" : "0");
    return url.pathname + url.search + url.hash;
  })();

  return <>
  <section className="mt-6 space-y-3" aria-label="পণ্য কেনার অপশন">
    {available > 0 && !disabled && <div className="flex items-center gap-3">
      <span className="text-sm font-bold text-slate-700">পরিমাণ</span>
      <div className="flex items-center overflow-hidden rounded-xl border border-emerald-200" role="group" aria-label="পণ্যের পরিমাণ">
        <button type="button" aria-label="একটি কমান" disabled={busy || quantity <= 1} onClick={()=>setQuantity(v=>Math.max(1,v-1))} className="plant-market-quantity-button grid h-11 w-11 place-items-center disabled:opacity-40"><Minus size={17}/></button>
        <output aria-live="polite" className="min-w-12 text-center font-extrabold">{quantity}</output>
        <button type="button" aria-label="একটি বাড়ান" disabled={busy || quantity >= Math.min(available,100)} onClick={()=>setQuantity(v=>Math.min(available,100,v+1))} className="grid h-11 w-11 place-items-center disabled:opacity-40"><Plus size={17}/></button>
      </div>
      <span className="text-xs text-slate-500">সর্বোচ্চ {Math.min(available,100)}টি</span>
    </div>}
    <div className="grid gap-3 sm:grid-cols-2">
      <button type="button" onClick={()=>void add(false)} disabled={busy || disabled || !available} className="plant-market-purchase-button plant-market-purchase-button--secondary flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-emerald-900 px-5 py-3 font-extrabold text-emerald-950 transition hover:bg-emerald-50 disabled:opacity-50">
        <ShoppingCart size={18}/>{disabled || !available ? "স্টক শেষ" : busy ? "যোগ হচ্ছে…" : "কার্টে যোগ করুন"}
      </button>
      <button type="button" onClick={()=>void add(true)} disabled={busy || disabled || !available} className="plant-market-purchase-button plant-market-purchase-button--primary flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 py-3 font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-50">
        <Zap size={18}/>{disabled || !available ? "স্টক শেষ" : busy ? "প্রসেস হচ্ছে…" : "এখনই কিনুন"}
      </button>
    </div>
    <p className="text-xs leading-5 text-slate-500">এখনই কিনুন চাপলে পণ্যটি কার্টে যোগ হয়ে অর্ডার নিশ্চিত করার পাতায় যাবে। আগে থেকে কার্টে থাকা পণ্যও অর্ডারের সারাংশে দেখা যাবে।</p>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Link href="/plant-market/cart" className="text-sm font-bold text-emerald-800 underline underline-offset-4">কার্ট দেখুন</Link>
      <span className="text-xs text-slate-500">ক্যাশ অন ডেলিভারি · স্টক যাচাই সাপেক্ষে</span>
    </div>
    {message && <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">
      <span>{message}</span>
      {needsLogin && <Link href={"/login?next=" + encodeURIComponent(loginReturnPath)} className="plant-market-login-button rounded-lg bg-emerald-900 px-4 py-2 text-xs font-bold text-white">লগইন করুন</Link>}
    </div>}
  </section>
    <div className="plant-market-sticky-buy md:hidden" aria-label="দ্রুত কেনাকাটা">
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-[#657365]">বর্তমান মূল্য</p>
        <p className="truncate text-base font-black text-[#244b35]">৳{Number(price).toLocaleString("bn-BD")} <span className="text-[10px] font-semibold text-[#657365]">/ {unit}</span></p>
      </div>
      <div className="plant-market-sticky-buy__actions">
        <button type="button" onClick={()=>void add(false)} disabled={busy || disabled || !available} className="plant-market-sticky-buy__button plant-market-sticky-buy__button--secondary" aria-label="কার্টে যোগ করুন" title="কার্টে যোগ করুন">{busy ? "অপেক্ষা…" : "কার্টে যোগ"}</button>
        <button type="button" onClick={()=>void add(true)} disabled={busy || disabled || !available} className="plant-market-sticky-buy__button" aria-label="এখনই কিনুন" title="এখনই কিনুন">{busy ? "অপেক্ষা…" : "এখনই কিনুন"}</button>
      </div>
    </div>
  </>;
}
