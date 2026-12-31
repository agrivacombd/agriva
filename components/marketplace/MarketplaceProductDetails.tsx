import type { ReactNode } from "react";
import { Check, Scale, Truck, BookOpen } from "lucide-react";
import ProductDescription from "@/components/marketplace/ProductDescription";

type Props = {
  name: string;
  category: string | null;
  categorySlug?: string | null;
  brand?: string | null;
  origin?: string | null;
  priceLabel: string;
  stockLabel: string;
  description: string;
  descriptionText: string;
  highlights?: string[] | null;
  productAttributes?: Record<string, unknown> | null;
  productType?: string | null;
  cropSuitability?: string[] | null;
  composition?: string | null;
  safetyInformation?: string | null;
  originDistrict?: string | null;
  packagingDetails?: string | null;
  usageInstructions?: string | null;
  unitLabel?: string | null;
  stock?: number | null;
  shippingClass?: string | null;
  shippingWeightGrams?: number | null;
};

function Section({ title, subtitle, children, defaultOpen = false }: { title: string; subtitle?: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group rounded-2xl border border-emerald-100 bg-white open:bg-[#fffefa]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 marker:hidden [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-sm font-extrabold text-[#173629]">{title}</span>
          {subtitle && <span className="mt-0.5 block truncate text-xs text-slate-500">{subtitle}</span>}
        </span>
        <span aria-hidden="true" className="shrink-0 text-xl text-emerald-800 transition-transform group-open:rotate-45">＋</span>
      </summary>
      <div className="border-t border-emerald-50 px-4 py-4">{children}</div>
    </details>
  );
}

export default function MarketplaceProductDetails({
  name, category, categorySlug, brand, origin, priceLabel, stockLabel, description, descriptionText,
  highlights, productAttributes, productType, cropSuitability, composition, safetyInformation, originDistrict, packagingDetails, usageInstructions, unitLabel, stock, shippingClass, shippingWeightGrams,
}: Props) {
  const preview = descriptionText.length > 180
    ? descriptionText.slice(0, 177).replace(/\s+\S*$/, "") + "…"
    : descriptionText;
  const hasShipping = Boolean(shippingClass || (shippingWeightGrams != null && shippingWeightGrams > 0));
  const sharedAttributeLabels: Record<string, string> = {
    pack_size: "প্যাকেটের পরিমাণ",
    seed_type: "বীজের ধরন",
    variety: "জাত",
    variety_code: "জাত/কোড",
    variety_cultivar: "জাত/কাল্টিভার",
    botanical_name: "বৈজ্ঞানিক নাম",
    crop_name: "ফসল",
    origin_country: "উৎপত্তির দেশ",
    origin_district: "উৎপত্তির জেলা",
    condition: "পণ্যের অবস্থা",
    expiry_date: "মেয়াদ",
    batch_lot: "ব্যাচ/লট",
    germination_rate: "অঙ্কুরোদ্গম হার",
    germination_report: "অঙ্কুরোদ্গম পরীক্ষার তথ্য",
    purity: "বিশুদ্ধতা",
    physical_purity_report: "ভৌত বিশুদ্ধতা পরীক্ষার তথ্য",
    sowing_window: "বপনের সময়",
    sowing_season: "বপনের মৌসুম",
    sowing_rate: "বপনের হার",
    first_cutting: "প্রথম কাটার সময়",
    row_spacing: "সারির দূরত্ব",
    soil_moisture: "মাটির আর্দ্রতা",
    crop_suitability: "উপযোগী ফসল",
    composition: "উপাদান",
    packaging_details: "প্যাকেজিং",
    safety_information: "নিরাপত্তা তথ্য",
    identity_note: "পরিচয় সংক্রান্ত নোট",
    yield_claim: "ফলন সংক্রান্ত তথ্য",
    import_claim: "আমদানি/উৎপত্তি সংক্রান্ত তথ্য",
  };
  const categoryAttributeLabels: Record<string, Record<string, string>> = {
    seeds: { variety: "জাত", germination_rate: "অঙ্কুরোদ্গম হার", purity: "বিশুদ্ধতা", sowing_season: "বপনের মৌসুম", sowing_rate: "বপনের হার", batch_lot: "ব্যাচ/লট", expiry_date: "মেয়াদ" },
    fertilizer: { npk_ratio: "NPK অনুপাত", nutrient_content: "পুষ্টি উপাদান", organic_matter: "জৈব পদার্থ", application_rate: "প্রয়োগের মাত্রা", application_method: "প্রয়োগ পদ্ধতি", suitable_crops: "উপযোগী ফসল", soil_type: "উপযোগী মাটি" },
    "crop-protection": { active_ingredient: "কার্যকর উপাদান", concentration: "ঘনত্ব", target_pest: "লক্ষ্য পোকা/রোগ", dosage: "প্রয়োগের মাত্রা", application_method: "প্রয়োগ পদ্ধতি", safety_interval: "নিরাপদ বিরতি", registration_number: "নিবন্ধন নম্বর" },
    "tools-equipment": { material: "উপাদান/ম্যাটেরিয়াল", dimensions: "আকার", power_source: "শক্তির উৎস", capacity: "ধারণক্ষমতা", warranty: "ওয়ারেন্টি", model: "মডেল", compatible_with: "ব্যবহার উপযোগিতা" },
    produce: { net_weight: "নেট ওজন", harvest_date: "সংগ্রহের তারিখ", freshness_grade: "সতেজতার মান", storage: "সংরক্ষণবিধি", origin_country: "উৎপত্তির দেশ", packaging_details: "প্যাকেজিং" },
    "animal-feed": { feed_type: "খাদ্যের ধরন", target_animal: "যে প্রাণীর জন্য", protein: "প্রোটিন", fiber: "ফাইবার", moisture: "আর্দ্রতা", ingredients: "উপাদান", feeding_rate: "খাওয়ানোর মাত্রা" },
    "premium-food-grains": { ingredients: "উপাদান", net_weight: "নেট ওজন", nutrition: "পুষ্টি তথ্য", processing: "প্রক্রিয়াজাতকরণ", storage: "সংরক্ষণবিধি", expiry_date: "মেয়াদ", batch_lot: "ব্যাচ/লট" },
  };
  const attributeLabels = { ...sharedAttributeLabels, ...(categorySlug ? categoryAttributeLabels[categorySlug] || {} : {}) };
  const coreAttributes: Array<[string, string]> = [
    ["পণ্যের ধরন", productType || ""],
    ["উপযোগী ফসল", Array.isArray(cropSuitability) ? cropSuitability.filter(Boolean).join(", ") : ""],
    ["উপাদান", composition || ""],
    ["নিরাপত্তা তথ্য", safetyInformation || ""],
    ["উৎপত্তির জেলা", originDistrict || ""],
    ["প্যাকেজিং", packagingDetails || ""],
  ].filter(([, value]) => value.trim().length > 0) as [string, string][];
  const visibleAttributes = Object.entries(productAttributes || {})
    .filter(([key, value]) => Object.hasOwn(attributeLabels, key) && (typeof value === "string" || typeof value === "number" || typeof value === "boolean") && String(value).trim().length > 0)
    .slice(0, 16);
  const shippingLabels: Record<string, string> = {
    standard: "সাধারণ প্যাকেজ",
    fragile: "ভঙ্গুর পণ্য",
    heavy: "ভারী পণ্য",
    perishable: "পচনশীল পণ্য",
  };
  return (
    <section id="product-details" aria-labelledby="product-details-heading" className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Product information</p>
        <h2 id="product-details-heading" className="mt-1 text-xl font-extrabold text-slate-950 sm:text-2xl">পণ্যের বিস্তারিত তথ্য</h2>
        <p className="mt-1 text-xs text-slate-500">প্রয়োজনীয় তথ্য দেখতে প্রতিটি অংশ খুলুন।</p>
      </div>
      <div className="space-y-2.5">
        <Section title="পণ্যের পরিচিতি" subtitle={preview || "পণ্যের বিস্তারিত বিবরণ"} defaultOpen>
          <div id="product-description" className="scroll-mt-28">
            {description ? <ProductDescription html={description} /> : <p className="text-sm leading-7 text-slate-600">পণ্যের বিস্তারিত বিবরণ এখনো যুক্ত হয়নি। অর্ডারের আগে বিক্রেতার কাছ থেকে specification নিশ্চিত করুন।</p>}
          </div>
        </Section>
        <Section title="ক্যাটাগরি অনুযায়ী স্পেসিফিকেশন" subtitle={(category || "পণ্য") + " — বিক্রেতার দেওয়া প্রাসঙ্গিক তথ্য"}>
          {(visibleAttributes.length > 0 || coreAttributes.length > 0) ? <>
            <dl className="grid gap-2 sm:grid-cols-2">
              {coreAttributes.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-xl bg-[#f5f8f3] px-3 py-3">
                  <dt className="text-xs font-bold text-[#527451]">{label}</dt>
                  <dd className="mt-1 break-words text-sm leading-6 text-[#34483b]">{value.slice(0, 240)}</dd>
                </div>
              ))}
              {visibleAttributes.map(([key, value]) => (
                <div key={key} className="min-w-0 rounded-xl bg-[#f5f8f3] px-3 py-3">
                  <dt className="text-xs font-bold text-[#527451]">{attributeLabels[key]}</dt>
                  <dd className="mt-1 break-words text-sm leading-6 text-[#34483b]">{typeof value === "boolean" ? (value ? "হ্যাঁ" : "না") : String(value).slice(0, 240)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs leading-5 text-slate-500">এগুলো বিক্রেতার দেওয়া listing তথ্য; পরীক্ষার রিপোর্ট বা স্বাধীন যাচাই হিসেবে গণ্য নয়। প্রয়োজন হলে অর্ডারের আগে ব্যাচ/প্যাকেটের প্রমাণপত্র যাচাই করুন।</p>
          </> : <p className="text-sm leading-7 text-slate-600">এই পণ্যের ক্যাটাগরি-নির্দিষ্ট স্পেসিফিকেশন বিক্রেতা এখনো যোগ করেননি। তথ্য পাওয়া গেলে এখানে দেখানো হবে।</p>}
        </Section>
        <Section title="ব্যবহার ও নির্দেশনা" subtitle="বিক্রেতার দেওয়া ব্যবহারবিধি">
          {usageInstructions ? <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-3">
            <BookOpen size={18} className="mt-0.5 shrink-0 text-emerald-800" aria-hidden="true" />
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{usageInstructions}</p>
          </div> : <p className="text-sm leading-7 text-slate-600">ব্যবহারবিধি বা নির্দেশনা এই listing-এ দেওয়া হয়নি। পণ্যের ধরন অনুযায়ী ব্যবহার করার আগে প্যাকেটের লেবেল বা বিক্রেতার নির্দেশনা অনুসরণ করুন।</p>}
        </Section>
        <Section title="পণ্যের বৈশিষ্ট্য" subtitle="ব্র্যান্ড, পরিমাণ, ওজন ও প্রাপ্যতার তথ্য">
          <dl className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">পণ্যের নাম</dt><dd className="mt-1 break-words text-sm text-[#34483b]">{name}</dd></div>
            {category && <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">ক্যাটাগরি</dt><dd className="mt-1 text-sm text-[#34483b]">{category}</dd></div>}
            {brand && <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">ব্র্যান্ড</dt><dd className="mt-1 text-sm text-[#34483b]">{brand}</dd></div>}
            {origin && <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">উৎপত্তিস্থল</dt><dd className="mt-1 text-sm text-[#34483b]">{origin}</dd></div>}
            <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">মূল্য</dt><dd className="mt-1 text-sm text-[#34483b]">{priceLabel}</dd></div>
            <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">প্রাপ্যতা</dt><dd className="mt-1 text-sm text-[#34483b]">{stockLabel}</dd></div>
            {stock != null && <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">মজুত</dt><dd className="mt-1 text-sm text-[#34483b]">{stock.toLocaleString("en-BD")}{unitLabel ? " " + unitLabel : ""}</dd></div>}
            {unitLabel && <div className="rounded-xl bg-[#f5f8f3] px-3 py-3"><dt className="text-xs font-bold text-[#527451]">বিক্রির একক</dt><dd className="mt-1 text-sm text-[#34483b]">{unitLabel}</dd></div>}
          </dl>
          {highlights && highlights.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-extrabold text-slate-900">মূল বৈশিষ্ট্য</h3>
              <ul className="mt-2 grid gap-2 text-sm leading-6 text-slate-700 sm:grid-cols-2">
                {highlights.slice(0, 8).map((item) => <li key={item} className="flex min-w-0 gap-2"><Check size={16} className="mt-1 shrink-0 text-emerald-700" aria-hidden="true" /><span className="break-words">{item}</span></li>)}
              </ul>
            </div>
          )}
        </Section>
        <Section title="ওজন ও ডেলিভারি তথ্য" subtitle="পণ্যের সংরক্ষিত পরিবহন তথ্য">
            <div className="grid gap-2 sm:grid-cols-2">
              {shippingWeightGrams != null && shippingWeightGrams > 0 && <div className="flex items-start gap-3 rounded-xl bg-[#f5f8f3] px-3 py-3"><Scale size={18} className="mt-0.5 shrink-0 text-[#527451]" aria-hidden="true" /><div><p className="text-xs font-bold text-[#527451]">শিপিং ওজন</p><p className="mt-1 text-sm text-[#34483b]">{shippingWeightGrams >= 1000 ? (shippingWeightGrams / 1000).toLocaleString("en-BD", { maximumFractionDigits: 2 }) + " কেজি" : shippingWeightGrams.toLocaleString("en-BD") + " গ্রাম"}</p></div></div>}
              {shippingClass && <div className="flex items-start gap-3 rounded-xl bg-[#f5f8f3] px-3 py-3"><Truck size={18} className="mt-0.5 shrink-0 text-[#527451]" aria-hidden="true" /><div><p className="text-xs font-bold text-[#527451]">শিপিং শ্রেণি</p><p className="mt-1 text-sm text-[#34483b]">{shippingLabels[shippingClass] || shippingClass}</p></div></div>}
            </div>
            {!hasShipping && <p className="text-sm leading-7 text-slate-600">এই পণ্যের আলাদা শিপিং ওজন বা শ্রেণি উল্লেখ নেই। ডেলিভারি চার্জ ও চূড়ান্ত সরবরাহের শর্ত checkout-এ যাচাই করুন।</p>}
            <p className="mt-3 text-xs leading-5 text-slate-500">ডেলিভারি চার্জ ও চূড়ান্ত সরবরাহের শর্ত অর্ডারের আগে checkout-এ যাচাই করুন।</p>
          </Section>
      </div>
    </section>
  );
}
