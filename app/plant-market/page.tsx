import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Flower2, Leaf, Sprout } from "lucide-react";
import MarketplaceCore, { type MarketplaceProduct } from "@/components/marketplace/MarketplaceCore";
import { createClient } from "@supabase/supabase-js";
import { canonicalPlantProductSlug } from "@/lib/plant-market/product-slugs";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import PlantMarketHeader from "@/components/plant-market/PlantMarketHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Plant Market Bangladesh | গাছ ও চারা",
  description: "AGRIVA Plant Market-এ ঘর, বারান্দা ও ছাদবাগানের জন্য গাছ, চারা, টব ও বাগানের প্রয়োজনীয় সামগ্রী খুঁজুন। পণ্যের বিবরণ ও প্রাপ্যতা দেখে পছন্দের গাছ বেছে নিন।",
  alternates: { canonical: "/plant-market" },
  keywords: ["Plant Market Bangladesh", "গাছের চারা", "ফুলের গাছ", "ফলের চারা", "বাগানের টব", "গাছের বীজ", "indoor plants Bangladesh"],
  openGraph: {
    title: "AGRIVA Plant Market — আপনার সবুজ স্বপ্নের ঠিকানা",
    description: "ঘর, বারান্দা ও ছাদবাগানের জন্য পছন্দের গাছ, চারা ও Gardening Essentials খুঁজুন AGRIVA Plant Market-এ।",
    type: "website",
    locale: "bn_BD",
  },
};

