"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, History } from "lucide-react";

const STORAGE_KEY = "agriva:last-visited-public-route";
const LABELS: Array<[string, string]> = [
  ["/marketplace", "মার্কেটপ্লেস"],
  ["/plant-market", "গাছ ও চারা"],
  ["/sell-harvest", "ফসল বিক্রি"],
  ["/buyer-demands", "ক্রেতার চাহিদা"],
  ["/farms", "আমার খামার"],
  ["/tools", "কৃষি সহায়তা"],
  ["/crop-disease", "ফসলের রোগ সহায়তা"],
  ["/weather", "আবহাওয়া"],
  ["/crop-calendar", "ফসল ক্যালেন্ডার"],
  ["/agriculture-calculators", "কৃষি ক্যালকুলেটর"],
  ["/jobs", "কৃষি কাজ ও চাকরি"],
  ["/learn", "শেখার কেন্দ্র"],
  ["/blog", "কৃষি ব্লগ"],
  ["/articles", "কৃষি আর্টিকেল"],
  ["/garden", "আমার বাগান"],
  ["/transport", "কৃষি পরিবহন"],
  ["/krishi-bazar", "কৃষি বাজার"],
  ["/impact", "Green Impact"],
  ["/green-living", "Green Living"],
  ["/green-exchange", "Green Exchange"],
];
const ALLOWED_PREFIXES = LABELS.map(([prefix]) => prefix);

function isSafeStoredPath(path: string) {
  return path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("?") &&
    !path.includes("#") &&
    ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix + "/"));
}

function getLabel(path: string) {
  return LABELS.find(([prefix]) => path === prefix || path.startsWith(prefix + "/"))?.[1] ?? "আপনার আগের সেবা";
}

export default function ContinueWhereLeftOff() {
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && isSafeStoredPath(saved)) setPath(saved);
    } catch {
      // This is an optional convenience; dashboard remains usable without storage.
    }
  }, []);

  if (!path) return null;

  return (
    <section aria-labelledby="continue-where-left-title" className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-5">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><History size={21} aria-hidden="true" /></span>
        <div>
          <p className="text-xs font-bold text-emerald-800">CONTINUE WHERE YOU LEFT OFF</p>
          <h2 id="continue-where-left-title" className="mt-1 text-lg font-extrabold text-slate-900">আগের কাজটি চালিয়ে যান</h2>
          <p className="mt-1 text-sm text-slate-600">সর্বশেষ দেখা সেবা: <span className="font-bold">{getLabel(path)}</span></p>
        </div>
      </div>
      <Link href={path} className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 sm:mt-0">আবার খুলুন <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  );
}
