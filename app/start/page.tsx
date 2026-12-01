import Link from "next/link";
import type { Metadata } from "next";
import {
  Sprout, ShoppingBasket, Wheat, Store, Truck, Briefcase,
  GraduationCap, Users, ArrowRight, Search, BookOpen,
} from "lucide-react";

export const metadata: Metadata = {
  title: "কী করতে চান? | AGRIVA",
  description:
    "কৃষক, ক্রেতা, বিক্রেতা, পাইকার, চাকরিপ্রার্থী ও পরিবহন সেবাদাতার জন্য AGRIVA-র প্রয়োজনীয় সেবা সহজে খুঁজে নিন।",
  alternates: { canonical: "/start" },
};

const journeys = [
  {
    title: "আমি কৃষক",
    description: "ফসল বিক্রি, ক্রেতার চাহিদা দেখা, খামারের হিসাব ও কৃষি সহায়তা নিন।",
    href: "/dashboard/farmer",
    actions: [{ label: "ফসল বিক্রি", href: "/sell-harvest" }, { label: "ক্রেতার চাহিদা", href: "/buyer-demands" }, { label: "আমার খামার", href: "/farms" }],
    icon: Sprout,
    tone: "bg-emerald-50 text-emerald-800",
  },
  {
    title: "আমি ক্রেতা",
    description: "বীজ, কৃষি উপকরণ, গাছ বা সরাসরি কৃষকের ফসল খুঁজুন।",
    href: "/marketplace",
    actions: [{ label: "পণ্য কিনুন", href: "/marketplace" }, { label: "ফসল খুঁজুন", href: "/sell-harvest" }],
    icon: ShoppingBasket,
    tone: "bg-sky-50 text-sky-800",
  },
  {
    title: "আমি বিক্রেতা",
    description: "নিজের পণ্য প্রকাশ করুন, অর্ডার ও বিক্রির কাজ পরিচালনা করুন।",
    href: "/sell-on-marketplace",
    actions: [{ label: "বিক্রেতা হিসেবে শুরু", href: "/sell-on-marketplace" }, { label: "Plant Market", href: "/sell-on-plant-market" }, { label: "Seller Dashboard", href: "/dashboard" }],
    icon: Store,
    tone: "bg-amber-50 text-amber-800",
  },
  {
    title: "আমি পাইকার / ব্যবসায়ী",
    description: "বাল্ক চাহিদা দিন, কোটেশন তুলনা করুন এবং ব্যবসার অর্ডার পরিচালনা করুন।",
    href: "/custom-order",
    actions: [{ label: "কাস্টম অর্ডার", href: "/custom-order" }, { label: "বাল্ক অর্ডার", href: "/bulk-orders" }],
    icon: Wheat,
    tone: "bg-lime-50 text-lime-800",
  },
  {
    title: "আমি পরিবহন সেবাদাতা",
    description: "কৃষিপণ্য পরিবহনের কাজ ও বুকিংয়ের সুযোগ খুঁজুন।",
    href: "/transport",
    actions: [{ label: "পরিবহন সেবা", href: "/transport" }],
    icon: Truck,
    tone: "bg-indigo-50 text-indigo-800",
  },
  {
    title: "আমি চাকরি খুঁজছি",
    description: "কৃষি ও সংশ্লিষ্ট কাজ খুঁজুন, নিজের CV তৈরি করুন।",
    href: "/jobs",
    actions: [{ label: "চাকরি খুঁজুন", href: "/jobs" }, { label: "CV তৈরি", href: "/jobs/cv-builder" }],
    icon: Briefcase,
    tone: "bg-violet-50 text-violet-800",
  },
  {
    title: "আমি নিয়োগ দিতে চাই",
    description: "কৃষি কাজের জন্য কর্মী খুঁজুন এবং চাকরির সুযোগ প্রকাশ করুন।",
    href: "/jobs/post",
    actions: [{ label: "চাকরি পোস্ট করুন", href: "/jobs/post" }, { label: "চাকরি ব্যবস্থাপনা", href: "/dashboard" }],
    icon: Users,
    tone: "bg-orange-50 text-orange-800",
  },
  {
    title: "আমি শিক্ষার্থী / কৃষিবিদ",
    description: "কৃষি গাইড পড়ুন, টুলস ব্যবহার করুন এবং ব্যবহারিক জ্ঞান বাড়ান।",
    href: "/learn",
    actions: [{ label: "কৃষি গাইড", href: "/learn" }, { label: "কৃষি টুলস", href: "/agriculture-calculators" }],
    icon: GraduationCap,
    tone: "bg-teal-50 text-teal-800",
  },
];