export default async function PlantMarketPage() {
  let products: MarketplaceProduct[] = [];
  let loadFailed = false;

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const ranked = await supabase.rpc("get_ranked_plant_market_products", { p_limit: 500 });
    const { data, error } = ranked.error
      ? await supabase.from("plant_market_products")
          .select("id,name,slug,scientific_name,category,description,price,original_price,stock,unit,image_url,created_at")
          .eq("status", "active").order("created_at", { ascending: false }).limit(500)
      : ranked;

    if (error) {
      loadFailed = true;
      console.error("Plant Market catalogue load failed:", error);
    } else {
      const rows = (data ?? []) as MarketplaceProduct[];
      const ids = rows.map((product) => product.id);
      const { data: priceRows } = ids.length
        ? await supabase.from("plant_market_products").select("id,original_price").in("id", ids)
        : { data: [] };
      const originalPrices = new Map((priceRows ?? []).map((row) => [row.id, row.original_price]));
      products = rows.map((product) => ({ ...product, original_price: originalPrices.get(product.id) ?? product.original_price ?? null, unit: product.unit || "piece", slug: canonicalPlantProductSlug(product.slug) }));
    }
  } catch (error) {
    loadFailed = true;
    console.error("Plant Market catalogue load failed:", error);
  }

  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
  const itemListSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${base}/plant-market#webpage`,
        url: `${base}/plant-market`,
        name: "Plant Market Bangladesh | গাছ ও চারা",
        description: "বাংলাদেশে ঘর, বারান্দা ও ছাদবাগানের জন্য গাছ, চারা ও বাগানের সামগ্রী খুঁজুন। পণ্যের বিবরণ, মূল্য ও প্রাপ্যতা যাচাই করুন।",
        inLanguage: "bn-BD",
        isPartOf: { "@id": `${base}/#website` },
        about: { "@type": "Thing", name: "গাছ, চারা ও বাগানের সামগ্রী" },
        mainEntity: { "@id": `${base}/plant-market#product-list` },
      },
      {
        "@type": "ItemList",
        "@id": `${base}/plant-market#product-list`,
        name: "AGRIVA Plant Market Bangladesh — গাছ, চারা ও বাগানের সামগ্রী",
        url: `${base}/plant-market`,
        numberOfItems: products.length,
        itemListElement: products.slice(0, 50).map((product, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: product.name,
          url: `${base}/plant-market/${encodeURIComponent(product.slug)}`,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${base}/plant-market#faq`,
        inLanguage: "bn-BD",
        mainEntity: [
          { "@type": "Question", name: "AGRIVA Plant Market-এ কী পাওয়া যায়?", acceptedAnswer: { "@type": "Answer", text: "এখানে তালিকাভুক্ত গাছ, চারা এবং বাগানের প্রয়োজনীয় পণ্য দেখতে পারবেন। পণ্যের ধরন, বিবরণ, দাম ও প্রাপ্যতা প্রতিটি পণ্যের পাতায় দেখে নিন।" } },
          { "@type": "Question", name: "ঘরের ভেতরের জন্য গাছ কীভাবে বেছে নেব?", acceptedAnswer: { "@type": "Answer", text: "যে জায়গায় গাছ রাখবেন সেখানে দিনের আলো কেমন আসে তা বিবেচনা করুন। এরপর গাছের আলো ও পানির প্রয়োজনীয়তার সঙ্গে আপনার জায়গা ও পরিচর্যার অভ্যাস মিলিয়ে নিন।" } },
          { "@type": "Question", name: "কোনো গাছের দাম ও স্টক কোথায় দেখব?", acceptedAnswer: { "@type": "Answer", text: "ক্যাটালগ থেকে পণ্য নির্বাচন করে তার বিস্তারিত পাতায় বর্তমান প্রদর্শিত দাম ও প্রাপ্যতার তথ্য দেখুন। অর্ডারের আগে কার্ট ও checkout-এ দেখানো তথ্যও যাচাই করুন।" } },
          { "@type": "Question", name: "গাছের যত্ন সম্পর্কে কোথায় জানব?", acceptedAnswer: { "@type": "Answer", text: "পণ্যের পাতায় দেওয়া যত্নের তথ্য দেখুন। আরও জানতে AGRIVA-এর Plant Science গাইড পড়তে পারেন।" } }
        ]
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${base}/plant-market#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "AGRIVA", item: base },
          { "@type": "ListItem", position: 2, name: "গাছের বাজার", item: `${base}/plant-market` },
        ],
      },
    ],
  };

  const heroProduct = products.find((product) => product.image_url) ?? products[0];
  const categoryNames = Array.from(new Set(products.map((product) => product.category).filter((category): category is string => Boolean(category)))).slice(0, 6);

  return (
    <main id="main-content" data-storefront="plant" className="plant-market-theme min-h-screen bg-[#f6f8f5] pb-28 text-[#173629] md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema).replace(/</g, "\\u003c") }} />
      <PlantMarketHeader />

      <section data-storefront-hero="plant" className="relative isolate overflow-hidden bg-[#f7f5ed]">
        <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full border border-[#dce4d6] sm:h-96 sm:w-96" />
        <div className="mx-auto grid max-w-7xl items-center gap-3 px-4 py-4 sm:gap-5 sm:px-6 sm:py-9 lg:min-h-[440px] lg:grid-cols-[1.02fr_.98fr] lg:gap-10 lg:px-8 lg:py-10">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#527451] sm:text-xs"><Sprout size={15} aria-hidden="true" /> AGRIVA · গাছের বাজার</p>
            <h1 className="mt-3 max-w-[13ch] text-[clamp(2.05rem,6.2vw,4.6rem)] font-semibold leading-[1.12] tracking-[-.045em] text-[#173629]">আপনার <span className="font-serif font-normal italic text-[#71865c]">সবুজ স্বপ্নের ঠিকানা</span></h1>
            <p className="mt-2 max-w-lg text-[13px] leading-[1.75] text-[#5b6d63] sm:mt-3 sm:text-base sm:leading-7">ঘরের ছোট্ট কোণ থেকে বারান্দা কিংবা ছাদবাগান—আপনার প্রতিটি সবুজ স্বপ্নকে বাস্তবে রূপ দিতে পাশে আছে AGRIVA Plant Market। ক্যাটালগে খুঁজে নিন ইনডোর ও আউটডোর গাছ, ফুল ও ফলের চারা, টব এবং বাগানের প্রয়োজনীয় সামগ্রী। পণ্যের বিস্তারিত তথ্য ও প্রাপ্যতা দেখে বেছে নিন আপনার পছন্দের গাছ, আর নিজের যত্নে গড়ে তুলুন এক টুকরো সবুজ পৃথিবী।</p>
            <div className="mt-4 flex flex-wrap gap-2 sm:mt-5 sm:gap-2.5">
              <a href="#plant-catalogue" className="plant-market-hero-button plant-market-hero-button--primary inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0b6b4f] px-7 text-sm font-bold text-white shadow-sm transition hover:bg-[#064b39] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b4f] focus-visible:ring-offset-2">Find Plants <ArrowRight size={16}/></a>
              <Link href="/green-exchange" className="plant-market-hero-button plant-market-hero-button--secondary inline-flex min-h-12 items-center justify-center rounded-full border border-[#b8c7b8] bg-white/60 px-6 text-sm font-bold text-[#315d43] transition hover:bg-white">Plant Exchange</Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-[#e1e5da] pt-2.5 text-[11px] font-medium text-[#607166] sm:mt-5 sm:gap-x-5 sm:gap-y-2 sm:pt-3 sm:text-sm">
              <span className="inline-flex items-center gap-2"><Leaf size={15}/> গাছ ও বাগানের পণ্য</span>
              <span className="inline-flex items-center gap-2"><Flower2 size={15}/> পণ্যের তথ্যসহ বাছাই</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[500px] plant-market-hero-visual">
            <div className="absolute -right-3 -top-4 h-28 w-28 rounded-full bg-[#e2e8d9] sm:-right-6 sm:-top-7 sm:h-40 sm:w-40" />
            <div className="absolute -bottom-5 -left-5 h-24 w-24 rounded-full border border-[#b8c7b8] sm:-bottom-7 sm:-left-7 sm:h-36 sm:w-36" />
            <div className="relative aspect-[5/4] max-h-[17rem] overflow-hidden rounded-[1.25rem] bg-[#e6eadf] shadow-[0_18px_48px_rgba(23,54,41,.10)] sm:max-h-none sm:rounded-[2rem]">
              {heroProduct?.image_url ? (
                <Image src={heroProduct.image_url} alt={heroProduct.name} fill priority unoptimized sizes="(max-width: 1024px) 92vw, 45vw" className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_50%_35%,#d3dfca,#edf0e7_68%)]"><Flower2 size={104} strokeWidth={1} className="text-[#71865c]" /></div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#173629]/65 via-[#173629]/10 to-transparent p-6 pt-20 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/80">AGRIVA গাছের বাজার</p>
                <p className="mt-1 font-serif text-2xl sm:text-3xl">আপনার সবুজের ঠিকানা</p>
              </div>
            </div>
          </div>
        </div>
      </section>


      {categoryNames.length > 0 && (
        <nav aria-label="দ্রুত ক্যাটাগরি" className="plant-market-quick-categories mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 sm:py-4 lg:px-8">
          <a href="#plant-catalogue" className="plant-market-category-chip shrink-0 rounded-full bg-[#0b6b4f] px-4 py-2.5 text-xs font-bold text-white">সব গাছ</a>
          {categoryNames.map((category) => (
            <a key={category} href={`/plant-market?category=${encodeURIComponent(category)}#plant-catalogue`} className="plant-market-category-chip plant-market-category-chip--secondary shrink-0 rounded-full border border-[#dfe7df] bg-[#fffefa] px-4 py-2.5 text-xs font-semibold text-[#315d43] transition hover:border-[#0b6b4f] hover:bg-[#edf3eb]">{category}</a>
          ))}
        </nav>
      )}

      {categoryNames.length > 0 && (
        <section id="plant-categories" className="hidden border-y border-[#e1e9e2] bg-[#fffefa] md:block">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">ক্যাটাগরি অনুযায়ী বাছাই</p><h2 className="mt-1 text-xl font-semibold text-[#173629] sm:text-2xl">ক্যাটাগরি অনুযায়ী খুঁজুন</h2></div>
              <a href="#plant-catalogue" className="shrink-0 text-xs font-bold text-[#0b6b4f] underline underline-offset-4">সব পণ্য দেখুন</a>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {categoryNames.map((category) => (
                <a key={category} href={`/plant-market?category=${encodeURIComponent(category)}#plant-catalogue`} className="group flex min-w-[150px] items-center gap-3 rounded-2xl border border-[#e1e9e2] bg-[#f7f8f3] px-4 py-3 text-sm font-semibold text-[#315d43] transition hover:border-[#b8c7b8] hover:bg-[#eef3eb] sm:min-w-[180px]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#71865c]"><Sprout size={18}/></span><span className="min-w-0"><span className="line-clamp-2">{category}</span><span className="mt-1 block text-[10px] font-medium text-[#718071]">{products.filter((product) => product.category === category).length.toLocaleString("bn-BD")}টি পণ্য</span></span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="plant-catalogue" data-storefront-catalogue="plant" className="scroll-mt-4 px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-4 flex flex-col justify-between gap-2 border-b border-[#dfe7df] pb-3 sm:mb-5 sm:gap-3 sm:pb-4 sm:flex-row sm:items-end">
            <div><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">গাছের সংগ্রহ</p><h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#173629] sm:mt-2 sm:text-4xl">আপনার পছন্দের গাছ খুঁজুন</h2><p className="mt-1.5 max-w-2xl text-[13px] leading-6 text-[#5b6d63] sm:mt-2 sm:text-sm">নাম, ক্যাটাগরি ও মজুত দেখে সহজেই পছন্দের গাছটি বেছে নিন।</p></div>
            <div className="flex flex-wrap gap-2">
              <Link href="/plant-market/cart" className="plant-market-utility-button rounded-full border border-[#cbd8cb] bg-white px-4 py-2.5 text-xs font-bold text-[#315d43] transition hover:bg-[#eef3eb]">My Cart</Link>
              <Link href="/plant-market/orders" className="rounded-full border border-[#cbd8cb] bg-white px-4 py-2.5 text-xs font-bold text-[#315d43] transition hover:bg-[#eef3eb]">My Orders</Link>
            </div>
          </div>
          {loadFailed ? (
            <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">এই মুহূর্তে পণ্য লোড করা যাচ্ছে না। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।</div>
          ) : products.length ? (
            <MarketplaceCore products={products} showCategories={true} productHrefPrefix="/plant-market" />
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-[#bdc8b4] bg-[#fffefa] p-7 text-center sm:p-12">
              <Flower2 size={48} strokeWidth={1.2} aria-hidden="true" className="mx-auto text-[#71865c]" />
              <h3 className="mt-4 text-2xl font-semibold text-[#173629]">এখনো কোনো পণ্য পাওয়া যায়নি</h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#5b6d63]">নতুন গাছ ও বাগান-সম্পর্কিত পণ্য যুক্ত হলে এখানে দেখা যাবে।</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/green-exchange/board" className="rounded-full bg-[#0b6b4f] px-5 py-3 text-sm font-bold text-white">Explore Plant Exchange</Link>
                <Link href="/sell-on-plant-market#seller-application" className="rounded-full border border-[#bdc8b4] px-5 py-3 text-sm font-bold text-[#315d43]">Become a Seller</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="plant-market-seller-title" className="border-y border-[#dce8d9] bg-[#edf5e9] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-7 lg:grid-cols-[1fr_auto] lg:gap-12">
          <div className="max-w-3xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#527451]">FOR NURSERIES & PLANT SELLERS</p>
            <h2 id="plant-market-seller-title" className="mt-2 text-2xl font-semibold leading-tight text-[#173629] sm:text-3xl">আপনার গাছের ব্যবসা নিয়ে আসুন AGRIVA Plant Market-এ</h2>
            <p className="mt-3 text-sm leading-7 text-[#536b5b] sm:text-base">আপনি কি নার্সারি চালান, নিজে গাছের চারা উৎপাদন করেন, নাকি ইনডোর প্ল্যান্ট, ফুলের গাছ বা বাগানের সামগ্রী বিক্রি করেন? Plant Market Seller হিসেবে আবেদন করে আপনার পণ্যের ছবি, দাম, মজুত ও যত্নের তথ্য ক্রেতাদের সামনে তুলে ধরার সুযোগ নিন। আবেদন যাচাই ও অনুমোদনের পর Seller Dashboard থেকে listing জমা দিতে পারবেন।</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#536b5b] sm:text-sm">
              <span className="inline-flex items-center gap-2"><Sprout size={15}/> নার্সারি ও স্বতন্ত্র বিক্রেতা</span>
              <span className="inline-flex items-center gap-2"><Leaf size={15}/> গাছ, চারা ও বাগান সামগ্রী</span>
              <span className="inline-flex items-center gap-2"><Flower2 size={15}/> যাচাইয়ের পর listing</span>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:min-w-[245px] lg:flex-col">
            <Link href="/sell-on-plant-market#seller-application" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0b6b4f] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#064b39] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b4f] focus-visible:ring-offset-2">Become a Plant Seller <ArrowRight size={16}/></Link>
            <Link href="/sell-on-plant-market#seller-application" className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#b8c7b8] bg-white/80 px-5 py-3 text-sm font-bold text-[#315d43] transition hover:bg-white">Application Details</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="plant-market-guide-title" className="border-y border-[#e1e9e2] bg-[#fffefa] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[.85fr_1.15fr] lg:gap-14">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">A LITTLE GUIDE FOR PLANT LOVERS</p>
            <h2 id="plant-market-guide-title" className="mt-2 text-2xl font-semibold leading-tight text-[#173629] sm:text-3xl">আপনার জায়গা ও যত্নের অভ্যাস অনুযায়ী গাছ বেছে নিন</h2>
            <p className="mt-3 text-sm leading-7 text-[#5b6d63]">প্রথম গাছ কিনুন বা সংগ্রহ আরও বড় করুন—গাছ বাছাইয়ের আগে জায়গায় কতটা আলো আসে, পরিচর্যার জন্য কতটা সময় দিতে পারবেন এবং গাছটি কোথায় রাখবেন, তা ভেবে নিন। প্রতিটি পণ্যের বিবরণ ও প্রাপ্যতা দেখে সিদ্ধান্ত নিন।</p>
            <Link href="/learn/plant-science" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#0b6b4f] underline underline-offset-4">গাছ সম্পর্কে আরও জানুন <ArrowRight size={15}/></Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-2xl border border-[#e3e8dc] bg-[#f7f8f3] p-5"><h3 className="font-semibold text-[#173629]">আলোর দিকে খেয়াল রাখুন</h3><p className="mt-2 text-sm leading-6 text-[#5b6d63]">গাছটি সরাসরি রোদ, উজ্জ্বল পরোক্ষ আলো, নাকি তুলনামূলক ছায়া পছন্দ করে—পণ্যের যত্নের তথ্য দেখে জায়গা ঠিক করুন।</p></article>
            <article className="rounded-2xl border border-[#e3e8dc] bg-[#f7f8f3] p-5"><h3 className="font-semibold text-[#173629]">পানি দেওয়ার অভ্যাস বুঝুন</h3><p className="mt-2 text-sm leading-6 text-[#5b6d63]">সব গাছের পানির চাহিদা এক নয়। মাটির আর্দ্রতা ও গাছের ধরন বুঝে পানি দিন; অতিরিক্ত পানি এড়িয়ে চলুন।</p></article>
            <article className="rounded-2xl border border-[#e3e8dc] bg-[#f7f8f3] p-5"><h3 className="font-semibold text-[#173629]">উপযুক্ত টব ও মাটি বাছুন</h3><p className="mt-2 text-sm leading-6 text-[#5b6d63]">গাছের আকার, শিকড়ের জায়গা এবং পানি নিষ্কাশনের সুবিধা বিবেচনা করে টব ও growing medium নির্বাচন করুন।</p></article>
            <article className="rounded-2xl border border-[#e3e8dc] bg-[#f7f8f3] p-5"><h3 className="font-semibold text-[#173629]">শুরুর জন্য সহজ গাছ ভাবুন</h3><p className="mt-2 text-sm leading-6 text-[#5b6d63]">নতুন হলে আপনার ঘরের আলো ও সময়ের সঙ্গে মানানসই, তুলনামূলক কম পরিচর্যার গাছ দিয়ে শুরু করতে পারেন।</p></article>
          </div>
        </div>
      </section>

      <section aria-labelledby="plant-market-faq-title" className="bg-[#f6f8f5] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">PLANT MARKET FAQ</p>
          <h2 id="plant-market-faq-title" className="mt-2 text-2xl font-semibold text-[#173629] sm:text-3xl">Plant Market সম্পর্কে সাধারণ প্রশ্ন</h2>
          <div className="mt-5 divide-y divide-[#dfe7df] rounded-2xl border border-[#e1e9e2] bg-[#fffefa] px-5 sm:px-7">
            <details className="py-4"><summary className="cursor-pointer font-semibold text-[#173629]">AGRIVA Plant Market-এ কী পাওয়া যায়?</summary><p className="mt-2 text-sm leading-6 text-[#5b6d63]">এখানে তালিকাভুক্ত গাছ, চারা এবং বাগানের প্রয়োজনীয় পণ্য দেখতে পারবেন। পণ্যের ধরন, বিবরণ, দাম ও প্রাপ্যতা প্রতিটি পণ্যের পাতায় দেখে নিন।</p></details>
            <details className="py-4"><summary className="cursor-pointer font-semibold text-[#173629]">ঘরের ভেতরের জন্য গাছ কীভাবে বেছে নেব?</summary><p className="mt-2 text-sm leading-6 text-[#5b6d63]">যে জায়গায় গাছ রাখবেন সেখানে দিনের আলো কেমন আসে তা বিবেচনা করুন। এরপর গাছের আলো ও পানির প্রয়োজনীয়তার সঙ্গে আপনার জায়গা ও পরিচর্যার অভ্যাস মিলিয়ে নিন।</p></details>
            <details className="py-4"><summary className="cursor-pointer font-semibold text-[#5b6d63]">কোনো গাছের দাম ও স্টক কোথায় দেখব?</summary><p className="mt-2 text-sm leading-6 text-[#5b6d63]">ক্যাটালগ থেকে পণ্য নির্বাচন করে তার বিস্তারিত পাতায় বর্তমান প্রদর্শিত দাম ও প্রাপ্যতার তথ্য দেখুন। অর্ডারের আগে কার্ট ও checkout-এ দেখানো তথ্যও যাচাই করুন।</p></details>
            <details className="py-4"><summary className="cursor-pointer font-semibold text-[#173629]">গাছের যত্ন সম্পর্কে কোথায় জানব?</summary><p className="mt-2 text-sm leading-6 text-[#5b6d63]">পণ্যের পাতায় দেওয়া যত্নের তথ্য দেখুন। আরও জানতে AGRIVA-এর <a href="/learn/plant-science" className="font-semibold text-[#0b6b4f] underline underline-offset-2">Plant Science গাইড</a> পড়তে পারেন।</p></details>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e1e9e2] bg-[#f7f5ed] px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2">
          <article className="rounded-3xl border border-[#e3e8dc] bg-[#fffefa] p-6 sm:p-8">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">গাছের যত্ন</p><h3 className="mt-3 text-2xl font-semibold text-[#173629]">গাছের যত্ন গুছিয়ে রাখুন</h3><p className="mt-2 text-sm leading-6 text-[#5b6d63]">পানি দেওয়া ও পরিচর্যার কাজ নিজের বাগান-এ পরিকল্পনা করে রাখুন।</p><Link href="/garden" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#0b6b4f] underline underline-offset-4">নিজের বাগান খুলুন <ArrowRight size={15}/></Link>
          </article>
          <article className="rounded-3xl border border-[#e3e8dc] bg-[#f0f2e9] p-6 sm:p-8">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#71865c]">গাছ বিনিময়</p><h3 className="mt-3 text-2xl font-semibold text-[#173629]">গাছ বিনিময়ে যুক্ত হোন</h3><p className="mt-2 text-sm leading-6 text-[#5b6d63]">কমিউনিটির সঙ্গে গাছ বিনিময়ের বিদ্যমান সুবিধাটি ব্যবহার করুন।</p><Link href="/green-exchange" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#0b6b4f] underline underline-offset-4">গাছ বিনিময় দেখুন <ArrowRight size={15}/></Link>
          </article>
        </div>
      </section>

      <footer className="bg-[#173629] px-4 py-10 text-white sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-sm font-extrabold tracking-[.16em]">AGRIVA · গাছের বাজার</p><p className="mt-2 text-xs text-white/65">গাছ ও বাগানের পণ্যের জন্য আলাদা কেনাকাটার অভিজ্ঞতা।</p></div>
          <nav aria-label="গাছের বাজারের ফুটার" className="flex flex-wrap gap-x-5 gap-y-3 text-xs font-semibold text-white/80"><Link href="/plant-market/orders">My Orders</Link><Link href="/plant-market/cart">কার্ট</Link><Link href="/marketplace">কৃষি মার্কেটপ্লেস</Link><Link href="/green-exchange">Plant Exchange</Link></nav>
        </div>
      </footer>
      <PlantMarketMobileNav />
    </main>
  );
}
