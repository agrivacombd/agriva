import type { ReactNode } from "react";
import { Check, Scale, Truck, BookOpen } from "lucide-react";
import ProductDescription from "@/components/marketplace/ProductDescription";

type Props = {
  name: string;
  category: string | null;
  brand?: string | null;
  origin?: string | null;
  priceLabel: string;
  stockLabel: string;
  description: string;
  descriptionText: string;
  highlights?: string[] | null;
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
  name, category, brand, origin, priceLabel, stockLabel, description, descriptionText,
  highlights, usageInstructions, unitLabel, stock, shippingClass, shippingWeightGrams,
}: Props) {
  const preview = descriptionText.length > 180
    ? descriptionText.slice(0, 177).replace(/\s+\S*$/, "") + "…"
    : descriptionText;
  const hasShipping = Boolean(shippingClass || (shippingWeightGrams != null && shippingWeightGrams > 0));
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
        {usageInstructions && (
          <Section title="ব্যবহার ও নির্দেশনা" subtitle="বিক্রেতার দেওয়া ব্যবহারবিধি">
            <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-3">
              <BookOpen size={18} className="mt-0.5 shrink-0 text-emerald-800" aria-hidden="true" />
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{usageInstructions}</p>
            </div>
          </Section>
        )}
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
        {hasShipping && (
          <Section title="ওজন ও শিপিং তথ্য" subtitle="পণ্যের সংরক্ষিত পরিবহন তথ্য">
            <div className="grid gap-2 sm:grid-cols-2">
              {shippingWeightGrams != null && shippingWeightGrams > 0 && <div className="flex items-start gap-3 rounded-xl bg-[#f5f8f3] px-3 py-3"><Scale size={18} className="mt-0.5 shrink-0 text-[#527451]" aria-hidden="true" /><div><p className="text-xs font-bold text-[#527451]">শিপিং ওজন</p><p className="mt-1 text-sm text-[#34483b]">{shippingWeightGrams >= 1000 ? (shippingWeightGrams / 1000).toLocaleString("en-BD", { maximumFractionDigits: 2 }) + " কেজি" : shippingWeightGrams.toLocaleString("en-BD") + " গ্রাম"}</p></div></div>}
              {shippingClass && <div className="flex items-start gap-3 rounded-xl bg-[#f5f8f3] px-3 py-3"><Truck size={18} className="mt-0.5 shrink-0 text-[#527451]" aria-hidden="true" /><div><p className="text-xs font-bold text-[#527451]">শিপিং শ্রেণি</p><p className="mt-1 text-sm text-[#34483b]">{shippingLabels[shippingClass] || shippingClass}</p></div></div>}
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">ডেলিভারি চার্জ ও চূড়ান্ত সরবরাহের শর্ত অর্ডারের আগে checkout-এ যাচাই করুন।</p>
          </Section>
        )}
      </div>
    </section>
  );
}
