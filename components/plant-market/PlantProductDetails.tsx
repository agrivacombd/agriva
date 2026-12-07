import type { ReactNode } from "react";
import { BookOpen, Check, ChevronDown, Droplets, Flower2, Leaf, Package, Ruler, Sprout, Sun, Truck } from "lucide-react";

type Props = {
  name: string;
  category?: string | null;
  brand?: string | null;
  origin?: string | null;
  priceLabel: string;
  stockLabel: string;
  unitLabel?: string | null;
  stock?: number | null;
  highlights?: string[] | null;
  description: string;
  descriptionText: string;
  scientificName?: string | null;
  plantSize?: string | null;
  potSize?: string | null;
  plantAge?: string | null;
  sunlight?: string | null;
  watering?: string | null;
  floweringSeason?: string | null;
  usageInstructions?: string | null;
  deliveryArea?: string | null;
};

const rowClass = "flex items-start gap-3 rounded-xl bg-[#f5f8f3] px-3 py-3";
const labelClass = "text-xs font-bold text-[#527451]";
const valueClass = "mt-0.5 break-words text-sm leading-6 text-[#34483b]";

function AccordionSection({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-slate-200 bg-white open:bg-[#fffefa]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 marker:hidden [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-sm font-extrabold text-[#173629]">{title}</span>
          {subtitle && <span className="mt-0.5 block truncate text-xs text-slate-500">{subtitle}</span>}
        </span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-emerald-800 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-100 px-4 py-4">{children}</div>
    </details>
  );
}

export default function PlantProductDetails({
  name, category, brand, origin, priceLabel, stockLabel, unitLabel, stock, highlights,
  description, descriptionText, scientificName, plantSize, potSize, plantAge,
  sunlight, watering, floweringSeason, usageInstructions, deliveryArea,
}: Props) {
  const text = descriptionText.replace(/\s+/g, " ").trim();
  const preview = text.length > 180 ? text.slice(0, 177).replace(/\s+\S*$/, "") + "…" : text;
  const careItems = [
    ["সূর্যালোক", sunlight, Sun],
    ["পানি দেওয়ার নিয়ম", watering, Droplets],
    ["ফুলের মৌসুম", floweringSeason, Flower2],
    ["ব্যবহার ও পরিচর্যার নির্দেশনা", usageInstructions, BookOpen],
  ].filter((item) => item[1]);
  const specItems = [
    ["বৈজ্ঞানিক নাম", scientificName, Leaf],
    ["গাছের উচ্চতা / সাইজ", plantSize, Ruler],
    ["টবের সাইজ", potSize, Package],
    ["গাছের বয়স", plantAge, Sprout],
    ["উৎপত্তিস্থল", origin, Leaf],
  ].filter((item) => item[1]);
  return (
    <section id="product-details" aria-labelledby="plant-product-details-heading" className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Product information</p>
        <h2 id="plant-product-details-heading" className="mt-1 text-xl font-extrabold text-slate-950 sm:text-2xl">পণ্যের বিস্তারিত তথ্য</h2>
        <p className="mt-1 text-xs text-slate-500">প্রয়োজনীয় তথ্য দেখতে প্রতিটি অংশ খুলুন।</p>
      </div>
      <div className="space-y-2.5">
        <AccordionSection title="পণ্যের পরিচিতি" subtitle={preview || "বিস্তারিত বিবরণ দেখুন"}>
          {description ? (
            <div id="product-description" className="scroll-mt-28 break-words text-sm leading-7 text-slate-700 [&_h2]:my-3 [&_h2]:text-base [&_h2]:font-extrabold [&_h3]:my-2 [&_h3]:font-bold [&_p]:my-2 [&_p]:leading-7 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-300 [&_blockquote]:pl-3 [&_a]:font-semibold [&_a]:text-emerald-800 [&_a]:underline" dangerouslySetInnerHTML={{ __html: description }} />
          ) : <p id="product-description" className="text-sm leading-7 text-slate-600">পণ্যের বিস্তারিত বিবরণ এখনো যুক্ত হয়নি। অর্ডারের আগে বিক্রেতার কাছ থেকে তথ্য নিশ্চিত করুন।</p>}
        </AccordionSection>
        {careItems.length > 0 && (
          <AccordionSection title="যত্ন ও পরিচর্যা" subtitle="আলো, পানি ও পরিচর্যার তথ্য">
            <div className="grid gap-2 sm:grid-cols-2">
              {careItems.map(([label, value, Icon]) => {
                const ItemIcon = Icon as typeof Sun;
                return <div key={String(label)} className={rowClass}><ItemIcon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#527451]" /><div><p className={labelClass}>{label as string}</p><p className={valueClass}>{value as string}</p></div></div>;
              })}
            </div>
          </AccordionSection>
        )}
        <AccordionSection title="পণ্যের বৈশিষ্ট্য" subtitle="গাছের পরিচিতি, আকার, মূল্য ও প্রাপ্যতা">
          <dl className="grid gap-2 sm:grid-cols-2">
            <div className={rowClass}><div><dt className={labelClass}>পণ্যের নাম</dt><dd className={valueClass}>{name}</dd></div></div>
            {category && <div className={rowClass}><div><dt className={labelClass}>ক্যাটাগরি</dt><dd className={valueClass}>{category}</dd></div></div>}
            {brand && <div className={rowClass}><div><dt className={labelClass}>ব্র্যান্ড</dt><dd className={valueClass}>{brand}</dd></div></div>}
            <div className={rowClass}><div><dt className={labelClass}>মূল্য</dt><dd className={valueClass}>{priceLabel}</dd></div></div>
            <div className={rowClass}><div><dt className={labelClass}>প্রাপ্যতা</dt><dd className={valueClass}>{stockLabel}</dd></div></div>
            {stock != null && <div className={rowClass}><div><dt className={labelClass}>মজুত</dt><dd className={valueClass}>{stock.toLocaleString("bn-BD")}{unitLabel ? " " + unitLabel : ""}</dd></div></div>}
            {unitLabel && <div className={rowClass}><div><dt className={labelClass}>বিক্রির একক</dt><dd className={valueClass}>{unitLabel}</dd></div></div>}
            {specItems.map(([label, value, Icon]) => {
              const ItemIcon = Icon as typeof Ruler;
              return <div key={String(label)} className={rowClass}><ItemIcon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#527451]" /><div><dt className={labelClass}>{label as string}</dt><dd className={valueClass}>{value as string}</dd></div></div>;
            })}
          </dl>
          {highlights && highlights.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-extrabold text-slate-900">মূল বৈশিষ্ট্য</h3>
              <ul className="mt-2 grid gap-2 text-sm leading-6 text-slate-700 sm:grid-cols-2">
                {highlights.slice(0, 8).map((item) => <li key={item} className="flex min-w-0 gap-2"><Check size={16} className="mt-1 shrink-0 text-emerald-700" aria-hidden="true" /><span className="break-words">{item}</span></li>)}
              </ul>
            </div>
          )}
        </AccordionSection>
        {deliveryArea && (
          <AccordionSection title="ডেলিভারি তথ্য" subtitle="বিক্রেতার দেওয়া ডেলিভারি এলাকা">
            <div className={rowClass}><Truck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#527451]" /><div><p className={labelClass}>ডেলিভারি এলাকা</p><p className={valueClass}>{deliveryArea}</p></div></div>
          </AccordionSection>
        )}
      </div>
    </section>
  );
}
