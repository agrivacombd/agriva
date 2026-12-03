import Link from "next/link";
import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAgrivaRoleDescription, getAgrivaRoleLabel, normalizeAgrivaRole, type AgrivaRole } from "@/lib/auth/roles";
import {
  ArrowRight, BookOpen, BriefcaseBusiness, Flower2,
  GraduationCap, Leaf, Search, ShoppingBasket, Sprout, Store, Truck, Wheat,
  UserRound, Handshake,
} from "lucide-react";

export const metadata: Metadata = {
  title: "সব সেবা | AGRIVA",
  description: "কেনাকাটা, ফসল বিক্রি, খামার, কৃষি সহায়তা, চাকরি, পরিবহন ও শেখার সব AGRIVA সেবা এক জায়গায় খুঁজুন।",
  alternates: { canonical: "/services" },
};

const journeys = [
  { title: "আমি কৃষক", description: "ফসল বিক্রি, খামার দেখা ও কৃষি সহায়তা নিন।", icon: Wheat, href: "/sell-harvest", links: [{ label: "ফসল বিক্রি", href: "/sell-harvest" }, { label: "আমার খামার", href: "/farms" }, { label: "ক্রেতার চাহিদা", href: "/buyer-demands" }] },
  { title: "আমি ক্রেতা", description: "বীজ, কৃষি উপকরণ, গাছ ও ফসল খুঁজুন।", icon: ShoppingBasket, href: "/marketplace", links: [{ label: "পণ্য কিনুন", href: "/marketplace" }, { label: "গাছ ও চারা", href: "/plant-market" }, { label: "আমার অর্ডার", href: "/orders" }] },
  { title: "আমি বিক্রেতা", description: "বিক্রি শুরু করতে আবেদন করুন এবং পরের ধাপ জানুন।", icon: Store, href: "/become-a-seller", links: [{ label: "Marketplace-এ বিক্রি", href: "/sell-on-marketplace" }, { label: "গাছ ও চারা বিক্রি", href: "/sell-on-plant-market" }, { label: "বিক্রেতা হওয়ার নিয়ম", href: "/become-a-seller" }] },
  { title: "আমি পরিবহন সেবাদাতা", description: "কৃষিপণ্য পরিবহনের সেবা ও বুকিং দেখুন।", icon: Truck, href: "/transport", links: [{ label: "পরিবহন সেবা", href: "/transport" }] },
  { title: "আমি চাকরি খুঁজছি", description: "কৃষি ও সংশ্লিষ্ট কাজ খুঁজুন, CV তৈরি করুন।", icon: BriefcaseBusiness, href: "/jobs", links: [{ label: "চাকরি খুঁজুন", href: "/jobs" }, { label: "CV তৈরি", href: "/jobs/cv-builder" }] },
  { title: "আমি নিয়োগ দিতে চাই", description: "কৃষি খাতে নিয়োগের সেবা ও সুযোগ দেখুন।", icon: Handshake, href: "/jobs", links: [{ label: "চাকরির সেবা", href: "/jobs" }] },
  { title: "আমি শিক্ষার্থী / কৃষিবিদ", description: "কৃষি বিষয়ে শিখুন, গাইড ও টুলস ব্যবহার করুন।", icon: GraduationCap, href: "/learn", links: [{ label: "শেখার কেন্দ্র", href: "/learn" }, { label: "কৃষি টুলস", href: "/tools" }, { label: "কৃষি গাইড", href: "/blog" }] },
  { title: "আমি বাগান করি", description: "ছাদবাগান, গাছ ও পরিচর্যার সেবা খুঁজুন।", icon: Flower2, href: "/garden", links: [{ label: "আমার বাগান", href: "/garden" }, { label: "গাছ ও চারা কিনুন", href: "/plant-market" }] },
];

