import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Digital Agriculture Tools for Bangladesh",
  description: "Use AGRIVA's practical agriculture calculators, crop planning tools and farm guides. Switch to Bangla for Bangladesh-focused marketplace and agriculture services.",
  alternates: { canonical: "/en", languages: { en: "/en", "bn-BD": "/", "x-default": "/" } },
  openGraph: {
    title: "AGRIVA | Digital Agriculture Tools for Bangladesh",
    description: "Practical agriculture calculators, crop planning resources and digital services for growers in Bangladesh.",
    url: "/en",
    type: "website",
    locale: "en_US",
  },
};

const quickLinks = [
  { href: "/en/tools", title: "Explore all tools", description: "Find calculators, crop planning, weather and farm management tools.", label: "Browse tools" },
  { href: "/en/agriculture-calculators", title: "Calculate farm inputs and costs", description: "Estimate seed, fertilizer, production costs and possible returns using your own data.", label: "Open calculators" },
  { href: "/en/crop-calendar", title: "Organize seasonal farm tasks", description: "Keep planting, crop care and harvest activities in a simple checklist.", label: "Open crop calendar" },
  { href: "/en/blog", title: "Learn with English guides", description: "Read practical articles on seed planning, crop costs and farm decisions.", label: "Read English guides" },
];

export default function EnglishHomePage() {
  return (
    <main className="min-h-[70vh] bg-[#f6faf7] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <section aria-label="Bangla version for visitors in Bangladesh" className="mb-5 flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-emerald-950">বাংলাদেশি ব্যবহারকারীদের জন্য বাংলা সংস্করণ</p>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">কৃষি পণ্য, ফসল বিক্রি, বাজারদর, কৃষি সহায়তা ও AGRIVA-র স্থানীয় সেবাগুলো সহজ বাংলায় ব্যবহার করতে বাংলা সংস্করণে যান।</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href="/" lang="bn-BD" hrefLang="bn-BD" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2">বাংলা সংস্করণ ব্যবহার করুন →</Link>
            <Link href="/marketplace" lang="bn-BD" hrefLang="bn-BD" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2">মার্কেটপ্লেস দেখুন</Link>
          </div>
        </section>

        <section className="rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 p-7 text-white sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-100">Digital agriculture, made practical</p>
          <h1 className="mt-4 max-w-4xl text-3xl font-black leading-tight sm:text-5xl">Plan smarter farming with AGRIVA</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-emerald-50">AGRIVA brings practical digital agriculture tools together for farmers, growers, students and agriculture professionals in Bangladesh. Estimate input needs, plan farm costs and organize seasonal work with information you provide.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/en/tools" className="inline-flex min-h-12 items-center rounded-xl bg-white px-5 py-3 font-extrabold text-emerald-950 transition hover:bg-emerald-50">Explore agriculture tools →</Link>
            <Link href="/en/blog" className="inline-flex min-h-12 items-center rounded-xl border border-white/60 px-5 py-3 font-extrabold text-white transition hover:bg-white/10">Read English guides →</Link>
          </div>
          <p className="mt-5 text-xs leading-6 text-emerald-100">Prefer Bangla? Use the language button in the site header or the Bangla links above.</p>
        </section>

        <section aria-labelledby="start-heading" className="mt-10">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">Choose your next step</p>
            <h2 id="start-heading" className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">What would you like to do?</h2>
            <p className="mt-3 leading-7 text-slate-600">Start with the task you need. Each section explains what the tool can help you estimate or organize.</p>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickLinks.map((item) => (
              <article key={item.href} className="flex min-w-0 flex-col rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-extrabold text-slate-900">{item.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-7 text-slate-600">{item.description}</p>
                <Link href={item.href} className="mt-4 inline-flex min-h-10 items-center text-sm font-extrabold text-emerald-800 underline-offset-4 hover:underline">{item.label} →</Link>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-emerald-100 bg-white p-6">
            <h2 className="text-lg font-black text-slate-900">Plan inputs</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">Estimate seed and fertilizer quantities from measured field area and a locally verified recommendation.</p>
          </article>
          <article className="rounded-2xl border border-emerald-100 bg-white p-6">
            <h2 className="text-lg font-black text-slate-900">Understand costs</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">Compare estimated production costs and revenue using your own prices, expected yield and expense records.</p>
          </article>
          <article className="rounded-2xl border border-emerald-100 bg-white p-6">
            <h2 className="text-lg font-black text-slate-900">Track farm tasks</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">Use a seasonal checklist to keep land preparation, planting, crop care and harvest activities visible.</p>
            <Link href="/en/crop-calendar" className="mt-3 inline-block text-sm font-bold text-emerald-800 hover:underline">Open crop calendar →</Link>
          </article>
        </section>

        <section className="mt-10 rounded-2xl border border-emerald-100 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-black text-slate-900">Agriculture resources for practical farm decisions</h2>
          <p className="mt-3 leading-8 text-slate-700">Use AGRIVA to organize field measurements, estimate input quantities and prepare a farm budget. Good decisions also depend on local soil conditions, water availability, seasonal weather, labour and reliable buyers. Record the assumptions behind each estimate so you can review them when prices or field conditions change.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/en/agriculture-calculators" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-950">Open calculators</Link>
            <Link href="/tools" lang="bn-BD" hrefLang="bn-BD" className="inline-flex min-h-11 items-center rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-50">বাংলা কৃষি টুলস</Link>
            <Link href="/blog" lang="bn-BD" hrefLang="bn-BD" className="inline-flex min-h-11 items-center rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-50">বাংলা কৃষি গাইড</Link>
          </div>
          <h3 className="mt-7 text-lg font-bold text-slate-900">Use local evidence, not assumptions</h3>
          <p className="mt-2 leading-8 text-slate-700">Before purchasing inputs, confirm crop-specific rates, product labels and application timing with local agricultural extension advice. For financial planning, compare recent prices from more than one market and include transport, grading and selling costs. A calculator can make assumptions visible, but it cannot predict weather, guarantee yield or promise a market price.</p>
        </section>
      </div>
    </main>
  );
}
