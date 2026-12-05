"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, MapPin, PackageCheck } from "lucide-react";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Item = {
  product_id: string;
  quantity: number;
  plant_market_products: { name: string; price: number | string; status: string } | null;
};

type AddressForm = {
  fullName: string;
  phone: string;
  division: string;
  district: string;
  upazila: string;
  unionOrArea: string;
  villageRoadHouse: string;
  landmark: string;
  postalCode: string;
  deliveryInstructions: string;
};

const requiredFields: Array<[keyof AddressForm, string]> = [
  ["fullName", "সম্পূর্ণ নাম"],
  ["phone", "মোবাইল নম্বর"],
  ["division", "বিভাগ"],
  ["district", "জেলা"],
  ["upazila", "উপজেলা"],
  ["unionOrArea", "ইউনিয়ন / এলাকা"],
  ["villageRoadHouse", "বাড়ি / রাস্তা / গ্রাম"],
];

const optionalFields: Array<[keyof AddressForm, string]> = [
  ["landmark", "নিকটস্থ পরিচিত স্থান"],
  ["postalCode", "পোস্ট কোড"],
  ["deliveryInstructions", "ডেলিভারি নির্দেশনা"],
];

const fieldClass = "mt-1.5 min-h-12 w-full rounded-xl border border-[#dce5dc] bg-white px-4 py-3 text-sm text-[#173629] outline-none transition placeholder:text-[#8a988d] focus:border-[#0b6b4f] focus:ring-4 focus:ring-[#0b6b4f]/10";

