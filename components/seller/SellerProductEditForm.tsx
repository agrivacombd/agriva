"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MARKETPLACE_CATEGORIES } from "@/lib/marketplace/taxonomy";

type ProductEditData = {
  id: string;
  name: string;
  slug: string;
  category_slug: string | null;
  subcategory_slug: string | null;
  price: number | string;
  stock: number | string;
  unit: string;
  description: string | null;
  seo_title: string | null;
  seo_description: string | null;
  focus_keyword: string | null;
  seo_keywords: string[] | null;
};

const UNITS = [
  ["kg", "কেজি (kg)"], ["g", "গ্রাম (g)"], ["piece", "পিস (piece)"],
  ["pack", "প্যাকেট (pack)"], ["liter", "লিটার (liter)"], ["bag", "বস্তা (bag)"],
];

export default function SellerProductEditForm({ product }: { product: ProductEditData }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product.name,
    slug: product.slug,
    category_slug: product.category_slug || MARKETPLACE_CATEGORIES[0]?.slug || "",
    subcategory_slug: product.subcategory_slug || MARKETPLACE_CATEGORIES[0]?.subcategories[0]?.slug || "",
    price: String(product.price),
    stock: String(product.stock),
    unit: product.unit,
    description: product.description || "",
    seo_title: product.seo_title || "",
    seo_description: product.seo_description || "",
    focus_keyword: product.focus_keyword || "",
    seo_keywords: (product.seo_keywords || []).join(", "),
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const selectedCategory = MARKETPLACE_CATEGORIES.find((item) => item.slug === form.category_slug);
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/seller/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock) }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "পণ্য আপডেট করা যায়নি।");
      setMessage("পণ্যের তথ্য সংরক্ষিত হয়েছে। প্রকাশিত পণ্যের status বা moderation approval পরিবর্তন করা হয়নি।");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-5 rounded-2xl bg-white p-6 shadow-sm">
      <label className="block text-sm font-bold">পণ্যের নাম
        <input required maxLength={160} value={form.name} onChange={(e) => set("name", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" />
      </label>
      <label className="block text-sm font-bold">Product URL slug
        <input required maxLength={100} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").replace(/--+/g, "-").replace(/^-|-$/g, ""))} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">ক্যাটাগরি
          <select value={form.category_slug} onChange={(e) => {
            const category = MARKETPLACE_CATEGORIES.find((item) => item.slug === e.target.value);
            setForm((current) => ({ ...current, category_slug: e.target.value, subcategory_slug: category?.subcategories[0]?.slug || "" }));
          }} className="mt-2 min-h-11 w-full rounded-xl border bg-white px-3 font-normal">
            {MARKETPLACE_CATEGORIES.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">সাব-ক্যাটাগরি
          <select value={form.subcategory_slug} onChange={(e) => set("subcategory_slug", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border bg-white px-3 font-normal">
            {(selectedCategory?.subcategories || []).map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-bold">বিক্রয় একক
          <select value={form.unit} onChange={(e) => set("unit", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border bg-white px-3 font-normal">
            {UNITS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">একক মূল্য (৳)
          <input required type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" />
        </label>
        <label className="text-sm font-bold">স্টক
          <input required type="number" min="0" step="1" value={form.stock} onChange={(e) => set("stock", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" />
        </label>
      </div>
      <label className="block text-sm font-bold">পণ্যের বিবরণ
        <textarea maxLength={5000} rows={6} value={form.description} onChange={(e) => set("description", e.target.value)} className="mt-2 w-full rounded-xl border px-3 py-2 font-normal" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">SEO title
          <input maxLength={70} value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" />
        </label>
        <label className="text-sm font-bold">Focus keyword
          <input maxLength={100} value={form.focus_keyword} onChange={(e) => set("focus_keyword", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" />
        </label>
      </div>
      <label className="block text-sm font-bold">SEO description
        <textarea maxLength={200} rows={3} value={form.seo_description} onChange={(e) => set("seo_description", e.target.value)} className="mt-2 w-full rounded-xl border px-3 py-2 font-normal" />
      </label>
      <label className="block text-sm font-bold">Related keywords (comma separated)
        <input value={form.seo_keywords} onChange={(e) => set("seo_keywords", e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" />
      </label>
      <p className="rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900">এই ফর্মে product ownership, organization, publication status, commission বা moderation fields পরিবর্তন করা যায় না। ছবি আগের মতো থাকবে।</p>
      <button disabled={saving} className="min-h-12 w-full rounded-xl bg-emerald-900 px-5 py-3 font-extrabold text-white disabled:opacity-50">{saving ? "সংরক্ষণ হচ্ছে…" : "পরিবর্তন সংরক্ষণ করুন"}</button>
      {message && <p role="status" className="text-sm font-semibold text-emerald-800">{message}</p>}
    </form>
  );
}
