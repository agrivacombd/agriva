import type { Metadata } from "next";
import Link from "next/link";
import MarketplaceCore, { type MarketplaceProduct } from "@/components/marketplace/MarketplaceCore";
import MobileDashboardNav from "@/components/MobileDashboardNav";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "কৃষি পণ্য, বীজ ও সার",
  description: "বাংলাদেশে বীজ, সার, ফসল সুরক্ষা পণ্য ও কৃষিযন্ত্র খুঁজুন। দাম, বিবরণ ও প্রাপ্যতা যাচাই করে AGRIVA Marketplace-এ অর্ডার করুন.",
  alternates: { canonical: "/marketplace" },
  keywords: [
    "কৃষি পণ্য কিনুন", "কৃষি পণ্য অনলাইন", "বাংলাদেশ কৃষি মার্কেটপ্লেস", "কৃষি বীজ",
    "কৃষি সার", "জৈব সার", "কৃষি যন্ত্রপাতি", "ফসল সুরক্ষা পণ্য", "কৃষি উপকরণ",
    "কৃষি পণ্যের দাম", "agriculture marketplace Bangladesh", "buy agricultural products online Bangladesh",
  ],
  openGraph: {
    title: "AGRIVA Marketplace | বাংলাদেশের কৃষিপণ্য কেনাবেচার অনলাইন মার্কেটপ্লেস",
    description: "বীজ, সার, ফসল সুরক্ষা পণ্য, কৃষিযন্ত্র ও প্রয়োজনীয় কৃষি উপকরণ খুঁজুন। পণ্যের তথ্য ও প্রাপ্যতা দেখে কেনাকাটা শুরু করুন।",
    type: "website",
    locale: "bn_BD",
    siteName: "AGRIVA",
    url: "/marketplace",
  },
  twitter: {
    card: "summary_large_image",
    title: "AGRIVA Marketplace | কৃষি পণ্য অনলাইনে খুঁজুন",
    description: "বাংলাদেশের কৃষিপণ্য, বীজ, সার ও কৃষিযন্ত্রের তালিকা দেখুন AGRIVA Marketplace-এ।",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
};