export default function PlantMarketCheckoutClient() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [total, setTotal] = useState(0);
  const [codEnabled, setCodEnabled] = useState<boolean | null>(null);
  const router = useRouter();
  const keyRef = useRef("");
  const [form, setForm] = useState<AddressForm>({
    fullName: "", phone: "", division: "", district: "", upazila: "",
    unionOrArea: "", villageRoadHouse: "", landmark: "", postalCode: "",
    deliveryInstructions: "",
  });

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    void (async () => {
      try {
        const { data, error } = await supabase.rpc("get_public_site_settings");
        if (!active) return;
        if (error) {
          setCodEnabled(false);
          setMessage("Cash on Delivery সেটিং যাচাই করা যাচ্ছে না। পরে আবার চেষ্টা করুন।");
          return;
        }
        const setting = (data ?? []).find((item: { key: string; value: string }) => item.key === "cod_enabled");
        setCodEnabled(setting?.value === "true");
      } catch {
        if (!active) return;
        setCodEnabled(false);
        setMessage("Cash on Delivery সেটিং যাচাই করা যাচ্ছে না। পরে আবার চেষ্টা করুন।");
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    fetch("/api/plant-market/cart", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Cart load failed");
        setItems(data.items || []);
      })
      .catch((error) => setMessage(error instanceof Error ? error.message : "Cart load failed"))
      .finally(() => setLoading(false));
  }, []);

  const subtotal = items.reduce((sum, item) => sum + Number(item.plant_market_products?.price || 0) * item.quantity, 0);
  const unavailableItems = items.some(item=>item.plant_market_products?.status!=="active");
  const validItems = items.length > 0 && !unavailableItems;

  function field(key: keyof AddressForm, value: string) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !validItems || codEnabled !== true) return;
    setBusy(true);
    setMessage("");
    try {
      if (!keyRef.current) keyRef.current = crypto.randomUUID();
      const key = keyRef.current;
      const response = await fetch("/api/plant-market/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: key, shippingAddress: form }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Checkout failed");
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

  if (loading) return <p className="rounded-2xl border border-[#e1e9e2] bg-[#fffefa] p-6 text-sm text-[#5b6d63]">Checkout লোড হচ্ছে…</p>;

  if (confirmed) {
    return (
      <section className="rounded-[1.6rem] border border-[#dce8dc] bg-[#fffefa] p-6 text-center shadow-sm sm:p-10" aria-live="polite">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e8f1e7] text-[#0b6b4f]"><CheckCircle2 size={30}/></span>
        <h2 className="mt-4 text-2xl font-semibold text-[#173629]">অর্ডার নিশ্চিত হয়েছে</h2>
        <p className="mt-2 text-sm text-[#5b6d63]">Cash on Delivery · অর্ডারের মোট ৳{total.toLocaleString("bn-BD")}</p>
        <button type="button" onClick={() => router.push("/plant-market/orders")} className="mt-6 min-h-12 rounded-full bg-[#0b6b4f] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#064b39]">আমার অর্ডার দেখুন</button>
      </section>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-7">
      <section className="rounded-[1.6rem] border border-[#e1e9e2] bg-[#fffefa] p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">Delivery details</p>
          <h2 className="mt-1 flex items-center gap-2 text-xl font-semibold text-[#173629] sm:text-2xl"><MapPin size={21} className="text-[#527451]"/>ডেলিভারির ঠিকানা</h2>
          <p className="mt-2 text-xs leading-5 text-[#68786d]">যে ঠিকানায় পণ্য গ্রহণ করবেন, সেই তথ্যগুলো পূরণ করুন। * চিহ্নিত ঘরগুলো আবশ্যক।</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {requiredFields.map(([key, label]) => (
              <label key={key} className={"block text-sm font-semibold text-[#315d43] " + (key === "villageRoadHouse" ? "sm:col-span-2" : "")}>
                {label} <span className="text-[#b45d48]">*</span>
                <input
                  className={fieldClass}
                  required
                  type={key === "phone" ? "tel" : "text"}
                  inputMode={key === "phone" ? "tel" : "text"}
                  autoComplete={key === "fullName" ? "name" : key === "phone" ? "tel" : "off"}
                  value={form[key]}
                  onChange={(event) => field(key, event.target.value)}
                  maxLength={key === "villageRoadHouse" ? 200 : 160}
                />
              </label>
            ))}
          </div>
          <div className="border-t border-[#edf0e9] pt-4">
            <p className="mb-3 text-xs font-bold text-[#68786d]">অতিরিক্ত তথ্য <span className="font-normal">(ঐচ্ছিক)</span></p>
            <div className="grid gap-4 sm:grid-cols-2">
              {optionalFields.map(([key, label]) => (
                <label key={key} className={"block text-sm font-semibold text-[#315d43] " + (key === "deliveryInstructions" ? "sm:col-span-2" : "")}>
                  {label}
                  <input className={fieldClass} value={form[key]} onChange={(event) => field(key, event.target.value)} maxLength={160}/>
                </label>
              ))}
            </div>
          </div>
          {unavailableItems && (
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
              কার্টে স্টক শেষ বা অকার্যকর পণ্য আছে। অর্ডার করার আগে <Link href="/plant-market/cart" className="font-bold underline underline-offset-2">কার্টে ফিরে গিয়ে</Link> পণ্যটি সরান বা পরিমাণ ঠিক করুন।
            </p>
          )}
          {!items.length && (
            <p role="status" className="rounded-xl bg-[#f1f4ed] p-3 text-sm text-[#526a51]">
              কার্টে কোনো পণ্য নেই। <Link href="/plant-market#plant-catalogue" className="font-bold underline underline-offset-2">গাছ খুঁজুন</Link>।
            </p>
          )}
          {codEnabled === true ? (
            <button type="submit" disabled={busy || !validItems} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0b6b4f] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#064b39] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b4f] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
              <PackageCheck size={18}/>{busy ? "অর্ডার নিশ্চিত হচ্ছে…" : "Cash on Delivery-তে অর্ডার নিশ্চিত করুন"}
            </button>
          ) : (
            <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
              {codEnabled === false ? "Cash on Delivery বর্তমানে বন্ধ আছে। এই মুহূর্তে অর্ডার নিশ্চিত করা যাচ্ছে না।" : "Cash on Delivery সেটিং যাচাই হচ্ছে…"}
            </p>
          )}
        </form>
        {message && <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{message}</p>}
      </section>

      <aside className="h-fit rounded-[1.6rem] border border-[#e1e9e2] bg-[#fffefa] p-5 shadow-sm lg:sticky lg:top-24">
        <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">Your order</p>
        <h2 className="mt-1 text-lg font-semibold text-[#173629]">অর্ডারের সারাংশ</h2>
        {items.length ? items.map((item, index) => (
          <div key={item.product_id + "-" + index} className="mt-4 flex justify-between gap-3 border-b border-[#edf0e9] pb-3 text-sm">
            <span className="min-w-0 text-[#5b6d63]">{item.plant_market_products?.name} <span className="text-xs">× {item.quantity}</span></span>
            <span className="shrink-0 font-semibold text-[#315d43]">৳{(Number(item.plant_market_products?.price || 0) * item.quantity).toLocaleString("bn-BD")}</span>
          </div>
        )) : <p className="mt-4 text-sm text-[#68786d]">কার্টে কোনো পণ্য নেই।</p>}
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#5b6d63]">পণ্যের মোট</span>
          <strong className="text-xl text-[#0b6b4f]">৳{subtotal.toLocaleString("bn-BD")}</strong>
        </div>
        <p className="mt-3 text-xs leading-5 text-[#718071]">ডেলিভারি চার্জ ও চূড়ান্ত মূল্য Checkout-এর সার্ভার যাচাই করে নির্ধারণ করবে।</p>
        <p className="mt-4 rounded-xl bg-[#f1f4ed] px-3 py-2.5 text-xs font-semibold text-[#526a51]">Cash on Delivery · Plant Market-এর আলাদা অর্ডার</p>
      </aside>
    </div>
  );
}
