import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight, BookOpen, BriefcaseBusiness, ClipboardList, FileText,
  Flower2, GraduationCap, Package, ShieldCheck, ShoppingCart, Sprout,
  Store, Truck, Wheat,
} from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAgrivaRoleLabel, normalizeAgrivaRole, type AgrivaRole } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "আমার কাজ ও রেকর্ড | AGRIVA",
  description: "আপনার অর্ডার, খামার, পণ্য, আবেদন, বুকিং ও শেখার কাজের আসল অবস্থা এক জায়গা থেকে খুলুন।",
  robots: { index: false, follow: false },
};

type ActivityLink = { label: string; description: string; href: string; icon: LucideIcon };

const roleActivity: Record<AgrivaRole, ActivityLink[]> = {
  farmer: [
    { label: "কৃষক ড্যাশবোর্ড", description: "খামার, পণ্য, ডায়েরি ও কৃষক-সম্পর্কিত অর্ডার", href: "/dashboard/farmer", icon: Wheat },
    { label: "আমার খামার", description: "খামারের তথ্য ও ব্যবস্থাপনা", href: "/farms", icon: Sprout },
    { label: "ফসল বিক্রি", description: "ফসলের তালিকা ও বিক্রির কাজ", href: "/sell-harvest", icon: Store },
  ],
  buyer: [
    { label: "আমার অর্ডার", description: "অর্ডার ও পেমেন্টের বর্তমান অবস্থা", href: "/orders", icon: Package },
    { label: "ক্রেতার চাহিদা", description: "আপনার দেওয়া চাহিদা ও RFQ", href: "/buyer-demands", icon: ClipboardList },
    { label: "আমার কার্ট", description: "কেনাকাটার জন্য রাখা পণ্য", href: "/cart", icon: ShoppingCart },
  ],
  seller: [
    { label: "আবেদন ও যাচাই", description: "বিক্রেতা হওয়ার আবেদন ও যাচাইয়ের অবস্থা", href: "/account/verification", icon: ShieldCheck },
    { label: "আমার পণ্য", description: "অনুমোদিত হলে পণ্য ও স্টকের রেকর্ড", href: "/seller/products", icon: Package },
    { label: "বিক্রির অর্ডার", description: "অনুমোদিত হলে ক্রেতার অর্ডার", href: "/seller/orders", icon: ClipboardList },
  ],
  reseller: [
    { label: "রেফারেল ও কমিশন", description: "আপনার রেফারেল লিংক ও কমিশনের রেকর্ড", href: "/dashboard/reseller", icon: Store },
  ],
  transport: [
    { label: "বুকিং ও অফার", description: "আপনার পরিবহন অনুরোধ, বুকিং ও প্রস্তাব", href: "/transport", icon: Truck },
  ],
  job_seeker: [
    { label: "চাকরি ও আবেদন", description: "চাকরির সুযোগ খুঁজুন ও আবেদন দেখুন", href: "/jobs", icon: BriefcaseBusiness },
    { label: "আমার CV", description: "CV তৈরি ও হালনাগাদ করুন", href: "/jobs/cv-builder", icon: FileText },
  ],
  worker: [
    { label: "কাজের সুযোগ", description: "কৃষি খাতের কাজ খুঁজুন", href: "/jobs", icon: BriefcaseBusiness },
    { label: "আমার CV", description: "কাজের জন্য নিজের তথ্য প্রস্তুত করুন", href: "/jobs/cv-builder", icon: FileText },
  ],
  employer: [
    { label: "চাকরির পোস্ট", description: "জমা দেওয়া চাকরির পোস্ট ও পর্যালোচনার অবস্থা", href: "/jobs", icon: ClipboardList },
    { label: "চাকরি পোস্ট করুন", description: "নতুন সুযোগ জমা দিন; প্রকাশের আগে পর্যালোচনা হতে পারে", href: "/jobs/post", icon: BriefcaseBusiness },
  ],
  student: [
    { label: "শেখার কেন্দ্র", description: "কৃষি বিষয়ে শেখার উপকরণ", href: "/learn", icon: GraduationCap },
    { label: "কৃষি গাইড", description: "ব্যবহারিক লেখা ও নির্দেশনা", href: "/blog", icon: BookOpen },
  ],
  educator: [
    { label: "শেখার কেন্দ্র", description: "শিক্ষা ও প্রশিক্ষণের উপকরণ", href: "/learn", icon: GraduationCap },
    { label: "কৃষি গাইড", description: "কৃষি জ্ঞান ও প্রকাশিত লেখা", href: "/blog", icon: BookOpen },
  ],
  expert: [
    { label: "কৃষি জ্ঞান", description: "কৃষি গাইড ও শেখার উপকরণ", href: "/learn", icon: BookOpen },
    { label: "রোগ সহায়তা", description: "ফসলের রোগ সম্পর্কে তথ্য", href: "/crop-disease", icon: Sprout },
  ],
  agriculturist: [
    { label: "কৃষি জ্ঞান", description: "কৃষি গাইড ও শেখার উপকরণ", href: "/learn", icon: BookOpen },
    { label: "রোগ সহায়তা", description: "ফসলের রোগ সম্পর্কে তথ্য", href: "/crop-disease", icon: Sprout },
  ],
  rooftop_gardener: [
    { label: "আমার বাগান", description: "নিজের বাগান ও গাছের রেকর্ড", href: "/garden", icon: Flower2 },
    { label: "গাছ ও চারা", description: "Plant Market-এ গাছ দেখুন", href: "/plant-market", icon: Sprout },
    { label: "Plant Market বিক্রির আবেদন", description: "গাছ বিক্রির জন্য আলাদা যাচাই প্রয়োজন", href: "/sell-on-plant-market", icon: Store },
  ],
  organization: [
    { label: "প্রতিষ্ঠানের আবেদন", description: "ব্যবসা ও বিক্রির অনুমোদনের অবস্থা", href: "/account/verification", icon: ShieldCheck },
    { label: "পাইকারি অর্ডার", description: "বড় পরিমাণে পণ্য সংগ্রহের কাজ", href: "/bulk-orders", icon: Package },
    { label: "Marketplace বিক্রির আবেদন", description: "প্রতিষ্ঠানের পণ্য বিক্রির জন্য আবেদন", href: "/become-a-seller", icon: Store },
  ],
  admin: [
    { label: "অনুমোদিত প্রশাসনিক কাজ", description: "আপনার অনুমোদিত Admin Control Center খুলুন", href: "/admin", icon: ShieldCheck },
  ],
};