export default async function MarketplacePage({ searchParams }: { searchParams?: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const initialQuery = typeof params?.q === "string" ? params.q : "";
  let products: MarketplaceProduct[] = [];
  let catalogueUnavailable = false;
  try {
    const supabase = await createSupabaseServerClient();
    const ranked = await supabase.rpc("get_ranked_marketplace_products", { p_limit: 500 });
    // Keep the catalogue available while the additive migration is rolled out.
    // A successful RPC response with zero rows is not proof that the public
    // catalogue is empty: the ranking function may temporarily lag the base
    // products table. Fall back to the canonical active-inventory query in
    // both the RPC-error and empty-result cases.
    const useDirectCatalogue = Boolean(ranked.error) || !ranked.data?.length;
    const { data, error } = useDirectCatalogue
      ? await supabase.from("products")
          .select("id,name,slug,category,category_slug,subcategory_slug,description,price,original_price,stock,unit,image_url,created_at")
          .eq("status", "active").eq("marketplace_channel", "marketplace")
          .is("deleted_at", null).order("created_at", { ascending: false }).limit(500)
      : ranked;
    if (error) {
      catalogueUnavailable = true;
      console.error("Marketplace catalogue query failed:", error.message);
    } else if (data) {
      const rows = data as MarketplaceProduct[];
      const ids = rows.map((product) => product.id);
      const { data: priceRows } = ids.length
        ? await supabase.from("products").select("id,original_price").in("id", ids)
        : { data: [] };
      const originalPrices = new Map((priceRows ?? []).map((row) => [row.id, row.original_price]));
      products = rows.map((product) => ({ ...product, original_price: originalPrices.get(product.id) ?? product.original_price ?? null }));
    }
  } catch (error) {
    catalogueUnavailable = true;
    console.error("Marketplace catalogue load failed:", error);
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
  const faqItems = [
    { question: "AGRIVA Marketplace-এ কী ধরনের পণ্য পাওয়া যায়?", answer: "Marketplace-এ অনুমোদিত তালিকা অনুযায়ী কৃষি বীজ, সার, ফসল সুরক্ষা পণ্য, কৃষিযন্ত্র এবং অন্যান্য কৃষি উপকরণ খুঁজে দেখতে পারবেন। পণ্যের সঠিক ধরন ও বিবরণ সংশ্লিষ্ট পণ্যের পাতায় দেওয়া থাকে।" },
    { question: "কৃষি পণ্যের দাম ও স্টক কীভাবে জানব?", answer: "ক্যাটালগে পণ্যের কার্ড বা বিস্তারিত পাতা খুলে বিক্রেতার দেওয়া প্রদর্শিত দাম, একক ও স্টকের তথ্য দেখুন। অর্ডার নিশ্চিত করার আগে checkout-এ দেখানো তথ্য আবার যাচাই করুন।" },
    { question: "AGRIVA Marketplace থেকে কীভাবে পণ্য কিনব?", answer: "ক্যাটালগে সার্চ বা ক্যাটাগরি ব্যবহার করে পণ্য খুঁজুন, পণ্যের বিবরণ ও প্রাপ্যতা যাচাই করুন, তারপর পণ্যের পাতায় দেওয়া কেনাকাটার ধাপ অনুসরণ করুন।" },
    { question: "Marketplace-এ পণ্য বিক্রি করতে কী করতে হবে?", answer: "Sell on Marketplace পেজ থেকে বিক্রেতা হিসেবে আবেদন করুন। আবেদন যাচাই ও অনুমোদনের পর Seller Dashboard থেকে পণ্যের তথ্য জমা দিতে পারবেন।" },
    { question: "কোনো পণ্যের বিস্তারিত তথ্য কোথায় পাব?", answer: "পণ্যের নাম বা ছবিতে ক্লিক করে পণ্যের বিস্তারিত পাতায় যান। সেখানে উপলভ্য বিবরণ, দাম, স্টক ও বিক্রেতা-সম্পর্কিত তথ্য দেখুন।" },
  ];
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${siteUrl}/marketplace#webpage`, url: `${siteUrl}/marketplace`, name: "কৃষি পণ্য কিনুন অনলাইনে | AGRIVA Marketplace", description: "বাংলাদেশে কৃষি বীজ, সার, ফসল সুরক্ষা পণ্য, কৃষিযন্ত্র ও কৃষি উপকরণ খুঁজুন।", inLanguage: "bn-BD", isPartOf: { "@id": `${siteUrl}/#website` }, about: { "@type": "Thing", name: "কৃষি পণ্য ও কৃষি উপকরণ" }, mainEntity: { "@id": `${siteUrl}/marketplace#product-list` } },
      { "@type": "BreadcrumbList", "@id": `${siteUrl}/marketplace#breadcrumb`, itemListElement: [{ "@type": "ListItem", position: 1, name: "হোম", item: siteUrl }, { "@type": "ListItem", position: 2, name: "Marketplace", item: `${siteUrl}/marketplace` }] },
      { "@type": "ItemList", "@id": `${siteUrl}/marketplace#product-list`, name: "AGRIVA Marketplace কৃষিপণ্যের তালিকা", numberOfItems: products.length, itemListOrder: "https://schema.org/ItemListUnordered", itemListElement: products.slice(0, 50).map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: product.slug ? `${siteUrl}/marketplace/${encodeURIComponent(product.slug)}` : `${siteUrl}/marketplace` })) },
      { "@type": "FAQPage", "@id": `${siteUrl}/marketplace#faq`, mainEntity: faqItems.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) },
    ],
  };

  return <main data-storefront="marketplace" className="min-h-screen overflow-hidden bg-[#f7f9f5] pb-28 text-[#17351f] md:pb-0">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <section data-storefront-hero="marketplace" className="relative isolate overflow-hidden bg-[#123f2b] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 -z-10 hidden h-96 w-96 rounded-full border-[56px] border-white/[0.06] sm:block" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 left-[42%] -z-10 hidden h-72 w-72 rounded-full border-[44px] border-lime-200/[0.07] sm:block" />
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-3 py-4 min-[375px]:px-4 min-[375px]:py-5 sm:gap-8 sm:px-6 sm:py-10 lg:flex-row lg:items-center lg:px-8 lg:py-14">
        <div className="min-w-0 max-w-3xl">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[9px] font-extrabold tracking-[.12em] text-lime-200 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-[10px] sm:tracking-[.16em]">AGRIVA MARKETPLACE</p>
          <h1 className="mt-2 text-[clamp(1.35rem,5.5vw,1.75rem)] font-black leading-[1.25] tracking-tight sm:mt-4 sm:text-4xl sm:leading-tight lg:text-[3.4rem]">কৃষির প্রয়োজনীয় পণ্য, <span className="text-lime-300">সহজেই খুঁজুন</span></h1>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-emerald-50/85 sm:mt-4 sm:text-base sm:leading-8"><span className="sm:hidden">বীজ, সার ও কৃষিযন্ত্রসহ প্রয়োজনীয় পণ্য খুঁজুন এবং সহজেই অর্ডার করুন।</span><span className="hidden sm:inline">বীজ, সার, ফসল সুরক্ষা ও কৃষিযন্ত্রসহ প্রয়োজনীয় কৃষিপণ্য খুঁজে দাম ও প্রাপ্যতার তথ্য দেখুন। পছন্দের পণ্য থেকে সরাসরি বিস্তারিত জেনে বিক্রেতার সঙ্গে যোগাযোগ করুন।</span></p>
          <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-6">
            <a href="#catalogue" className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-lime-300 px-4 py-2 text-xs font-extrabold text-[#17351f] transition hover:bg-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#123f2b] sm:hidden">পণ্য দেখুন <span aria-hidden="true">↓</span></a>
            <a href="#catalogue" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/35 bg-white/10 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#123f2b] sm:hidden">সার্চ করুন</a>
            <a href="#catalogue" className="hidden min-h-12 items-center justify-center gap-2 rounded-xl bg-lime-300 px-6 py-3 text-sm font-extrabold text-[#17351f] transition hover:bg-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#123f2b] sm:inline-flex">পণ্য খুঁজুন <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div className="hidden w-full max-w-xs rounded-3xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm lg:block">
          <p className="text-xs font-bold text-lime-200">কেনাকাটা শুরু করুন</p>
          <p className="mt-2 text-xl font-black leading-snug">আপনার প্রয়োজনের পণ্য বেছে নিন</p>
          <p className="mt-2 text-sm leading-6 text-emerald-50/75">সার্চ অথবা ক্যাটাগরি ব্যবহার করে দ্রুত পণ্য খুঁজে নিন।</p>
          <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-50/90"><span className="h-2 w-2 rounded-full bg-lime-300" /> সহজ সার্চ ও ক্যাটাগরি</div>
          <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-50/90"><span className="h-2 w-2 rounded-full bg-lime-300" /> পরিষ্কার দাম ও পণ্যের তথ্য</div>
        </div>
      </div>
    </section>

    <section id="catalogue" data-storefront-catalogue="marketplace" className="mx-auto max-w-7xl scroll-mt-24 px-3 py-4 min-[375px]:px-4 sm:scroll-mt-28 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <MarketplaceCore products={products} initialQuery={initialQuery} emptyCatalogMessage={catalogueUnavailable ? "এই মুহূর্তে পণ্যের তালিকা লোড করা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।" : !products.length ? "এখনো কোনো সক্রিয় ও অনুমোদিত পণ্য (Marketplace) পাওয়া যায়নি। অনুমোদনের পর এখানে দেখা যাবে।" : undefined} />
    </section>

    <section aria-labelledby="marketplace-intro-title" className="border-y border-emerald-100 bg-white px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[.9fr_1.1fr] lg:gap-14">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">কৃষি পণ্য কেনাবেচার অনলাইন গন্তব্য</p>
          <h2 id="marketplace-intro-title" className="mt-2 text-2xl font-black leading-tight text-[#17351f] sm:text-3xl">বাংলাদেশের কৃষি উপকরণ খুঁজুন এক Marketplace-এ</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">চাষাবাদ, বাগান বা কৃষি ব্যবসার জন্য প্রয়োজনীয় পণ্য খুঁজতে AGRIVA Marketplace-এর ক্যাটালগ ব্যবহার করুন। বীজ, সার, ফসল সুরক্ষা পণ্য, কৃষিযন্ত্র এবং অন্যান্য তালিকাভুক্ত কৃষি উপকরণ এক জায়গায় দেখুন। প্রতিটি পণ্যের নিজস্ব বিবরণ, বিক্রেতার দেওয়া দাম ও প্রাপ্যতার তথ্য যাচাই করে সিদ্ধান্ত নিন।</p>
          <a href="#catalogue" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-900">কৃষিপণ্যের ক্যাটালগ দেখুন ↓</a>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="rounded-2xl border border-emerald-100 bg-[#f6faf5] p-5"><h3 className="font-black text-[#17351f]">বীজ ও চারা</h3><p className="mt-2 text-sm leading-6 text-slate-600">ফসল, বাগান বা চাষের প্রয়োজন অনুযায়ী তালিকাভুক্ত বীজ ও চারা খুঁজুন। জাত, প্যাক সাইজ ও অন্যান্য বৈশিষ্ট্য পণ্যের বিবরণে মিলিয়ে নিন।</p></article>
          <article className="rounded-2xl border border-emerald-100 bg-[#f6faf5] p-5"><h3 className="font-black text-[#17351f]">সার ও মাটির উপকরণ</h3><p className="mt-2 text-sm leading-6 text-slate-600">সার বা মাটির উপকরণ বাছাইয়ের আগে পণ্যের উপাদান, ব্যবহারবিধি, প্যাক সাইজ এবং লেবেলের নির্দেশনা পড়ুন।</p></article>
          <article className="rounded-2xl border border-emerald-100 bg-[#f6faf5] p-5"><h3 className="font-black text-[#17351f]">ফসল সুরক্ষা</h3><p className="mt-2 text-sm leading-6 text-slate-600">ফসল সুরক্ষা পণ্য কেনার আগে অনুমোদন, সক্রিয় উপাদান, লক্ষ্যবস্তু ও নিরাপদ ব্যবহারের লেবেল নির্দেশনা যাচাই করুন।</p></article>
          <article className="rounded-2xl border border-emerald-100 bg-[#f6faf5] p-5"><h3 className="font-black text-[#17351f]">কৃষিযন্ত্র ও সরঞ্জাম</h3><p className="mt-2 text-sm leading-6 text-slate-600">কাজের ধরন, যন্ত্রের ক্ষমতা, মাপ, সামঞ্জস্য ও বিক্রেতার দেওয়া পণ্যের বিবরণ তুলনা করে বেছে নিন।</p></article>
        </div>
      </div>
    </section>

    <section aria-labelledby="marketplace-how-title" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">সহজ কেনাকাটার ধাপ</p>
        <h2 id="marketplace-how-title" className="mt-2 text-2xl font-black text-[#17351f] sm:text-3xl">AGRIVA Marketplace থেকে কীভাবে পণ্য খুঁজবেন</h2>
      </div>
      <ol className="mt-5 grid gap-3 sm:grid-cols-3">
        <li className="rounded-2xl border border-emerald-100 bg-white p-5"><span className="text-xs font-black text-emerald-700">ধাপ ০১</span><h3 className="mt-2 font-black">সার্চ বা ক্যাটাগরি বাছুন</h3><p className="mt-2 text-sm leading-6 text-slate-600">পণ্যের নাম লিখুন অথবা ক্যাটাগরি ও ফিল্টার ব্যবহার করে তালিকা ছোট করুন।</p></li>
        <li className="rounded-2xl border border-emerald-100 bg-white p-5"><span className="text-xs font-black text-emerald-700">ধাপ ০২</span><h3 className="mt-2 font-black">বিবরণ ও প্রাপ্যতা যাচাই করুন</h3><p className="mt-2 text-sm leading-6 text-slate-600">পণ্যের বৈশিষ্ট্য, একক, প্রদর্শিত দাম, স্টক ও বিক্রেতার দেওয়া তথ্য পড়ুন।</p></li>
        <li className="rounded-2xl border border-emerald-100 bg-white p-5"><span className="text-xs font-black text-emerald-700">ধাপ ০৩</span><h3 className="mt-2 font-black">অর্ডারের ধাপ অনুসরণ করুন</h3><p className="mt-2 text-sm leading-6 text-slate-600">পণ্যের পাতায় উপলভ্য কেনাকাটার নির্দেশনা অনুসরণ করুন এবং অর্ডার নিশ্চিতের আগে checkout-এর তথ্য মিলিয়ে নিন।</p></li>
      </ol>
    </section>

    <section aria-labelledby="marketplace-faq-title" className="border-y border-emerald-100 bg-white px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">ক্রেতাদের সাধারণ জিজ্ঞাসা</p>
        <h2 id="marketplace-faq-title" className="mt-2 text-2xl font-black text-[#17351f] sm:text-3xl">AGRIVA Marketplace FAQ</h2>
        <div className="mt-5 divide-y divide-emerald-100 rounded-2xl border border-emerald-100 px-5 sm:px-7">
          {faqItems.map((item) => <details key={item.question} className="py-4"><summary className="cursor-pointer font-bold text-[#17351f]">{item.question}</summary><p className="mt-2 text-sm leading-7 text-slate-600">{item.answer}</p></details>)}
        </div>
      </div>
    </section>

    <section aria-label="বিক্রেতা ও ক্রেতাদের জন্য সেবা" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
      <div className="mb-4">
        <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">AGRIVA services</p>
        <h2 className="mt-1.5 text-xl font-black sm:text-2xl">কেনা-বেচায় আরও সুযোগ</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article className="flex flex-col items-start rounded-2xl border border-emerald-800 bg-[#075d45] p-5 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg sm:p-6">
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-lg border border-lime-200/30 bg-white/10 text-xl">▦</span>
          <h3 className="mt-3 text-lg font-black">জমির হিসাব করুন</h3>
          <p className="mt-2 text-sm leading-6 text-emerald-50/90">জমির পরিমাপ ও আয়তন হিসাব করুন। শতাংশ, কাঠা, বিঘা, একরসহ বিভিন্ন এককে রূপান্তর দেখুন।</p>
          <Link href="/land-calculator" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime-300 px-4 py-2.5 text-sm font-extrabold text-emerald-950 transition hover:bg-lime-200">ক্যালকুলেটর দেখুন →</Link>
        </article>
        <article className="flex flex-col items-start rounded-2xl border border-emerald-200/80 bg-white p-5 sm:p-6">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800">কৃষকদের জন্য</span>
          <h3 className="mt-3 text-lg font-black">নিজের ফসল সরাসরি বিক্রি করুন</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">ফসলের ছবি, পরিমাণ, দাম ও অবস্থান দিয়ে পোস্ট করুন। অনুমোদনের পর ক্রেতারা আপনার ফসল দেখতে পারবেন।</p>
          <Link href="/sell-harvest" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-emerald-900">ফসল বিক্রি করুন →</Link>
        </article>
        <article className="flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-800">কোম্পানি ও ব্যবসায়ীদের জন্য</span>
          <h3 className="mt-3 text-lg font-black">Marketplace-এ পণ্য বিক্রি করুন</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">কৃষি উপকরণ ও প্যাকেটজাত পণ্য জমা দিন। যাচাই ও অনুমোদনের পর পণ্য Marketplace-এ প্রকাশ হবে।</p>
          <Link href="/sell-on-marketplace" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-800 px-4 py-2.5 text-sm font-extrabold text-emerald-900 transition hover:bg-emerald-50">বিক্রেতা হিসেবে পণ্য যোগ করুন →</Link>
          <Link href="/seller/products" className="mt-3 text-sm font-bold text-emerald-800 underline underline-offset-4">আমার Marketplace Seller Dashboard</Link>
        </article>
        <article className="flex flex-col items-start rounded-2xl border border-amber-200/80 bg-white p-5 sm:p-6">
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-800">ক্রেতাদের জন্য</span>
          <h3 className="mt-3 text-lg font-black">প্রয়োজনীয় পণ্যের চাহিদা জানান</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">কোন পণ্য, কত পরিমাণ এবং কোথায় প্রয়োজন—চাহিদা বোর্ডে পোস্ট করে সরবরাহকারীদের সঙ্গে যোগাযোগের সুযোগ নিন।</p>
          <Link href="/buyer-demands" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-800 px-4 py-2.5 text-sm font-extrabold text-emerald-900 transition hover:bg-emerald-50">চাহিদা বোর্ড দেখুন →</Link>
        </article>
      </div>
    </section>
    <MobileDashboardNav active="marketplace" />
  </main>;
}
