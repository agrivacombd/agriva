import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Sprout, Flower2 } from "lucide-react";
import MarketplaceCore, { type MarketplaceProduct } from "@/components/marketplace/MarketplaceCore";
import { createClient } from "@supabase/supabase-js";
import { canonicalPlantProductSlug } from "@/lib/plant-market/product-slugs";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Plant Market বাংলাদেশ | গাছ, চারা ও বাগান সামগ্রী",
  description: "ঘরের গাছ, ফল ও ফুলের চারা, বীজ, টব, মাটি ও বাগানের প্রয়োজনীয় পণ্য খুঁজুন AGRIVA Plant Market-এ। শুধু বাস্তব, সক্রিয় ও অনুমোদিত পণ্য দেখানো হয়।",
  alternates: { canonical: "/plant-market" },
  keywords: ["Plant Market Bangladesh", "গাছের চারা", "ফুলের গাছ", "ফলের চারা", "বাগানের টব", "গাছের বীজ", "indoor plants Bangladesh"],
  openGraph: {
    title: "AGRIVA Plant Market | গাছ, চারা ও বাগান সামগ্রী",
    description: "গাছপ্রেমী ও বাগানিদের জন্য গাছ, চারা, বীজ এবং বাগানের প্রয়োজনীয় পণ্য খুঁজুন।",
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
          .select("id,name,slug,category,description,price,stock,unit,image_url,created_at")
          .eq("status", "active").order("created_at", { ascending: false }).limit(500)
      : ranked;

    if (error) {
      loadFailed = true;
      console.error("Plant Market catalogue load failed:", error);
    } else {
      products = ((data ?? []) as MarketplaceProduct[]).map((product) => ({ ...product, unit: product.unit || "piece", slug: canonicalPlantProductSlug(product.slug) }));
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
        "@type": "ItemList",
        name: "AGRIVA Plant Market — গাছ, চারা ও বাগান সামগ্রী",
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
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "AGRIVA", item: base },
          { "@type": "ListItem", position: 2, name: "Plant Market", item: `${base}/plant-market` },
        ],
      },
    ],
  };

  const featuredProducts = products.slice(0, 3);
  const heroProduct = products.find((product) => product.image_url) ?? products[0];
  const categoryNames = Array.from(new Set(products.map((product) => product.category).filter(Boolean))).slice(0, 6);

  return (
    <main data-storefront="plant" className="min-h-screen bg-[#f7f6ef] pb-24 text-[#263b2e] md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema).replace(/</g, "\\u003c") }} />

      <section data-storefront-hero="plant" className="relative isolate overflow-hidden bg-[#f1f0e5] text-[#263b2e]">
        <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 pb-8 pt-7 sm:px-6 sm:pb-12 sm:pt-10 lg:min-h-[590px] lg:grid-cols-[1.02fr_.98fr] lg:gap-12 lg:px-8 lg:py-14">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.22em] text-[#527451]"><Sprout size={15} aria-hidden="true" /> AGRIVA · PLANT MARKET</p>
            <h1 className="mt-5 max-w-[12ch] font-serif text-[clamp(2.6rem,7vw,5.6rem)] font-medium leading-[.99] tracking-[-.055em] text-[#243c2e]">Bring home a little <em className="font-normal text-[#71865c]">more green.</em></h1>
            <p className="mt-5 max-w-lg text-sm leading-7 text-[#637363] sm:text-base sm:leading-8">আপনার ঘর, বারান্দা আর ছাদবাগানের জন্য বেছে নিন সুন্দর গাছ, সুস্থ চারা ও বাগানের প্রয়োজনীয় সামগ্রী। প্রতিটি সবুজ পছন্দের শুরু হোক AGRIVA-র সঙ্গে।</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#plant-catalogue" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#315d43] px-7 text-sm font-bold text-white shadow-lg shadow-[#315d43]/15 transition hover:-translate-y-0.5 hover:bg-[#244a34] focus:outline-none focus:ring-2 focus:ring-[#71865c] focus:ring-offset-2">গাছ আবিষ্কার করুন <span className="ml-2" aria-hidden="true">↗</span></a>
              <Link href="/green-exchange" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#aebba5] px-6 text-sm font-bold text-[#315d43] transition hover:bg-white/70">Green Exchange</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#d9ddce] pt-5 text-xs font-semibold text-[#647463] sm:text-sm">
              <span>✳ যত্নে বাছাই করা গাছ</span><span>✳ সারা বাংলাদেশে</span><span>✳ বাগানপ্রেমীদের জন্য</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -right-3 -top-5 h-28 w-28 rounded-full bg-[#dce2c8] sm:-right-6 sm:-top-7 sm:h-40 sm:w-40" />
            <div className="absolute -bottom-5 -left-5 h-28 w-28 rounded-full border border-[#aab99a] sm:-bottom-8 sm:-left-8 sm:h-40 sm:w-40" />
            <div className="relative aspect-[4/4.2] overflow-hidden rounded-[48%_48%_1.5rem_1.5rem] bg-[#e4e8d8] shadow-[0_24px_70px_rgba(48,67,45,.14)]">
              {heroProduct?.image_url ? (
                <Image src={heroProduct.image_url} alt={heroProduct.name} fill priority unoptimized sizes="(max-width: 1024px) 90vw, 45vw" className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_50%_35%,#cbd9b9,#e8eadc_68%)]"><Flower2 size={104} strokeWidth={1} className="text-[#71865c]" /></div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#172c20]/75 via-[#172c20]/15 to-transparent p-6 pt-20 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">A greener everyday</p>
                <p className="mt-1 font-serif text-2xl sm:text-3xl">Grow your happy place.</p>
              </div>
            </div>
            <div className="absolute -bottom-3 right-0 max-w-[190px] rounded-2xl border border-white/70 bg-[#fffef8]/95 p-3 shadow-xl sm:-right-5 sm:bottom-8 sm:p-4">
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#829071]">Made for plant lovers</p>
              <p className="mt-1 text-xs font-semibold leading-5 text-[#354b39]">ছোট্ট যত্নে গড়ে উঠুক আপনার নিজের সবুজ পৃথিবী।</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e5e4d8] bg-[#fffef9]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 text-center sm:grid-cols-4 sm:px-6 lg:px-8">
          <div><p className="font-serif text-xl text-[#315d43]">01</p><p className="mt-1 text-xs font-semibold text-[#718071]">Find your favourite</p></div>
          <div><p className="font-serif text-xl text-[#315d43]">02</p><p className="mt-1 text-xs font-semibold text-[#718071]">Bring nature closer</p></div>
          <div><p className="font-serif text-xl text-[#315d43]">03</p><p className="mt-1 text-xs font-semibold text-[#718071]">Care & grow</p></div>
          <div><p className="font-serif text-xl text-[#315d43]">04</p><p className="mt-1 text-xs font-semibold text-[#718071]">Share the green</p></div>
        </div>
      </section>

      {featuredProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#829071]">The green edit</p><h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#293f30] sm:text-4xl">A few lovely finds</h2><p className="mt-2 text-sm text-[#718071]">আপনার সবুজ কোণের জন্য কিছু পছন্দের গাছ</p></div>
            <a href="#plant-catalogue" className="shrink-0 text-xs font-bold text-[#527451] underline underline-offset-4">সব পণ্য দেখুন</a>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            {featuredProducts.map((product, index) => (
              <Link key={product.id} href={`/plant-market/${encodeURIComponent(product.slug)}`} className="group min-w-0">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[1.2rem] bg-[#e9ecdf] sm:rounded-[1.6rem]">
                  {product.image_url ? <Image src={product.image_url} alt={product.name} fill unoptimized sizes="(max-width: 640px) 48vw, 30vw" className="object-cover transition duration-700 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center"><Flower2 size={48} className="text-[#849575]" /></div>}
                  <span className="absolute left-3 top-3 rounded-full bg-[#fffef2]/90 px-3 py-1 text-[9px] font-bold uppercase tracking-[.14em] text-[#527451]">{index === 0 ? "Featured" : "Plant pick"}</span>
                </div>
                <div className="flex items-start justify-between gap-2 px-1 pt-3"><div className="min-w-0"><h3 className="truncate text-sm font-bold text-[#344a37] sm:text-base">{product.name}</h3><p className="mt-1 text-xs text-[#829071]">{product.category || "Plant Market"}</p></div><p className="shrink-0 text-sm font-extrabold text-[#315d43]">৳{Number(product.price).toLocaleString("en-BD")}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="plant-catalogue" data-storefront-catalogue="plant" className="scroll-mt-4 bg-[#eeefe5] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-7 flex flex-col justify-between gap-4 border-b border-[#d9ddce] pb-5 sm:flex-row sm:items-end">
            <div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#829071]">Explore the collection</p><h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#293f30] sm:text-4xl">{products.length ? "Find your kind of green" : "A greener corner is coming"}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#718071]">{products.length ? "গাছ, চারা ও বাগানের সামগ্রী—আপনার পছন্দের সবুজ সঙ্গীটি খুঁজে নিন।" : "নতুন গাছ ও বাগান-সম্পর্কিত পণ্য যাচাই ও অনুমোদনের পর এখানে দেখা যাবে।"}</p></div>
            <div className="flex flex-wrap gap-2">
              <Link href="/plant-market/cart" className="rounded-full border border-[#bdc8b4] bg-[#fffef9] px-4 py-2 text-xs font-bold text-[#315d43]">Plant Cart</Link>
              <Link href="/plant-market/orders" className="rounded-full border border-[#bdc8b4] bg-[#fffef9] px-4 py-2 text-xs font-bold text-[#315d43]">আমার অর্ডার</Link>
            </div>
          </div>
          {categoryNames.length > 0 && <div className="mb-6 flex gap-2 overflow-x-auto pb-2">{categoryNames.map((category) => <a key={category} href="#plant-product-list" className="shrink-0 rounded-full border border-[#cbd3c2] bg-[#fffef8] px-4 py-2 text-xs font-semibold text-[#526a51] transition hover:bg-[#dfe7d5]">{category}</a>)}</div>}
          {loadFailed ? (
            <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">এই মুহূর্তে Plant Market-এর পণ্য লোড করা যাচ্ছে না। পরে আবার চেষ্টা করুন অথবা <Link className="font-bold underline" href="/marketplace">সাধারণ Marketplace</Link> দেখুন।</div>
          ) : products.length ? (
            <div id="plant-product-list" className="rounded-[1.5rem] border border-[#e1e2d6] bg-[#fffef9] p-3 shadow-[0_12px_40px_rgba(48,62,42,.05)] sm:rounded-[2rem] sm:p-6"><MarketplaceCore products={products} showCategories={true} productHrefPrefix="/plant-market" /></div>
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-[#bdc8b4] bg-[#fffef9] p-7 text-center sm:p-12">
              <Flower2 size={48} strokeWidth={1.2} aria-hidden="true" className="mx-auto text-[#71865c]" />
              <h3 className="mt-4 font-serif text-2xl text-[#344a37]">Your garden story starts here</h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#718071]">যাচাই ও অনুমোদনের পরে নতুন গাছ ও বাগান-সম্পর্কিত পণ্য এখানে দেখা যাবে। ততদিন গাছ বিনিময়ের পোস্ট দেখতে পারেন অথবা Plant Seller হিসেবে আবেদন করতে পারেন।</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/green-exchange/board" className="rounded-full bg-[#315d43] px-5 py-3 text-sm font-bold text-white">Green Exchange দেখুন</Link>
                <Link href="/sell-on-plant-market" className="rounded-full border border-[#bdc8b4] px-5 py-3 text-sm font-bold text-[#315d43]">Plant Seller হন</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-12 sm:grid-cols-3 sm:px-6 sm:py-16 lg:px-8">
        <article className="rounded-2xl bg-[#e8ecdf] p-6"><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#829071]">Plant care</p><h3 className="mt-3 font-serif text-2xl text-[#344a37]">Grow with confidence</h3><p className="mt-2 text-sm leading-6 text-[#718071]">গাছের যত্নের কাজ ও নির্ধারিত তারিখ Personal Garden-এ গুছিয়ে রাখুন।</p><Link href="/garden" className="mt-4 inline-flex text-xs font-bold text-[#527451] underline underline-offset-4">Personal Garden খুলুন ↗</Link></article>
        <article className="rounded-2xl bg-[#f1eadb] p-6"><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#9a8053]">Pass it forward</p><h3 className="mt-3 font-serif text-2xl text-[#51442f]">Share a little green</h3><p className="mt-2 text-sm leading-6 text-[#80745f]">কমিউনিটির সঙ্গে গাছ বিনিময় করুন এবং Green Exchange-এ যুক্ত হোন।</p><Link href="/green-exchange" className="mt-4 inline-flex text-xs font-bold text-[#79623d] underline underline-offset-4">Green Exchange দেখুন ↗</Link></article>
        <article className="rounded-2xl bg-[#e3ebe5] p-6"><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#66816c]">For growers</p><h3 className="mt-3 font-serif text-2xl text-[#344a37]">Sell your plants</h3><p className="mt-2 text-sm leading-6 text-[#718071]">আপনার নার্সারি ও গাছের পণ্য AGRIVA Plant Market-এ উপস্থাপন করুন।</p><Link href="/sell-on-plant-market" className="mt-4 inline-flex text-xs font-bold text-[#527451] underline underline-offset-4">Plant Seller হন ↗</Link></article>
      </section>

      <PlantMarketMobileNav />
    </main>
  );
}