const roleStartActions: Record<AgrivaRole, { label: string; href: string }> = {
  farmer: { label: "ফসল বিক্রি বা খামারের কাজ", href: "/sell-harvest" },
  buyer: { label: "পণ্য খুঁজুন", href: "/marketplace" },
  seller: { label: "বিক্রেতা হিসেবে আবেদন", href: "/become-a-seller" },
  reseller: { label: "রিসেলার কাজ দেখুন", href: "/reseller/dashboard" },
  transport: { label: "পরিবহন সেবা দেখুন", href: "/transport" },
  job_seeker: { label: "চাকরি খুঁজুন", href: "/jobs" },
  worker: { label: "কাজের সুযোগ দেখুন", href: "/jobs" },
  employer: { label: "নিয়োগের সেবা দেখুন", href: "/jobs" },
  student: { label: "শেখা শুরু করুন", href: "/learn" },
  educator: { label: "শেখার কেন্দ্র খুলুন", href: "/learn" },
  expert: { label: "কৃষি জ্ঞান দেখুন", href: "/learn" },
  agriculturist: { label: "কৃষি জ্ঞান দেখুন", href: "/learn" },
  rooftop_gardener: { label: "আমার বাগান দেখুন", href: "/garden" },
  organization: { label: "প্রতিষ্ঠানের সেবা দেখুন", href: "/become-a-seller" },
  admin: { label: "অ্যাডমিন প্যানেল", href: "/admin" },
};

const serviceGroups = [
  { id: "buy", title: "কেনাকাটা ও অর্ডার", intro: "কৃষিপণ্য, বীজ, গাছ বা পাইকারি পণ্য খুঁজুন।", icon: ShoppingBasket, items: [
    ["মার্কেটপ্লেস", "কৃষিপণ্য ও উপকরণ কিনুন", "/marketplace"],
    ["গাছ ও চারা", "Plant Market-এ গাছ খুঁজুন", "/plant-market"],
    ["পাইকারি অর্ডার", "বড় পরিমাণে পণ্য সংগ্রহ", "/bulk-orders"],
    ["কাস্টম অর্ডার", "বিশেষ পণ্যের চাহিদা জানান", "/custom-order"],
    ["ক্রেতার চাহিদা", "চাহিদা বোর্ড ও RFQ দেখুন", "/buyer-demands"],
    ["আমার অর্ডার", "অর্ডারের অবস্থা দেখুন", "/orders"],
  ] },
  { id: "sell", title: "ফসল বিক্রি ও ব্যবসা", intro: "ফসল বিক্রি করুন বা অনলাইনে ব্যবসা শুরু করুন।", icon: Store, items: [
    ["ফসল বিক্রি", "নিজের ফসলের তালিকা দিন", "/sell-harvest"],
    ["বিক্রেতা হিসেবে শুরু", "Marketplace বিক্রির আবেদন", "/sell-on-marketplace"],
    ["গাছ ও চারা বিক্রি", "Plant Market বিক্রির আবেদন", "/sell-on-plant-market"],
    ["বিক্রেতা হওয়ার নিয়ম", "আবেদন ও পরের ধাপ জানুন", "/become-a-seller"],
    ["ক্রেতার চাহিদা", "পণ্যের চাহিদা খুঁজুন", "/buyer-demands"],
  ] },
  { id: "farm", title: "কৃষি ও খামার", intro: "খামার, ফসল, আবহাওয়া ও হিসাবের সহায়তা নিন।", icon: Sprout, items: [
    ["আমার খামার", "খামারের তথ্য ও কাজ", "/farms"],
    ["ফসলের রোগ সহায়তা", "লক্ষণ বুঝে করণীয় জানুন", "/crop-disease"],
    ["আবহাওয়া", "কাজের পরিকল্পনায় আবহাওয়া দেখুন", "/weather"],
    ["ফসল ক্যালেন্ডার", "মৌসুম অনুযায়ী কাজ জানুন", "/crop-calendar"],
    ["কৃষি ক্যালকুলেটর", "বীজ, সার ও খরচ হিসাব করুন", "/agriculture-calculators"],
    ["কৃষি সহায়তা", "সব টুলস এক জায়গায়", "/tools"],
  ] },
  { id: "work", title: "চাকরি ও পরিবহন", intro: "কাজ খুঁজুন, CV তৈরি করুন বা পরিবহন সেবা নিন।", icon: Truck, items: [
    ["কৃষি চাকরি", "চাকরি ও কাজের সুযোগ", "/jobs"],
    ["CV তৈরি", "নিজের CV প্রস্তুত করুন", "/jobs/cv-builder"],
    ["পরিবহন", "কৃষিপণ্য পরিবহনের সেবা", "/transport"],
  ] },
  { id: "learn", title: "শেখা ও কৃষি তথ্য", intro: "সহজ ভাষায় কৃষি জ্ঞান ও প্রয়োজনীয় তথ্য পড়ুন।", icon: BookOpen, items: [
    ["শেখার কেন্দ্র", "কৃষি বিষয়ে শিখুন", "/learn"],
    ["কৃষি ব্লগ", "গাইড ও ব্যবহারিক লেখা", "/blog"],
    ["কৃষি আর্টিকেল", "বিষয়ভিত্তিক লেখা", "/articles"],
    ["গাছ ও উদ্ভিদ বিজ্ঞান", "গাছের পরিচয় ও যত্ন", "/learn/plant-science"],
  ] },
  { id: "garden", title: "বাগান ও সবুজ জীবন", intro: "বাগান, গাছপালা ও সবুজ উদ্যোগের সেবা।", icon: Flower2, items: [
    ["আমার বাগান", "নিজের বাগানের কাজ", "/garden"],
    ["গাছ ও চারা", "গাছ কিনুন ও দেখুন", "/plant-market"],
    ["Green Living", "সবুজ জীবনযাপনের ধারণা", "/green-living"],
    ["Green Impact", "সবুজ কার্যক্রমের প্রভাব", "/impact"],
  ] },
  { id: "account", title: "আমার AGRIVA", intro: "আপনার অ্যাকাউন্ট, কাজ ও সহায়তা।", icon: UserRound, items: [
    ["আমার ড্যাশবোর্ড", "নিজের কাজ ও ভূমিকা দেখুন", "/dashboard"],
    ["প্রোফাইল", "তথ্য ও ভূমিকা পরিচালনা", "/profile"],
    ["পরিচয় যাচাই", "আবেদন ও যাচাইয়ের অবস্থা", "/account/verification"],
    ["সহায়তা", "AGRIVA টিমের সঙ্গে যোগাযোগ", "/contact-us"],
  ] },
];