export default async function MyActivityPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/my-activity");

  const [{ data: profile }, { data: memberships, error: membershipError }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("user_role_memberships").select("role").eq("user_id", user.id),
  ]);
  if (membershipError) redirect("/dashboard?notice=role_unavailable");

  const memberRoles = (memberships ?? [])
    .map((item) => normalizeAgrivaRole(item.role))
    .filter((role): role is AgrivaRole => role !== null);
  const legacyRole = normalizeAgrivaRole(profile?.role);
  const roles = Array.from(new Set(memberRoles.length ? memberRoles : legacyRole ? [legacyRole] : []));

  return (
    <main id="main-content" className="min-h-screen bg-[#f7f9f4] px-4 py-8 text-[#173629] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <header className="rounded-3xl bg-[#123f30] p-6 text-white sm:p-9">
          <p className="text-xs font-bold tracking-[0.18em] text-emerald-100">MY AGRIVA</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">আমার কাজ ও রেকর্ড</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-emerald-50/90">আপনার অর্ডার, খামার, পণ্য, আবেদন, বুকিং ও শেখার কাজ যেখানে পরিচালিত হয়, সেখানেই সরাসরি যান। প্রতিটি সেবার পেজে আপনার আসল রেকর্ড ও অবস্থা দেখানো হবে—এখানে অনুমানভিত্তিক সংখ্যা দেখানো হয় না।</p>
        </header>

        {roles.length === 0 ? (
          <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-black">আপনার কাজের ধরন নির্বাচন করুন</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">প্রোফাইলে আপনার জন্য প্রযোজ্য ভূমিকা নির্বাচন করলে সেই অনুযায়ী কাজের শর্টকাট সাজানো যাবে। ভূমিকা নির্বাচন কোনো বিশেষ অনুমতি দেয় না।</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/profile" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white">ভূমিকা নির্বাচন করুন</Link>
              <Link href="/services" className="inline-flex min-h-11 items-center rounded-xl border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900">সব সেবা দেখুন</Link>
            </div>
          </section>
        ) : (
          <section className="mt-7 space-y-5" aria-label="ভূমিকা অনুযায়ী কাজের রেকর্ড">
            {roles.map((role) => (
              <article key={role} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-black">{getAgrivaRoleLabel(role) ?? role}</h2>
                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">আপনার নির্বাচিত ভূমিকা</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {roleActivity[role].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link key={item.href + item.label} href={item.href} className="group flex min-h-24 items-center gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-emerald-200 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><Icon size={21} aria-hidden="true" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-slate-900">{item.label}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{item.description}</span></span>
                        <ArrowRight size={16} className="shrink-0 text-emerald-800 transition group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    );
                  })}
                </div>
              </article>
            ))}
          </section>
        )}

        <footer className="mt-8 rounded-2xl border border-emerald-100 bg-white p-5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-6">
          <div><h2 className="font-extrabold">কোনো রেকর্ড খুঁজে পাচ্ছেন না?</h2><p className="mt-1 text-sm leading-6 text-slate-600">যাচাই বা অনুমোদনের অপেক্ষায় থাকলে সংশ্লিষ্ট আবেদন/যাচাই পেজ দেখুন। প্রয়োজন হলে AGRIVA-র সহায়তা নিন।</p></div>
          <Link href="/contact-us" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white sm:mt-0">সহায়তা নিন</Link>
        </footer>
      </div>
    </main>
  );
}
