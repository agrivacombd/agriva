"use client";

import { useMemo, useState, type FormEvent } from "react";
import AdminProductDescriptionEditor from "@/components/admin/AdminProductDescriptionEditor";
import { productDescriptionToText } from "@/lib/marketplace/product-description";
import { optimizeImageForUpload } from "@/lib/media/optimize-image";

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
const details = [
  ["scientific_name", "বৈজ্ঞানিক নাম"],
  ["plant_size", "গাছের উচ্চতা / সাইজ"],
  ["pot_size", "টবের সাইজ"],
  ["plant_age", "গাছের বয়স"],
  ["sunlight", "সূর্যালোক"],
  ["watering", "পানি দেওয়ার নিয়ম"],
  ["flowering_season", "ফুলের মৌসুম"],
  ["delivery_area", "ডেলিভারি এলাকা / GEO Location"],
  ["origin", "উৎপত্তিস্থল / অঞ্চল"],
  ["brand", "ব্র্যান্ড / নার্সারির নাম"],
] as const;
const input = "mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal";

export default function AdminCreatePlantProduct({ sellers }: { sellers: Seller[] }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [description, setDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [highlights, setHighlights] = useState("");
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [deliveryArea, setDeliveryArea] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const checklist = useMemo(() => {
    const text = productDescriptionToText(description);
    const lower = text.toLocaleLowerCase();
    const keyword = focusKeyword.trim().toLocaleLowerCase();
    return [
      { label: "Unique product name", ok: name.trim().length >= 3 },
      { label: "SEO title (50–60 characters)", ok: seoTitle.trim().length >= 30 && seoTitle.trim().length <= 70 },
      { label: "Meta description (120–160 characters)", ok: seoDescription.trim().length >= 100 && seoDescription.trim().length <= 200 },
      { label: "Focus keyword in description", ok: !!keyword && lower.includes(keyword) },
      { label: "Readable headings and detailed description", ok: /<(h2|h3)\b/i.test(description) && text.split(/\s+/).filter(Boolean).length >= 80 },
      { label: "AEO: direct answer, care/use instructions and buyer questions", ok: /কীভাবে|কেন|কত|পরিচর্যা|ব্যবহার|প্রশ্ন|উত্তর/i.test(text) },
      { label: "GEO: origin and delivery area", ok: !!(origin.trim() && deliveryArea.trim()) },
      { label: "Image alt text", ok: imageAlt.trim().length >= 8 },
      { label: "Helpful product highlights for structured data", ok: highlights.split("\n").filter(x => x.trim()).length >= 2 },
    ];
  }, [description, focusKeyword, seoTitle, seoDescription, imageAlt, highlights, name, origin, deliveryArea]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (busy) return;
    setBusy(true); setMessage(""); setSuccess(false);
    const form = new FormData(formElement);
    const body: Record<string, string | number | string[]> = {};
    for (const key of ["seller_id", "name", "scientific_name", "category_slug", "price", "stock", "unit", "seo_slug", "plant_size", "pot_size", "plant_age", "sunlight", "watering", "flowering_season", "delivery_area", "seo_title", "seo_description", "focus_keyword", "image_alt", "usage_instructions", "origin", "brand"]) {
      body[key] = String(form.get(key) ?? "");
    }
    body.description = description;
    body.price = Number(body.price);
    body.stock = Number(body.stock);
    body.seo_keywords = seoKeywords.split(",").map(x => x.trim()).filter(Boolean).slice(0, 12);
    body.highlights = highlights.split("\n").map(x => x.trim()).filter(Boolean).slice(0, 8);
    try {
      const response = await fetch("/api/admin/plant-market-products/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "পণ্য তৈরি করা যায়নি।");
      if (imageFiles.length && result.product?.id) {
        for (const originalFile of imageFiles) {
          const optimizedFile = await optimizeImageForUpload(originalFile);
          if (optimizedFile.size > 5 * 1024 * 1024) throw new Error("ছবিটি ৫ MB-এর মধ্যে আনা যায়নি। কম রেজোলিউশনের ছবি দিন।");
          const upload = new FormData();
          upload.set("productId", result.product.id);
          upload.set("file", optimizedFile);
          const imageResponse = await fetch("/api/admin/plant-market-products/upload-image", { method: "POST", body: upload });
          const imageResult = await imageResponse.json().catch(() => ({}));
          if (!imageResponse.ok) throw new Error("পণ্য Draft হয়েছে, কিন্তু ছবি যোগ হয়নি: " + (imageResult.error || "Edit Product থেকে আবার চেষ্টা করুন।"));
        }
      }
      setSuccess(true);
      setMessage((result.message || "পণ্যটি Draft হিসেবে তৈরি হয়েছে।") + (imageFiles.length ? " ছবিগুলো সংরক্ষণ হয়েছে।" : " পরে Edit Product থেকে ছবি যোগ করতে পারবেন।"));
      formElement.reset(); setDescription(""); setName(""); setSeoTitle(""); setSeoDescription(""); setFocusKeyword(""); setImageAlt(""); setSeoKeywords(""); setHighlights(""); setOrigin(""); setDeliveryArea(""); setImageFiles([]); setImagePreviews([]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "পণ্য তৈরি করা যায়নি।");
    } finally { setBusy(false); }
  }

  return <section className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6">
    <div><p className="text-xs font-black uppercase tracking-widest text-emerald-700">Admin Product Studio</p><h2 className="mt-1 text-xl font-black">Plant Market · SEO / AEO / GEO Product Editor</h2><p className="mt-1 text-sm leading-6 text-slate-600">সমৃদ্ধ বিবরণ লিখুন, সার্চ snippet preview দেখুন এবং প্রকাশের আগে checklist মিলিয়ে নিন। Product ও Breadcrumb structured data পাবলিক পণ্যের পেজে স্বয়ংক্রিয়ভাবে তৈরি হয়।</p></div>
    {sellers.length === 0 ? <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">কোনো Verified Gardener পাওয়া যায়নি। আগে Gardener পরিচয় Verified করুন।</p> : <form id="admin-plant-product-form" onSubmit={submit} className="mt-5 space-y-5">
      <label className="block text-sm font-bold">Verified Gardener / Seller<select name="seller_id" required className={input}><option value="">Seller নির্বাচন করুন</option>{sellers.map(seller => <option key={seller.user_id} value={seller.user_id}>Gardener · {seller.user_id.slice(0, 8)}…{seller.user_id.slice(-4)}</option>)}</select></label>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm font-bold">পণ্যের নাম *<input name="name" required minLength={2} maxLength={160} value={name} onChange={e=>setName(e.target.value)} className={input} placeholder="যেমন: বাসরলতা ফুলের চারা"/></label>
        <label className="block text-sm font-bold">ক্যাটাগরি *<select name="category_slug" required className={input}>{CATEGORIES.map(([slug, label]) => <option key={slug} value={slug}>{label}</option>)}</select></label>
        <label className="block text-sm font-bold">একক<select name="unit" className={input}><option value="piece">পিস</option><option value="pot">টব</option><option value="pack">প্যাক</option><option value="tray">ট্রে</option></select></label>
        <label className="block text-sm font-bold">মূল্য (৳) *<input name="price" required type="number" min="0.01" step="0.01" className={input}/></label>
        <label className="block text-sm font-bold">স্টক *<input name="stock" required type="number" min="0" step="1" className={input}/></label>
        {details.map(([key,label])=><label key={key} className="block text-sm font-bold">{label}<input name={key} maxLength={300} value={key === "origin" ? origin : key === "delivery_area" ? deliveryArea : undefined} onChange={key === "origin" ? e=>setOrigin(e.target.value) : key === "delivery_area" ? e=>setDeliveryArea(e.target.value) : undefined} className={input}/></label>)}
        <label className="block text-sm font-bold">SEO URL Slug<input name="seo_slug" maxLength={90} className={input} placeholder="basor-lata-flower-plant"/></label>
      </div>
      <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
        <h3 className="font-extrabold">Product Images · পণ্যের ছবি</h3>
        <p className="mt-1 text-xs text-slate-600">JPEG, PNG অথবা WebP · সর্বোচ্চ ৪টি ছবি। আপলোডের আগে স্বয়ংক্রিয়ভাবে অপ্টিমাইজ হয়ে প্রতিটি ছবি ৫ MB-এর মধ্যে থাকবে।</p>
        <input aria-label="পণ্যের ছবি আপলোড" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>{const files=Array.from(e.target.files||[]);if(files.length>4){setMessage("সর্বোচ্চ ৪টি ছবি নির্বাচন করুন।");return;}setImageFiles(files);setImagePreviews(files.map(file=>URL.createObjectURL(file)));}} className="mt-3 block w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"/>
        {imagePreviews.length>0&&<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{imagePreviews.map((src,index)=><img key={src} src={src} alt={"পণ্যের ছবির প্রিভিউ "+(index+1)} className="h-32 w-full rounded-xl border bg-white object-contain"/>)}</div>}
      </section>
      <div className="rounded-xl border border-slate-200 p-4">
        <h3 className="font-extrabold">SEO Metadata</h3>
        <label className="mt-3 block text-sm font-bold">SEO Title <span className="font-normal text-slate-500">({seoTitle.length}/70)</span><input name="seo_title" value={seoTitle} onChange={e=>setSeoTitle(e.target.value)} maxLength={70} className={input}/></label>
        <label className="mt-3 block text-sm font-bold">Meta Description <span className="font-normal text-slate-500">({seoDescription.length}/200)</span><textarea name="seo_description" value={seoDescription} onChange={e=>setSeoDescription(e.target.value)} maxLength={200} rows={3} className={input}/></label>
        <label className="mt-3 block text-sm font-bold">Focus Keyword<input name="focus_keyword" value={focusKeyword} onChange={e=>setFocusKeyword(e.target.value)} maxLength={100} className={input}/></label>
        <label className="mt-3 block text-sm font-bold">Related Keywords (কমা দিয়ে আলাদা করুন)<input name="seo_keywords" value={seoKeywords} onChange={e=>setSeoKeywords(e.target.value)} className={input}/></label>
        <label className="mt-3 block text-sm font-bold">Image Alt Text<input name="image_alt" value={imageAlt} onChange={e=>setImageAlt(e.target.value)} maxLength={180} className={input}/></label>
        <label className="mt-3 block text-sm font-bold">Product highlights (প্রতি লাইনে একটি)<textarea name="highlights" value={highlights} onChange={e=>setHighlights(e.target.value)} rows={3} className={input}/></label>
      </div>
      <AdminProductDescriptionEditor value={description} onChange={setDescription} productName={name} variant="plant" focusKeyword={focusKeyword} previewPath="/plant-market/your-product-slug" maxHtmlLength={5000}/>
      <label className="block text-sm font-bold">পরিচর্যা / ব্যবহার নির্দেশনা<textarea name="usage_instructions" rows={4} maxLength={2000} className={input}/></label>
      <section className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
        <div className="flex items-center justify-between gap-3"><h3 className="font-extrabold">Publish readiness · SEO / AEO / GEO</h3><span className="text-sm font-black text-emerald-900">{checklist.filter(x=>x.ok).length}/{checklist.length}</span></div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">{checklist.map(item=><li key={item.label} className="flex gap-2 text-sm"><span className={item.ok?"font-black text-emerald-700":"font-black text-amber-700"}>{item.ok?"✓":"○"}</span><span>{item.label}</span></li>)}</ul>
        <p className="mt-3 text-xs leading-5 text-slate-600">Checklist সহায়ক নির্দেশনা, Google ranking বা AI citation-এর নিশ্চয়তা নয়। সব তথ্য বাস্তব ও যাচাইযোগ্য রাখুন। Product schema, offer ও breadcrumb public product page-এ তৈরি হয়।</p>
      </section>
      <button disabled={busy} className="min-h-12 w-full rounded-xl bg-emerald-900 px-5 py-3 text-sm font-extrabold text-white disabled:opacity-50">{busy ? "তৈরি হচ্ছে…" : "Plant Market-এ Draft পণ্য তৈরি করুন"}</button>
    </form>}
    {message && <p role="status" aria-live="polite" className={"mt-4 rounded-xl p-3 text-sm font-semibold " + (success ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900")}>{message}</p>}
  </section>;
}
