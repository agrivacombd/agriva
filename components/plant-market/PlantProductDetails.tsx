"use client";

import { useMemo } from "react";
import { ChevronDown, Droplets, Flower2, Leaf, Package, Ruler, Sprout, Sun, Truck } from "lucide-react";

type Props = {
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
  origin?: string | null;
  deliveryArea?: string | null;
};

const rowClass = "flex items-start gap-3 rounded-xl bg-[#f5f8f3] px-3 py-3";
const labelClass = "text-xs font-bold text-[#527451]";
const valueClass = "mt-0.5 text-sm leading-6 text-[#34483b]";

function AccordionSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-2xl border border-[#e3eae1] bg-white open:bg-[#fffefa]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 marker:hidden [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-sm font-extrabold text-[#173629]">{title}</span>
          {subtitle && <span className="mt-0.5 block truncate text-xs text-slate-500">{subtitle}</span>}
        </span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-[#527451] transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-[#edf1eb] px-4 py-4">{children}</div>
    </details>
  );
}

export default function PlantProductDetails({
  description,
  descriptionText,
  scientificName,
  plantSize,
  potSize,
  plantAge,
  sunlight,
  watering,
  floweringSeason,
  usageInstructions,
  origin,
  deliveryArea,
}: Props) {
  const preview = useMemo(() => {
    const text = descriptionText.replace(/\s+/g, " ").trim();
    return text.length > 180 ? text.slice(0, 177).replace(/\s+\S*$/, "") + "…" : text;
  }, [descriptionText]);

  const careItems = [
    ["সূর্যালোক", sunlight, Sun],
    ["পানি দেওয়ার নিয়ম", watering, Droplets],
    ["ফুলের মৌসুম", floweringSeason, Flower2],
    ["ব্যবহার ও পরিচর্যার নির্দেশনা", usageInstructions, Sprout],
  ].filter((item) => item[1]);

  const specItems = [
    ["বৈজ্ঞানিক নাম", scientificName, Leaf],
    ["গাছের উচ্চতা / সাইজ", plantSize, Ruler],
    ["টবের সাইজ", potSize, Package],
    ["গাছের বয়স", plantAge, Sprout],
    ["উৎপত্তিস্থল", origin, Leaf],
  ].filter((item) => item[1]);

  const hasAny = Boolean(description || careItems.length || specItems.length || deliveryArea);
  if (!hasAny) return null;

  return (
    <section id="plant-product-details" aria-label="পণ্যের বিস্তারিত বিবরণ" className="mt-6 scroll-mt-24 rounded-3xl border border-[#e1e9e2] bg-[#fffefa] p-4 shadow-sm sm:p-6">
      <div className="mb-4">
        <p className="text-xs font-extrabold uppercase tracking-[.14em] text-emerald-700">PRODUCT INFORMATION</p>
        <h2 className="mt-1 text-xl font-black text-[#173629] sm:text-2xl">পণ্যের বিবরণ</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">প্রয়োজনীয় তথ্য দেখতে প্রতিটি অংশ খুলুন।</p>
      </div>
      <div className="space-y-2.5">
        {description && (
          <AccordionSection title="পণ্যের পরিচিতি" subtitle={preview || "বিস্তারিত বিবরণ দেখুন"}>
            <div className="break-words text-sm leading-7 text-slate-700 [&_h2]:my-3 [&_h2]:text-base [&_h2]:font-extrabold [&_h3]:my-2 [&_h3]:font-bold [&_p]:my-2 [&_p]:leading-7 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-300 [&_blockquote]:pl-3 [&_a]:font-semibold [&_a]:text-emerald-800 [&_a]:underline" dangerouslySetInnerHTML={{ __html: description }} />
          </AccordionSection>
        )}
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
        {specItems.length > 0 && (
          <AccordionSection title="পণ্যের বৈশিষ্ট্য" subtitle="আকার, বয়স ও অন্যান্য স্পেসিফিকেশন">
            <dl className="grid gap-2 sm:grid-cols-2">
              {specItems.map(([label, value, Icon]) => {
                const ItemIcon = Icon as typeof Ruler;
                return <div key={String(label)} className={rowClass}><ItemIcon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#527451]" /><div><dt className={labelClass}>{label as string}</dt><dd className={valueClass}>{value as string}</dd></div></div>;
              })}
            </dl>
          </AccordionSection>
        )}
        {deliveryArea && (
          <AccordionSection title="ডেলিভারি তথ্য" subtitle="বিক্রেতার দেওয়া ডেলিভারি এলাকা">
            <div className={rowClass}><Truck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#527451]" /><div><p className={labelClass}>ডেলিভারি এলাকা</p><p className={valueClass}>{deliveryArea}</p></div></div>
          </AccordionSection>
        )}
      </div>
    </section>
  );
}
