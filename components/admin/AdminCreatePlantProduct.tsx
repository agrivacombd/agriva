"use client";

import { useState, type FormEvent } from "react";

type Seller = { user_id: string };
const CATEGORIES = [
  ["indoor-outdoor-plants", "ইনডোর ও আউটডোর গাছ"],
  ["fruit-plants", "ফলের গাছ ও চারা"],
  ["flower-plants", "ফুলের গাছ ও চারা"],
  ["seeds-saplings", "বীজ ও চারা"],
  ["cactus-succulents", "ক্যাকটাস ও সাকুলেন্ট"],
  ["pots-planters", "টব ও প্ল্যান্টার"],
  ["gardening-supplies", "বাগানের উপকরণ"],
  ["soil-compost", "মাটি ও কম্পোস্ট"],
] as const;
const fields = [
  ["scientific_name", "বৈজ্ঞানিক নাম"],
  ["plant_size", "গাছের উচ্চতা / সাইজ"],
  ["pot_size", "টবের সাইজ"],
  ["plant_age", "গাছের বয়স"],
  ["sunlight", "সূর্যালোক"],
  ["watering", "পানি দেওয়ার নিয়ম"],
  ["flowering_season", "ফুলের মৌসুম"],
  ["delivery_area", "ডেলিভারি এলাকা"],
  ["seo_slug", "SEO URL Slug (ঐচ্ছিক)"],
  ["seo_title", "SEO Title"],
  ["seo_description", "SEO Meta Description"],
  ["focus_keyword", "Focus Keyword"],
  ["image_alt", "Image Alt Text"],
  ["usage_instructions", "ব্যবহার / পরিচর্যার নির্দেশনা"],
] as const;

export default function AdminCreatePlantProduct({ sellers }: { sellers: Seller[] }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (busy) return;
    setBusy(true); setMessage(""); setSuccess(false);
    const form = new FormData(formElement);
    const body: Record<string, string | number> = {};
    for (const key of ["seller_id", "name", "scientific_name", "category_slug", "price", "stock", "unit", "description", "seo_slug", "plant_size", "pot_size", "plant_age", "sunlight", "watering", "flowering_season", "delivery_area", "seo_title", "seo_description", "focus_keyword", "image_alt", "usage_instructions"]) {
      body[key] = String(form.get(key) ?? "");
    }
    body.price = Number(body.price);
    body.stock = Number(body.stock);
    try {
      const response = await fetch("/api/admin/plant-market-products/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "পণ্য তৈরি করা যায়নি।");
      setSuccess(true);
      setMessage(result.message || "পণ্যটি Draft হিসেবে তৈরি হয়েছে।");
      formElement.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "পণ্য তৈরি করা যায়নি।");
    } finally { setBusy(false); }
  }

  const input = "mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal";
  return <section className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6">
    <div><p className="text-xs font-black uppercase tracking-widest text-emerald-700">Admin Product Creation</p><h2 className="mt-1 text-xl font-black">Admin Panel থেকে Plant Market-এ পণ্য যোগ করুন</h2><p className="mt-1 text-sm leading-6 text-slate-600">Verified Gardener নির্বাচন করে পণ্য তৈরি করুন। পণ্যটি সংশ্লিষ্ট Seller-এর নামে Draft হবে; Publish করার আগে পণ্যের ছবি ও অনুমতি যাচাই করুন।</p></div>
    {sellers.length === 0 ? <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">কোনো Verified Gardener পাওয়া যায়নি। আগে Gardener পরিচয় Verified করুন।</p> : <form onSubmit={submit} className="mt-5 space-y-4">
      <label className="block text-sm font-bold">Verified Gardener / Seller<select name="seller_id" required className={input}><option value="">Seller নির্বাচন করুন</option>{sellers.map(seller => <option key={seller.user_id} value={seller.user_id}>Gardener · {seller.user_id.slice(0, 8)}…{seller.user_id.slice(-4)}</option>)}</select></label>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm font-bold">পণ্যের নাম *<input name="name" required minLength={2} maxLength={160} className={input} placeholder="যেমন: বাসরলতা ফুলের চারা"/></label>
        <label className="block text-sm font-bold">বৈজ্ঞানিক নাম<input name="scientific_name" maxLength={160} className={input}/></label>
        <label className="block text-sm font-bold">ক্যাটাগরি *<select name="category_slug" required className={input}>{CATEGORIES.map(([slug, label]) => <option key={slug} value={slug}>{label}</option>)}</select></label>
        <label className="block text-sm font-bold">একক<select name="unit" className={input}><option value="piece">পিস</option><option value="pot">টব</option><option value="pack">প্যাক</option><option value="tray">ট্রে</option></select></label>
        <label className="block text-sm font-bold">মূল্য (৳) *<input name="price" required type="number" min="0.01" step="0.01" className={input}/></label>
        <label className="block text-sm font-bold">স্টক *<input name="stock" required type="number" min="0" step="1" className={input}/></label>
        {fields.slice(1).map(([key, label]) => <label key={key} className="block text-sm font-bold">{label}<input name={key} maxLength={key === "seo_description" ? 200 : key === "seo_title" ? 70 : key === "seo_slug" ? 90 : 300} className={input}/></label>)}
      </div>
      <label className="block text-sm font-bold">পণ্যের বিবরণ<textarea name="description" rows={6} maxLength={5000} className={input} placeholder="পণ্যের বৈশিষ্ট্য, পরিচর্যা ও সরবরাহের তথ্য লিখুন"/></label>
      <button disabled={busy} className="min-h-12 w-full rounded-xl bg-emerald-900 px-5 py-3 text-sm font-extrabold text-white disabled:opacity-50">{busy ? "তৈরি হচ্ছে…" : "Plant Market-এ Draft পণ্য তৈরি করুন"}</button>
    </form>}
    {message && <p role="status" aria-live="polite" className={"mt-4 rounded-xl p-3 text-sm font-semibold " + (success ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900")}>{message}</p>}
  </section>;
}