const quickLinks = [
  { label: "বীজ ও কৃষি পণ্য", href: "/marketplace" },
  { label: "গাছ ও Plant Market", href: "/plant-market" },
  { label: "ফসল বিক্রি", href: "/sell-harvest" },
  { label: "ক্রেতার চাহিদা", href: "/buyer-demands" },
  { label: "খামার ব্যবস্থাপনা", href: "/farms" },
  { label: "কৃষি আবহাওয়া", href: "/weather" },
  { label: "ফসলের রোগ সহায়তা", href: "/crop-disease" },
  { label: "কৃষি ক্যালকুলেটর", href: "/agriculture-calculators" },
];

export default function StartPage() {
  return (
    <main className="min-h-screen bg-[#f7f9f4] px-4 py-8 text-[#173629] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-2 text-xs font-bold text-emerald-800">
            <Sprout size={15} /> AGRIVA · Grow Together. Prosper Together.
          </span>
          <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-5xl">আপনি কী করতে চান?</h1>
          <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
            আপনার প্রয়োজন অনুযায়ী একটি পথ বেছে নিন। একই AGRIVA অ্যাকাউন্ট দিয়ে একাধিক ভূমিকার কাজ করতে পারবেন।
          </p>
          <form action="/search" method="get" role="search" className="mx-auto mt-6 flex max-w-2xl items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-2 shadow-sm focus-within:ring-2 focus-within:ring-emerald-600">
            <Search className="ml-2 shrink-0 text-slate-400" size={20} aria-hidden="true" />
            <input name="q" type="search" maxLength={160} placeholder="যে পণ্য, সেবা বা তথ্য খুঁজছেন লিখুন..." aria-label="AGRIVA-তে খুঁজুন" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-slate-400 sm:text-base" />
            <button type="submit" className="min-h-11 rounded-xl bg-emerald-800 px-5 text-sm font-bold text-white hover:bg-emerald-900">খুঁজুন</button>
          </form>
        </div>

        <section aria-labelledby="journey-title" className="mt-10 sm:mt-14">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">আপনার কাজের পথ</p>
              <h2 id="journey-title" className="mt-2 text-2xl font-black sm:text-3xl">আপনার পরিচয় বা প্রয়োজন বেছে নিন</h2>
            </div>
            <Link href="/profile" className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-emerald-800 hover:text-emerald-950">আমার অ্যাকাউন্ট <ArrowRight size={16} /></Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {journeys.map(({ title, description, href, actions, icon: Icon, tone }) => (
              <article key={title} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
                <Link href={href} className="group flex flex-1 flex-col rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
                  <span className={`grid h-12 w-12 place-items-center rounded-xl ${tone}`}><Icon size={24} aria-hidden="true" /></span>
                  <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-800">শুরু করুন <ArrowRight size={15} /></span>
                </Link>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {actions.map((action) => <Link key={action.href + action.label} href={action.href} className="inline-flex min-h-9 items-center rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900">{action.label}</Link>)}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="quick-title" className="mt-10 rounded-2xl border border-emerald-100 bg-white p-5 sm:mt-14 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><BookOpen size={22} /></span>
            <div><h2 id="quick-title" className="text-xl font-black">সরাসরি প্রয়োজনীয় সেবায় যান</h2><p className="mt-1 text-sm text-slate-500">ভূমিকা না বেছে সরাসরি সেবা খুলতে পারেন।</p></div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {quickLinks.map((item) => <Link key={item.href} href={item.href} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-900"><span>{item.label}</span><ArrowRight size={15} className="shrink-0" /></Link>)}
          </div>
        </section>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl bg-[#123f30] p-5 text-white sm:flex-row sm:p-7">
          <div><h2 className="text-lg font-extrabold">কোনো সাহায্য দরকার?</h2><p className="mt-1 text-sm text-emerald-50/80">AGRIVA সহায়তা টিমের সঙ্গে যোগাযোগ করুন।</p></div>
          <div className="flex flex-wrap gap-2">
            <Link href="/contact-us" className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 py-2 text-sm font-bold text-emerald-950">যোগাযোগ করুন</Link>
            <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-white/30 px-4 py-2 text-sm font-bold text-white hover:bg-white/10">হোমে ফিরুন</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