export default async function ServicesPage() {
  let selectedRoles: AgrivaRole[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const [{ data: profile }, { data: memberships }] = await Promise.all([
        supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
        supabase.from("user_role_memberships").select("role").eq("user_id", user.id),
      ]);
      const memberRoles = (memberships ?? [])
        .map((item) => normalizeAgrivaRole(item.role))
        .filter((role): role is AgrivaRole => role !== null);
      const legacyRole = normalizeAgrivaRole(profile?.role);
      selectedRoles = Array.from(new Set(memberRoles.length ? memberRoles : legacyRole ? [legacyRole] : []));
    }
  } catch {
    // Keep the public service directory available if optional personalization fails.
  }

  return (
    <main id="main-content" className="min-h-screen bg-[#f7f9f4] px-4 py-8 text-[#173629] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-2 text-xs font-bold text-emerald-800"><Leaf size={15} aria-hidden="true" /> AGRIVA · আপনার প্রয়োজনের সেবা</span>
          <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-5xl">আপনার প্রয়োজনের সেবা খুঁজুন</h1>
          <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">কী করতে চান, সেটি বেছে নিন। প্রয়োজন হলে সরাসরি সেবার নামও খুঁজতে পারেন।</p>
          <form action="/search" method="get" role="search" className="mx-auto mt-6 flex max-w-2xl items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-2 shadow-sm focus-within:ring-2 focus-within:ring-emerald-600">
            <Search className="ml-2 shrink-0 text-slate-400" size={20} aria-hidden="true" />
            <input name="q" type="search" maxLength={160} placeholder="যে পণ্য, সেবা বা তথ্য খুঁজছেন লিখুন..." aria-label="AGRIVA-তে খুঁজুন" className="min-h-11 min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-slate-400 sm:text-base" />
            <button type="submit" className="min-h-11 rounded-xl bg-emerald-800 px-5 text-sm font-bold text-white hover:bg-emerald-900">খুঁজুন</button>
          </form>
        </header>

        {selectedRoles.length > 0 && (
          <section aria-labelledby="personal-start-title" className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6">
            <div className="mb-4">
              <p className="text-xs font-black text-emerald-800">SMART START</p>
              <h2 id="personal-start-title" className="mt-1 text-xl font-black sm:text-2xl">আপনার নির্বাচিত কাজ থেকে শুরু করুন</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">এগুলো আপনার বেছে নেওয়া ভূমিকার শর্টকাট। পরিচয় যাচাই বা বিশেষ কাজের অনুমতি আলাদাভাবে নির্ধারিত হয়।</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectedRoles.map((role) => {
                const action = roleStartActions[role];
                return (
                  <article key={role} className="rounded-xl border border-emerald-100 bg-white p-4">
                    <p className="text-sm font-extrabold text-emerald-950">{getAgrivaRoleLabel(role) ?? role}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">{getAgrivaRoleDescription(role) ?? "আপনার প্রয়োজনীয় সেবা"}</p>
                    <Link href={action.href} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2">{action.label}<ArrowRight size={15} aria-hidden="true" /></Link>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section aria-labelledby="journey-title" className="mt-10 sm:mt-14">
          <div className="mb-5"><p className="text-xs font-black text-emerald-700">আপনার কাজের পথ</p><h2 id="journey-title" className="mt-2 text-2xl font-black sm:text-3xl">আপনি কোন কাজটি করতে চান?</h2></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {journeys.map(({ title, description, icon: Icon, href, links }) => (
              <article key={title} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <Link href={href} className="flex flex-1 flex-col rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><Icon size={24} aria-hidden="true" /></span>
                  <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                  <span className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-emerald-800">শুরু করুন <ArrowRight size={15} aria-hidden="true" /></span>
                </Link>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {links.map((item) => <Link key={item.href + item.label} href={item.href} className="inline-flex min-h-10 items-center rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900">{item.label}</Link>)}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="service-list-title" className="mt-12">
          <div className="mb-5"><p className="text-xs font-black text-emerald-700">সেবার তালিকা</p><h2 id="service-list-title" className="mt-2 text-2xl font-black sm:text-3xl">সব সেবা এক জায়গায়</h2><p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">প্রতিটি সেবার নামের নিচে কী কাজে লাগবে তা লেখা আছে। কোনো সেবা ব্যবহার করতে আলাদা অনুমোদন লাগলে সংশ্লিষ্ট পেজে তা জানানো হবে।</p></div>
          <div className="grid gap-5 lg:grid-cols-2">
            {serviceGroups.map(({ id, title, intro, icon: Icon, items }) => (
              <section key={id} id={id} aria-labelledby={id + "-title"} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><Icon size={22} aria-hidden="true" /></span><div><h3 id={id + "-title"} className="text-lg font-black">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{intro}</p></div></div>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {items.map(([label, description, href]) => (
                    <li key={href + label}><Link href={href} className="group flex min-h-14 items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-3 transition hover:border-emerald-200 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"><span className="min-w-0"><span className="block text-sm font-bold text-slate-800">{label}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span></span><ArrowRight size={16} className="shrink-0 text-emerald-800 transition group-hover:translate-x-0.5" aria-hidden="true" /></Link></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
        <footer className="mt-10 rounded-2xl bg-[#123f30] p-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-7">
          <div><h2 className="text-lg font-extrabold">কোনো সেবা খুঁজে পাচ্ছেন না?</h2><p className="mt-1 text-sm leading-6 text-emerald-50/80">AGRIVA সহায়তা টিম আপনাকে সঠিক জায়গা খুঁজে পেতে সাহায্য করবে।</p></div>
          <Link href="/contact-us" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-bold text-emerald-950 sm:mt-0">সহায়তা নিন</Link>
        </footer>
      </div>
    </main>
  );
}
