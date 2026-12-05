import OptimizedImage from "@/components/ui/OptimizedImage";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Droplets, Flower2, Leaf, Package, Ruler, ShoppingCart, Sprout, Sun, Truck, UserRound, ShieldCheck } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";
import { canonicalPlantProductSlug, resolvePlantProductSlug } from "@/lib/plant-market/product-slugs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PlantMarketAddToCart from "@/components/plant-market/PlantMarketAddToCart";
import PlantProductShare from "@/components/plant-market/PlantProductShare";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import PlantMarketHeader from "@/components/plant-market/PlantMarketHeader";
import PlantMarketStickyBuyBar from "@/components/plant-market/PlantMarketStickyBuyBar";
import PlantMarketVerifiedReviewForm from "@/components/plant-market/PlantMarketVerifiedReviewForm";
import PlantMarketReviewReportButton from "@/components/plant-market/PlantMarketReviewReportButton";
import ProductClickTracker from "@/components/marketplace/ProductClickTracker";
import ProductImageGallery from "@/components/marketplace/ProductImageGallery";
import { productDescriptionToText, sanitizeProductDescription } from "@/lib/marketplace/product-description";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {slug}=await params;const lookupSlug=resolvePlantProductSlug(slug);const supabase=await createSupabaseServerClient();
  let {data}=await supabase.from("plant_market_products").select("name,slug,description,image_url,seo_title,seo_description").eq("slug",lookupSlug).eq("status","active").maybeSingle();
  if(!data){
    const {data:alias}=await supabase.from("product_slug_history").select("product_id").eq("market","plant_market").eq("old_slug",lookupSlug).maybeSingle();
    if(alias?.product_id){const result=await supabase.from("plant_market_products").select("name,slug,description,image_url,seo_title,seo_description").eq("id",alias.product_id).eq("status","active").maybeSingle();data=result.data;}
  }
  if(!data)return {title:"Plant Market পণ্য পাওয়া যায়নি | AGRIVA",robots:{index:false,follow:false}};
  const title=(data.seo_title||`${data.name} | AGRIVA Plant Market`).slice(0,70),description=(data.seo_description||productDescriptionToText(sanitizeProductDescription(data.description||""))||`${data.name} — AGRIVA Plant Market-এ গাছ ও বাগান সামগ্রী।`).slice(0,160);
  const canonicalSlug=canonicalPlantProductSlug(data.slug||lookupSlug);
  return {title,description,alternates:{canonical:`/plant-market/${encodeURIComponent(canonicalSlug)}`},openGraph:{type:"website",locale:"bn_BD",title,description,url:`/plant-market/${encodeURIComponent(canonicalSlug)}`,images:data.image_url?[{url:data.image_url,alt:data.name}]:[]},twitter:{card:data.image_url?"summary_large_image":"summary",title,description,images:data.image_url?[data.image_url]:[]}};
}
export default async function PlantMarketProductPage({params}:Props){
  const {slug}=await params;const lookupSlug=resolvePlantProductSlug(slug);const supabase=await createSupabaseServerClient();
  let {data:product}=await supabase.from("plant_market_products").select("id,seller_id,name,slug,scientific_name,category,category_slug,plant_size,pot_size,plant_age,sunlight,watering,flowering_season,delivery_area,description,price,stock,unit,image_url,image_urls,seo_title,seo_description,focus_keyword,seo_keywords,brand,origin,highlights,usage_instructions,image_alt").eq("slug",lookupSlug).eq("status","active").maybeSingle();
  if(!product){
    const {data:alias}=await supabase.from("product_slug_history").select("product_id").eq("market","plant_market").eq("old_slug",lookupSlug).maybeSingle();
    if(alias?.product_id){const result=await supabase.from("plant_market_products").select("id,seller_id,name,slug,scientific_name,category,category_slug,plant_size,pot_size,plant_age,sunlight,watering,flowering_season,delivery_area,description,price,stock,unit,image_url,image_urls,seo_title,seo_description,focus_keyword,seo_keywords,brand,origin,highlights,usage_instructions,image_alt").eq("id",alias.product_id).eq("status","active").maybeSingle();product=result.data;}
  }
  if(!product)notFound();
  const { data: sellerVerification } = product.seller_id
    ? await supabase.rpc("get_public_plant_seller_verified", { p_seller_id: product.seller_id })
    : { data: false };
  const sellerVerified = sellerVerification === true;
  const [{ data: productReviews }, { data: { user: viewer } }] = await Promise.all([
    supabase.from("plant_market_product_reviews")
      .select("id,rating,review,created_at")
      .eq("product_id", product.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.auth.getUser(),
  ]);
  let reviewFormOrderItemId: string | null = null;
  let hasReviewedPurchase = false;
  let canReportProductReviews = false;
  if (viewer) {
    const { data: eligibleItems } = await supabase.from("plant_market_order_items")
      .select("id,plant_market_orders!inner(buyer_id,status)")
      .eq("product_id", product.id)
      .eq("plant_market_orders.buyer_id", viewer.id)
      .in("plant_market_orders.status", ["delivered", "completed"])
      .limit(20);
    const eligibleIds = (eligibleItems ?? []).map(item => item.id as string);
    canReportProductReviews = eligibleIds.length > 0;
    if (eligibleIds.length) {
      const { data: reviewedIds } = await supabase.rpc("get_my_plant_market_reviewed_order_items", {
        p_order_item_ids: eligibleIds,
      });
      const reviewed = new Set((reviewedIds ?? []) as string[]);
      reviewFormOrderItemId = eligibleIds.find(id => !reviewed.has(id)) ?? null;
      hasReviewedPurchase = !reviewFormOrderItemId;
    }
  }
  const visibleReviews = productReviews ?? [];
  const averageReviewRating = visibleReviews.length
    ? visibleReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / visibleReviews.length
    : 0;
  const canonicalSlug=canonicalPlantProductSlug(product.slug);
  const galleryImages: string[] = Array.isArray(product.image_urls) && product.image_urls.length ? product.image_urls.slice(0, 4) : product.image_url ? [product.image_url] : [];
  if (slug !== canonicalSlug) permanentRedirect(`/plant-market/${encodeURIComponent(canonicalSlug)}`);
  // Fetch a bounded candidate pool, then rank by product relevance instead of
  // requiring an exact category_slug match (which often hides useful matches).
  const { data: recommendationCandidates } = await supabase.from("plant_market_products")
    .select("id,name,slug,price,stock,unit,image_url,category,category_slug,scientific_name,seo_keywords,focus_keyword,brand,origin,sunlight,watering,plant_size,pot_size,highlights")
    .eq("status","active").neq("id",product.id)
    .order("created_at",{ascending:false}).limit(120);

  const normalizeText = (value: unknown) => String(value || "").toLocaleLowerCase("bn-BD")
    .normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const tokenize = (value: unknown) => normalizeText(value).split(/\s+/).filter(token => token.length > 1);
  const currentTokens = new Set(tokenize([
    product.name, product.scientific_name, product.category, product.category_slug,
    product.focus_keyword, ...(Array.isArray(product.seo_keywords) ? product.seo_keywords : []),
    product.brand, product.origin, ...(Array.isArray(product.highlights) ? product.highlights : []),
  ].join(" ")));
  const currentPrice = Number(product.price) || 0;
  const rankedRecommendations = (recommendationCandidates || []).map(candidate => {
    let score = 0;
    if (product.category_slug && candidate.category_slug === product.category_slug) score += 12;
    if (product.category && normalizeText(candidate.category) === normalizeText(product.category)) score += 9;
    if (product.scientific_name && normalizeText(candidate.scientific_name) === normalizeText(product.scientific_name)) score += 10;
    if (product.brand && normalizeText(candidate.brand) === normalizeText(product.brand)) score += 3;
    if (product.origin && normalizeText(candidate.origin) === normalizeText(product.origin)) score += 1.5;

    const candidateTokens = new Set(tokenize([
      candidate.name, candidate.scientific_name, candidate.category, candidate.category_slug,
      candidate.focus_keyword, ...(Array.isArray(candidate.seo_keywords) ? candidate.seo_keywords : []),
      candidate.brand, candidate.origin, ...(Array.isArray(candidate.highlights) ? candidate.highlights : []),
    ].join(" ")));
    let overlap = 0;
    currentTokens.forEach(token => { if (candidateTokens.has(token)) overlap += 1; });
    score += Math.min(overlap * 1.5, 9);

    for (const field of ["sunlight", "watering", "plant_size", "pot_size"] as const) {
      const currentValue = normalizeText(product[field]);
      if (currentValue && currentValue === normalizeText(candidate[field])) score += 1;
    }
    const candidatePrice = Number(candidate.price) || 0;
    if (currentPrice > 0 && candidatePrice > 0) {
      const ratio = Math.max(currentPrice, candidatePrice) / Math.min(currentPrice, candidatePrice);
      if (ratio <= 1.25) score += 3;
      else if (ratio <= 1.75) score += 2;
      else if (ratio <= 2.5) score += 1;
    }
    if (Number(candidate.stock) > 0) score += 0.5;
    return { candidate, score };
  }).filter(item => item.score >= 3)
    .sort((a, b) => b.score - a.score || Number(b.candidate.stock > 0) - Number(a.candidate.stock > 0))
    .slice(0, 4);
  const relatedProducts = rankedRecommendations.map(item => item.candidate);
  const safeDescription = sanitizeProductDescription(product.description || "");
  const plainDescription = productDescriptionToText(safeDescription);
  const base=(process.env.NEXT_PUBLIC_SITE_URL||"https://agriva.com.bd").replace(/\/$/,"");
  const productUrl=`${base}/plant-market/${encodeURIComponent(canonicalSlug)}`;
  const schema={"@context":"https://schema.org","@type":"Product",name:product.name,url:productUrl,description:plainDescription||undefined,category:product.category,image:galleryImages.length?galleryImages:undefined,brand:product.brand?{"@type":"Brand",name:product.brand}:undefined,countryOfOrigin:product.origin||undefined,keywords:[product.focus_keyword,...(Array.isArray(product.seo_keywords)?product.seo_keywords:[])].filter(Boolean).join(", ")||undefined,additionalProperty:Array.isArray(product.highlights)?product.highlights.slice(0,5).map((value:string)=>({"@type":"PropertyValue",name:"Plant feature",value})):undefined,offers:{"@type":"Offer",priceCurrency:"BDT",price:product.price,availability:Number(product.stock)>0?"https://schema.org/InStock":"https://schema.org/OutOfStock",url:productUrl}};
  const breadcrumbSchema={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem",position:1,name:"হোম",item:base},{"@type":"ListItem",position:2,name:"Plant Market",item:`${base}/plant-market`},{"@type":"ListItem",position:3,name:product.name,item:productUrl}]};
  const unitLabels:Record<string,string>={piece:"পিস",pcs:"পিস",kg:"কেজি",g:"গ্রাম",pack:"প্যাকেট",bag:"বস্তা",liter:"লিটার"};
  const displayUnit=unitLabels[String(product.unit||"piece").toLowerCase()]||product.unit||"পিস";
  const specs=[["গাছের আকার",product.plant_size,Ruler],["টবের সাইজ",product.pot_size,Flower2],["গাছের বয়স",product.plant_age,Sprout],["সূর্যালোক",product.sunlight,Sun],["পানি",product.watering,Droplets],["ফুল ফোটার মৌসুম",product.flowering_season,Flower2],["ডেলিভারি এলাকা",product.delivery_area,Truck]].filter((item)=>item[1]);
  return (
    <main data-storefront-detail="plant" className="plant-market-theme min-h-screen bg-[#f6f8f5] pb-40 pt-0 text-[#173629] md:pb-8">
      <PlantMarketHeader />
      <ProductClickTracker market="plant-market" productId={product.id}/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbSchema).replace(/</g,"\\u003c")}}/>
      <div className="mx-auto mt-5 max-w-7xl px-3 sm:mt-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#527451] sm:text-sm">
          <Link href="/">AGRIVA</Link><span className="text-slate-400">/</span><Link href="/plant-market">Plant Market</Link><span className="text-slate-400">/</span><span className="text-slate-500">{product.name}</span>
        </nav>

        <article className="mt-4 overflow-hidden rounded-[1.75rem] border border-[#e1e9e2] bg-[#fffefa] shadow-[0_12px_40px_rgba(23,54,41,.06)]">
          <div className="grid lg:grid-cols-[1.05fr_.95fr]">
            <div className="relative flex min-h-[320px] items-center justify-center bg-[#f0f2e9] p-4 sm:min-h-[520px] sm:p-8">
              <div className="absolute left-4 top-4 rounded-full border border-[#e1e9e2] bg-[#fffefa] px-3 py-1.5 text-xs font-bold text-[#315d43] shadow-sm"><Leaf size={14} aria-hidden="true" className="mr-1 inline-block" />Plant Market</div>
              {galleryImages.length ? <div className="w-full max-w-2xl"><ProductImageGallery images={galleryImages} productName={product.name} imageAlt={product.image_alt||product.name}/></div> : <Sprout size={88} strokeWidth={1.3} aria-hidden="true" className="text-emerald-600" />}
            </div>
            <div className="p-5 sm:p-8 lg:p-10">
              <p className="text-sm font-bold text-[#71865c]">{product.category}</p>
              <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-[#173629] sm:text-4xl">{product.name}</h1>
              {product.scientific_name&&<p className="mt-2 text-sm italic text-slate-500">{product.scientific_name}</p>}
              <div className="mt-5 flex flex-wrap items-baseline gap-2">
                <p className="text-4xl font-semibold tracking-tight text-[#0b6b4f]">৳{Number(product.price).toLocaleString("bn-BD")}</p>
                <span className="text-sm font-semibold text-slate-500">/ {displayUnit}</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className={Number(product.stock)>0?"h-2.5 w-2.5 rounded-full bg-green-500":"h-2.5 w-2.5 rounded-full bg-slate-400"}/>
                <p className="text-sm font-semibold text-slate-600">{Number(product.stock)>0? `স্টকে আছে · ${Number(product.stock).toLocaleString("bn-BD")} ${displayUnit}`:"সাময়িকভাবে স্টক শেষ"}</p>
              </div>
              {Array.isArray(product.highlights)&&product.highlights.length>0&&<ul className="mt-5 space-y-2">{product.highlights.slice(0,4).map((item:string)=><li key={item} className="flex gap-2 text-sm leading-6 text-slate-700"><Check size={16} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" /><span>{item}</span></li>)}</ul>}
              <div className="mt-6 grid grid-cols-2 gap-2.5">
                {specs.slice(0,4).map(([label,value,Icon])=><div key={label} className="rounded-2xl border border-emerald-100 bg-[#f7faf5] p-3"><div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800"><Icon size={15} aria-hidden="true" />{label}</div><div className="mt-1.5 text-sm font-semibold text-slate-700">{value}</div></div>)}
              </div>
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h2 className="font-extrabold text-emerald-950">কেনার আগে নিশ্চিন্ত থাকুন</h2>
                <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  <p className="flex items-center gap-2"><ShoppingCart size={16} aria-hidden="true" />Checkout-এ অর্ডার ও মোট মূল্য যাচাই</p>
                  <p className="flex items-center gap-2"><Package size={16} aria-hidden="true" />অর্ডারের আগে স্টক পুনরায় যাচাই</p>
                  {product.delivery_area&&<p className="flex items-center gap-2 sm:col-span-2"><Truck size={16} aria-hidden="true" />ডেলিভারি: {product.delivery_area}</p>}
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4" aria-label="বিক্রেতা যাচাইয়ের অবস্থা"><div className="flex items-start gap-3"><ShieldCheck size={20} className={sellerVerified ? "mt-0.5 shrink-0 text-emerald-700" : "mt-0.5 shrink-0 text-amber-600"} aria-hidden="true"/><div><p className="text-sm font-extrabold text-emerald-950">{sellerVerified ? "AGRIVA-তে যাচাইকৃত বিক্রেতা" : "বিক্রেতার যাচাইকরণ নিশ্চিত নয়"}</p><p className="mt-1 text-xs leading-5 text-slate-600">{sellerVerified ? "বিক্রেতার পরিচয় AGRIVA verification status অনুযায়ী যাচাইকৃত। পণ্যের বিবরণ ও ডেলিভারির তথ্য অর্ডারের আগে মিলিয়ে নিন।" : "এই পণ্যের বিক্রেতার verified status পাওয়া যায়নি। অর্ডার দেওয়ার আগে পণ্যের বিবরণ ও ডেলিভারি তথ্য ভালোভাবে যাচাই করুন।"}</p><Link href={`/plant-seller/${product.seller_id}`} className="mt-3 inline-flex min-h-10 items-center text-sm font-bold text-emerald-900 underline underline-offset-4">বিক্রেতার সব পণ্য ও প্রোফাইল দেখুন</Link></div></div></div>
              <div id="buy-plant" className="mt-5 scroll-mt-28"><PlantMarketAddToCart productId={product.id} stock={Number(product.stock)} disabled={Number(product.stock)<1}/></div>
              <div className="mt-3"><PlantProductShare name={product.name}/></div>
              <p className="mt-3 text-xs leading-5 text-slate-500">এখনই কিনুন নির্বাচন করলে Checkout-এ যাবেন। কার্টে আগে যোগ করা পণ্য থাকলে অর্ডারের সারাংশে সেগুলোও দেখা যাবে।</p>
            </div>
          </div>
        </article>

        <section aria-label="যাচাইকৃত ক্রেতাদের মতামত" className="mt-6 rounded-3xl border border-[#e1e9e2] bg-[#fffefa] p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.14em] text-emerald-700">যাচাইকৃত ক্রেতাদের মতামত</p>
              <h2 className="mt-2 text-2xl font-black">ক্রেতাদের অভিজ্ঞতা</h2>
            </div>
            <div className="text-right">
              <p className="text-xl font-black text-amber-700">{visibleReviews.length ? averageReviewRating.toFixed(1) : "—"} ★</p>
              <p className="text-xs text-slate-500">{visibleReviews.length.toLocaleString("bn-BD")}টি যাচাইকৃত মতামত</p>
            </div>
          </div>
          {visibleReviews.length ? (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {visibleReviews.map(review => (
                <article key={review.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-amber-700">{"★".repeat(Number(review.rating))}{"☆".repeat(5 - Number(review.rating))}</span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">যাচাইকৃত ক্রেতা</span>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">{review.review}</p>
                  <p className="mt-3 text-xs text-slate-500">{new Date(review.created_at).toLocaleDateString("bn-BD", { timeZone: "Asia/Dhaka" })}</p>
                  {viewer && canReportProductReviews && <PlantMarketReviewReportButton reviewId={review.id} />}
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">এই পণ্যে এখনো কোনো যাচাইকৃত ক্রেতার মতামত নেই। পণ্য পাওয়ার পর যোগ্য ক্রেতারা মতামত দিতে পারবেন।</p>
          )}
          {reviewFormOrderItemId ? (
            <PlantMarketVerifiedReviewForm orderItemId={reviewFormOrderItemId} />
          ) : hasReviewedPurchase ? (
            <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">আপনার eligible purchase-এর জন্য review জমা দেওয়া হয়েছে। ধন্যবাদ!</p>
          ) : (
            <p className="mt-5 text-xs leading-6 text-slate-500">শুধু এই পণ্যটি কিনে ডেলিভারি পাওয়া বা অর্ডার সম্পন্ন হওয়া ক্রেতারাই যাচাইকৃত মতামত দিতে পারবেন।</p>
          )}
        </section>

        {(product.usage_instructions || product.origin || product.sunlight || product.watering || product.flowering_season) && (
          <section className="mt-6 grid gap-4 md:grid-cols-2">
            {(product.usage_instructions || product.origin) && <div className="rounded-3xl border border-[#e1e9e2] bg-[#fffefa] p-5 sm:p-7">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-[#173629]"><Sprout size={22} aria-hidden="true" />গাছের ব্যবহার ও পরিচিতি</h2>
              {product.usage_instructions && <p className="mt-3 text-sm leading-7 text-[#5b6d63]">{product.usage_instructions}</p>}
              {product.origin && <p className="mt-3 text-sm text-[#5b6d63]">উৎপত্তিস্থল: {product.origin}</p>}
            </div>}
            {(product.sunlight || product.watering || product.flowering_season) && <div className="rounded-3xl border border-[#e1e9e2] bg-[#fffefa] p-5 sm:p-7">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-[#173629]"><Leaf size={22} aria-hidden="true" />গাছের যত্ন</h2>
              <dl className="mt-3 space-y-3">
                {[[ "সূর্যালোক",product.sunlight,Sun],["পানি",product.watering,Droplets],["ফুল ফোটার মৌসুম",product.flowering_season,Flower2]].filter((x)=>x[1]).map(([label,value,Icon])=><div key={label} className="flex gap-3 rounded-2xl bg-[#f1f4ed] p-3"><Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#527451]" /><div><dt className="text-sm font-bold text-[#315d43]">{label}</dt><dd className="mt-1 text-sm leading-6 text-[#5b6d63]">{value}</dd></div></div>)}
              </dl>
            </div>}
          </section>
        )}

        <section aria-label="নিজের গাছের যত্ন পরিকল্পনা" className="mt-6 rounded-3xl border border-[#e7e2d5] bg-[#fffefa] p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold tracking-[.14em] text-[#71815d]">PERSONAL GARDEN</p>
              <h2 className="mt-1 text-xl font-black text-[#263b2e] sm:text-2xl">গাছটির যত্নের রুটিন নিজের Garden-এ রাখুন</h2>
              <p className="mt-2 text-sm leading-6 text-[#667264]">পানি দেওয়া, সার প্রয়োগ ও গাছ পরীক্ষা করার তারিখ Personal Garden-এ পরিকল্পনা করে রাখতে পারবেন।</p>
            </div>
            <Link href="/garden" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[#315d43] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#244b35]">Personal Garden খুলুন →</Link>
          </div>
        </section>

        {safeDescription&&<section id="plant-product-details" aria-label="পণ্যের বিস্তারিত বিবরণ" className="scroll-mt-24 mt-6 rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm md:p-8">
          <h2 className="mb-4 text-2xl font-black text-emerald-950">পণ্যের বিস্তারিত বিবরণ</h2>
          <div className="break-words text-base leading-8 text-slate-700 [&_h2]:my-3 [&_h2]:text-lg [&_h2]:font-extrabold [&_h3]:my-2 [&_h3]:font-bold [&_p]:my-3 [&_p]:leading-8 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-300 [&_blockquote]:pl-3 [&_a]:font-semibold [&_a]:text-emerald-800 [&_a]:underline" dangerouslySetInnerHTML={{__html:safeDescription}}/>
        </section>}

        {relatedProducts && relatedProducts.length>0 && <section aria-label="একই ধরনের আরও গাছ" className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold text-emerald-700">আপনার জন্য আরও গাছ</p><h2 className="mt-1 text-2xl font-semibold text-[#173629]">একই ধরনের আরও গাছ ও চারা</h2></div><Link href="/plant-market" className="text-sm font-bold text-emerald-800 underline underline-offset-4">সব গাছ দেখুন →</Link></div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{relatedProducts.map(item=><Link key={item.id} href={"/plant-market/"+encodeURIComponent(canonicalPlantProductSlug(item.slug))} className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex aspect-square items-center justify-center bg-emerald-50">{item.image_url?<OptimizedImage src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain"/>:<Sprout size={48} strokeWidth={1.5} aria-hidden="true" className="text-emerald-600" />}</div><div className="p-3"><h3 className="line-clamp-2 text-sm font-extrabold">{item.name}</h3><p className="mt-2 font-black text-emerald-900">৳{Number(item.price).toLocaleString("bn-BD")} <span className="text-xs font-semibold text-slate-500">/ {unitLabels[String(item.unit||"piece").toLowerCase()]||item.unit||"পিস"}</span></p><p className="mt-1 text-xs text-slate-500">{Number(item.stock)>0?"স্টকে আছে":"স্টক শেষ"}</p></div></Link>)}</div>
        </section>}
      </div>
      <PlantMarketStickyBuyBar price={Number(product.price)} unit={displayUnit} inStock={Number(product.stock)>0} />
      <PlantMarketMobileNav />
    </main>
  );
}
