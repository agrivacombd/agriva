"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { getVerifiedAuthPhone } from "@/lib/auth/verified-phone";
import { trackAnalyticsEvent } from "@/lib/analytics";

type Item = {
  product_id: string;
  quantity: number;
  plant_market_products: { name: string; price: number | string; status: string } | null;
};

type CheckoutForm = {
  fullName: string; phone: string; division: string; district: string; upazila: string;
  unionOrArea: string; villageRoadHouse: string; landmark: string; postalCode: string;
  deliveryInstructions: string;
};

const initialForm: CheckoutForm = {
  fullName: "", phone: "", division: "", district: "", upazila: "",
  unionOrArea: "", villageRoadHouse: "", landmark: "", postalCode: "", deliveryInstructions: "",
};

export default function PlantMarketCheckoutClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState<CheckoutForm>(initialForm);
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [phoneVerificationRequired, setPhoneVerificationRequired] = useState(false);
  const router = useRouter();
  const keyRef = useRef("");

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    void supabase.auth.getUser().then(({ data: { user } }) => {
      if (!active) return;
      const phone = getVerifiedAuthPhone(user);
      if (phone) {
        setVerifiedPhone(phone);
        setForm((current) => ({ ...current, phone }));
      }
    }).catch(() => undefined);
    void fetch("/api/plant-market/cart", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Cart load failed");
        if (active) setItems(data.items || []);
      })
      .catch((error) => {
        if (active) setMessage(error instanceof Error ? error.message : "Cart load failed");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const subtotal = items.reduce((sum, item) => sum + Number(item.plant_market_products?.price || 0) * item.quantity, 0);

  function field(key: keyof CheckoutForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !items.length || items.some((item) => item.plant_market_products?.status !== "active")) return;
    if (!verifiedPhone) {
      setPhoneVerificationRequired(true);
      setMessage("Order নিশ্চিত করতে আগে Account Phone OTP দিয়ে Verify করুন।");
      return;
    }
    if (form.phone !== verifiedPhone) {
      setPhoneVerificationRequired(true);
      setMessage("ডেলিভারি নম্বরটি Verified Account নম্বরের সঙ্গে মিলছে না। Account Information থেকে নম্বর পরিবর্তন করে Verify করুন।");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      if (!keyRef.current) keyRef.current = crypto.randomUUID();
      const response = await fetch("/api/plant-market/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: keyRef.current, shippingAddress: form }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 428 || data.code === "PHONE_MISMATCH") setPhoneVerificationRequired(true);
        throw new Error(data.error || "Checkout failed");
      }
      setTotal(Number(data.total));
      trackAnalyticsEvent("purchase", {
        transaction_id: String(data.checkoutId || ""),
        value: Number(data.total),
        currency: "BDT",
        items: items.flatMap((item) => item.plant_market_products ? [{
          item_id: item.product_id,
          item_name: item.plant_market_products.name,
          price: Number(item.plant_market_products.price),
          quantity: item.quantity,
          item_category: "plant_market",
        }] : []),
      });
      keyRef.current = "";
      setConfirmed(true);
      setItems([]);
      setMessage("Plant Market অর্ডার নিশ্চিত হয়েছে।");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Checkout ব্যর্থ হয়েছে।");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="rounded-2xl bg-white p-6">Checkout লোড হচ্ছে…</p>;

  const input = "mt-1 w-full rounded-xl border border-slate-200 px-4 py-3";

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <section className="rounded-2xl bg-white p-5 sm:p-7">
        {confirmed ? (
          <div>
            <h2 className="text-xl font-black">অর্ডার নিশ্চিত হয়েছে</h2>
            <p className="mt-2">মোট ৳{total.toLocaleString("bn-BD")} · Cash on Delivery</p>
            <button onClick={() => router.push("/plant-market/orders")} className="mt-5 rounded-xl bg-emerald-900 px-5 py-3 font-bold text-white">আমার Plant Market Orders</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <h2 className="text-xl font-black">ডেলিভারি তথ্য</h2>
            {([
              ["fullName", "সম্পূর্ণ নাম"], ["phone", "মোবাইল নম্বর"], ["division", "বিভাগ"],
              ["district", "জেলা"], ["upazila", "উপজেলা"], ["unionOrArea", "ইউনিয়ন / এলাকা"],
              ["villageRoadHouse", "বাড়ি / রাস্তা / গ্রাম"], ["landmark", "নিকটস্থ পরিচিত স্থান (ঐচ্ছিক)"],
              ["postalCode", "পোস্ট কোড (ঐচ্ছিক)"], ["deliveryInstructions", "ডেলিভারি নির্দেশনা (ঐচ্ছিক)"],
            ] as const).map(([key, label]) => (
              <label key={key} className="block text-sm font-bold">
                {label}
                <input className={input} required={!["landmark", "postalCode", "deliveryInstructions"].includes(key)}
                  value={form[key]} readOnly={key === "phone" && Boolean(verifiedPhone)}
                  onChange={(event) => field(key, event.target.value)} maxLength={key === "villageRoadHouse" ? 200 : 160}/>
              </label>
            ))}
            {!verifiedPhone ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
                অর্ডার Confirmation SMS পেতে মোবাইল নম্বর Verify করুন।
                <Link href="/account/phone?next=%2Fplant-market%2Fcheckout" className="ml-1 font-black underline">এখন Verify করুন</Link>
              </div>
            ) : (
              <p className="text-xs text-emerald-800">
                Verified নম্বর: {verifiedPhone} · <Link href="/account/phone?next=%2Fplant-market%2Fcheckout" className="font-bold underline">নম্বর পরিবর্তন</Link>
              </p>
            )}
            <button disabled={busy || !verifiedPhone || !items.length || items.some((item) => item.plant_market_products?.status !== "active")}
              className="w-full rounded-xl bg-emerald-900 px-5 py-3 font-extrabold text-white disabled:opacity-50">
              {busy ? "অর্ডার হচ্ছে…" : "Cash on Delivery-তে অর্ডার নিশ্চিত করুন"}
            </button>
          </form>
        )}
        {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm">{message}</p>}
        {phoneVerificationRequired && <Link href="/account/phone?next=%2Fplant-market%2Fcheckout" className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-bold text-white">মোবাইল নম্বর Verify করুন</Link>}
      </section>
      <aside className="h-fit rounded-2xl bg-white p-5">
        <h2 className="font-black">Plant Market Order Summary</h2>
        {items.map((item, index) => (
          <p key={index} className="mt-2 flex justify-between gap-2 text-sm">
            <span>{item.plant_market_products?.name} × {item.quantity}</span>
            <span>৳{(Number(item.plant_market_products?.price || 0) * item.quantity).toLocaleString("bn-BD")}</span>
          </p>
        ))}
        <p className="mt-4 border-t pt-3 text-lg font-black">মোট ৳{subtotal.toLocaleString("bn-BD")}</p>
        <p className="mt-2 text-xs text-slate-500">COD · Plant Market-এর নিজস্ব checkout</p>
      </aside>
    </div>
  );
}
