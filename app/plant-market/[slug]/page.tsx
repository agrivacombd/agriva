import OptimizedImage from "@/components/ui/OptimizedImage";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Droplets, Flower2, Leaf, Package, Ruler, ShoppingCart, Sprout, Sun, Truck, UserRound } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";
import { canonicalPlantProductSlug, resolvePlantProductSlug } from "@/lib/plant-market/product-slugs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PlantMarketAddToCart from "@/components/plant-market/PlantMarketAddToCart";
import PlantProductShare from "@/components/plant-market/PlantProductShare";
import ProductClickTracker from "@/components/marketplace/ProductClickTracker";
import { productDescriptionToText, sanitizeProductDescription } from "@/lib/marketplace/product-description";
import { extractPlantMarketFaqs } from "@/lib/plant-market/faq-from-description";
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
  let {data:product}=await supabase.from("plant_market_products").select("id,name,slug,scientific_name,category,category_slug,plant_size,pot_size,plant_age,sunlight,watering,flowering_season,delivery_area,description,price,stock,unit,image_url,seo_title,seo_description,focus_keyword,seo_keywords,brand,origin,highlights,usage_instructions,image_alt").eq("slug",lookupSlug).eq("status","active").maybeSingle();
  if(!product){
    const {data:alias}=await supabase.from("product_slug_history").select("product_id").eq("market","plant_market").eq("old_slug",lookupSlug).maybeSingle();
    if(alias?.product_id){const result=await supabase.from("plant_market_products").select("id,name,slug,scientific_name,category,category_slug,plant_size,pot_size,plant_age,sunlight,watering,flowering_season,delivery_area,description,price,stock,unit,image_url,seo_title,seo_description,focus_keyword,seo_keywords,brand,origin,highlights,usage_instructions,image_alt").eq("id",alias.product_id).eq("status","active").maybeSingle();product=result.data;}
  }
  if(!product)notFound();
  const canonicalSlug=canonicalPlantProductSlug(product.slug);
  if (slug !== canonicalSlug) permanentRedirect(`/plant-market/${encodeURIComponent(canonicalSlug)}`);
  const { data: relatedProducts } = await supabase.from("plant_market_products")
    .select("id,name,slug,price,stock,unit,image_url")
    .eq("status","active").eq("category_slug",product.category_slug).neq("id",product.id)
    .order("created_at",{ascending:false}).limit(4);
  const safeDescription = sanitizeProductDescription(product.description || "");
  const plainDescription = productDescriptionToText(safeDescription);
  const productFaqs = extractPlantMarketFaqs(safeDescription);
  const base=(process.env.NEXT_PUBLIC_SITE_URL||"https://agriva.com.bd").replace(/\/$/,"");
  const productUrl=`${base}/plant-market/${encodeURIComponent(canonicalSlug)}`;
  const plantProperties:Array<{name:string;value:string|null|undefined}>=[
    {name:"বৈজ্ঞানিক নাম",value:product.scientific_name},
    {name:"গাছের আকার",value:product.plant_size},
    {name:"টবের সাইজ",value:product.pot_size},
    {name:"গাছের বয়স",value:product.plant_age},
    {name:"সূর্যালোক",value:product.sunlight},
    {name:"পানি দেওয়ার নিয়ম",value:product.watering},
    {name:"ফুল ফোটার মৌসুম",value:product.flowering_season},
    {name:"ডেলিভারি এলাকা",value:product.delivery_area},
    {name:"ব্যবহার",value:product.usage_instructions},
  ];
  const additionalProperties=[
    ...plantProperties.filter(({value})=>Boolean(value)).map(({name,value})=>({"@type":"PropertyValue",name,value:value!})),
    ...(Array.isArray(product.highlights)?product.highlights.slice(0,5).map((value:string)=>({"@type":"PropertyValue",name:"গাছের বৈশিষ্ট্য",value})):[]),
  ];
  const schema={"@context":"https://schema.org","@type":"Product","@id":`${productUrl}#product`,mainEntityOfPage:{"@id":productUrl},name:product.name,url:productUrl,description:plainDescription||undefined,category:product.category,image:product.image_url?[product.image_url]:undefined,brand:product.brand?{"@type":"Brand",name:product.brand}:undefined,countryOfOrigin:product.origin||undefined,keywords:[product.focus_keyword,...(Array.isArray(product.seo_keywords)?product.seo_keywords:[])].filter(Boolean).join(", ")||undefined,additionalProperty:additionalProperties.length?additionalProperties:undefined,offers:{"@type":"Offer",priceCurrency:"BDT",price:product.price,availability:Number(product.stock)>0?"https://schema.org/InStock":"https://schema.org/OutOfStock",url:productUrl}};
  const breadcrumbSchema={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem",position:1,name:"হোম",item:base},{"@type":"ListItem",position:2,name:"Plant Market",item:`${base}/plant-market`},{"@type":"ListItem",position:3,name:product.name,item:productUrl}]};
  const isCurryLeaf = /কারিপাতা|curry[-\s]*leaf|curry[-\s]*patta|kari[-\s]*patta|kadi[-\s]*patta|murraya\s+koenigii|bergera\s+koenigii/i.test([product.name, product.scientific_name, product.slug].filter(Boolean).join(" "));
  const curryLeafFaqs = [
    { question: "কারিপাতা গাছের বৈজ্ঞানিক নাম কী?", answer: "কারিপাতা গাছের বহুল ব্যবহৃত বৈজ্ঞানিক নাম Murraya koenigii। কিছু আধুনিক উদ্ভিদতাত্ত্বিক সূত্রে Bergera koenigii নামটিও ব্যবহৃত হয়।" },
    { question: "কারিপাতা গাছ কি টবে লাগানো যায়?", answer: "হ্যাঁ। পর্যাপ্ত পানি নিষ্কাশনের ছিদ্রযুক্ত টবে ঝুরঝুরে, পানি-নিষ্কাশন ভালো এমন মাটিতে কারিপাতা গাছ লাগানো যায়। গাছ বড় হলে প্রয়োজন অনুযায়ী বড় টবে স্থানান্তর করুন।" },
    { question: "কারিপাতা গাছের জন্য কতটুকু রোদ প্রয়োজন?", answer: "কারিপাতা গাছ পূর্ণ রোদ থেকে আংশিক ছায়া—দুই অবস্থাতেই বেড়ে উঠতে পারে। প্রতিদিন কয়েক ঘণ্টা উজ্জ্বল আলো পায় এমন জায়গা বেছে নিন; তীব্র গরমে নতুন বা দুর্বল গাছকে অতিরিক্ত কড়া রোদ থেকে ধীরে ধীরে অভ্যস্ত করুন।" },
    { question: "কারিপাতা গাছে কতবার পানি দিতে হয়?", answer: "নির্দিষ্ট দিন গুনে নয়, মাটির উপরিভাগ কিছুটা শুকিয়েছে কি না দেখে পানি দিন। মাটি আর্দ্র রাখুন, কিন্তু টবে পানি জমতে দেবেন না। গরম ও শুষ্ক আবহাওয়ায় বেশি ঘন ঘন পরীক্ষা করুন।" },
    { question: "কারিপাতা কখন সংগ্রহ করা যায়?", answer: "গাছটি ভালোভাবে প্রতিষ্ঠিত ও পর্যাপ্ত পাতাযুক্ত হলে প্রয়োজনমতো পাতা বা ছোট ডগা সংগ্রহ করুন। একবারে অতিরিক্ত পাতা তুলে ফেলবেন না; গাছের সুস্থ বৃদ্ধির জন্য পর্যাপ্ত পাতা রেখে দিন।" },
    { question: "কারিপাতা গাছের মাটি কেমন হওয়া উচিত?", answer: "জৈব পদার্থসমৃদ্ধ, ঝুরঝুরে এবং পানি সহজে বের হয়ে যায় এমন দোআঁশ মাটি উপযোগী। ভারী ও পানি আটকে রাখে এমন মাটি এড়িয়ে চলুন।" },
  ];
  const faqSchema = productFaqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: productFaqs.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      }
    : isCurryLeaf
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: curryLeafFaqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;
  const unitLabels:Record<string,string>={piece:"পিস",pcs:"পিস",kg:"কেজি",g:"গ্রাম",pack:"প্যাকেট",bag:"বস্তা",liter:"লিটার"};
  const displayUnit=unitLabels[String(product.unit||"piece").toLowerCase()]||product.unit||"পিস";
  const specs=[["গাছের আকার",product.plant_size,Ruler],["টবের সাইজ",product.pot_size,Flower2],["গাছের বয়স",product.plant_age,Sprout],["সূর্যালোক",product.sunlight,Sun],["পানি",product.watering,Droplets],["ফুল ফোটার মৌসুম",product.flowering_season,Flower2],["ডেলিভারি এলাকা",product.delivery_area,Truck]].filter((item)=>item[1]);
  return (
    <main className="min-h-screen bg-[#f6f8f3] px-3 py-5 text-[#17351f] sm:px-6 sm:py-8">
      <ProductClickTracker market="plant-market" productId={product.id}/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqSchema).replace(/</g,"\\u003c")}}/>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbSchema).replace(/</g,"\\u003c")}}/>
      <div className="mx-auto max-w-7xl">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 sm:text-sm">
          <Link href="/">AGRIVA</Link><span className="text-slate-400">/</span><Link href="/plant-market">Plant Market</Link><span className="text-slate-400">/</span><span className="text-slate-500">{product.name}</span>
        </nav>

        <article className="mt-4 overflow-hidden rounded-[28px] border border-emerald-950/10 bg-white shadow-sm">
          <div className="grid lg:grid-cols-[1.05fr_.95fr]">
            <div className="relative flex min-h-[320px] items-center justify-center bg-gradient-to-br from-[#edf5e8] via-[#f7faf4] to-[#e1efdc] p-4 sm:min-h-[520px] sm:p-8">
              <div className="absolute left-4 top-4 rounded-full border border-white/70 bg-white/85 px-3 py-1.5 text-xs font-bold text-emerald-900 shadow-sm"><Leaf size={14} aria-hidden="true" className="mr-1 inline-block" />Plant Market</div>
              {product.image_url ? <OptimizedImage src={product.image_url} alt={product.image_alt||product.name} className="max-h-[520px] w-full object-contain drop-shadow-sm"/> : <Sprout size={88} strokeWidth={1.3} aria-hidden="true" className="text-emerald-600" />}
            </div>
            <div className="p-5 sm:p-8 lg:p-10">
              <p className="text-sm font-bold text-emerald-700">{product.category}</p>
              <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
              {product.scientific_name&&<p className="mt-2 text-sm italic text-slate-500">{product.scientific_name}</p>}
              <div className="mt-5 flex flex-wrap items-baseline gap-2">
                <p className="text-4xl font-black tracking-tight text-emerald-950">৳{Number(product.price).toLocaleString("bn-BD")}</p>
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
              <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <h2 className="font-extrabold text-emerald-950">কেনার আগে নিশ্চিন্ত থাকুন</h2>
                <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  <p className="flex items-center gap-2"><ShoppingCart size={16} aria-hidden="true" />Checkout-এ অর্ডার ও মোট মূল্য যাচাই</p>
                  <p className="flex items-center gap-2"><Package size={16} aria-hidden="true" />অর্ডারের আগে স্টক পুনরায় যাচাই</p>
                  {product.delivery_area&&<p className="flex items-center gap-2 sm:col-span-2"><Truck size={16} aria-hidden="true" />ডেলিভারি: {product.delivery_area}</p>}
                </div>
              </div>
              <div className="mt-5"><PlantMarketAddToCart productId={product.id} stock={Number(product.stock)} disabled={Number(product.stock)<1}/></div>
              <div className="mt-3"><PlantProductShare name={product.name}/></div>
              <p className="mt-3 text-xs leading-5 text-slate-500">Buy Now করলে Checkout-এ যাবেন। কার্টে আগে যোগ করা পণ্য থাকলে Order Summary-তে সেগুলোও দেখা যাবে।</p>
            </div>
          </div>
        </article>

        <section className="mt-6 grid gap-4 md:grid-cols-[1fr_1fr]">
          <div className="rounded-3xl border border-emerald-950/10 bg-white p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-xl font-black text-emerald-950"><Sprout size={22} aria-hidden="true" />এই গাছটি কোথায় ভালো মানাবে?</h2>
            <p className="mt-3 text-sm leading-7 text-slate-700">{product.usage_instructions||"আপনার বাগান, বারান্দা বা ঘরের উপযোগী জায়গা বেছে নিন। গাছের নির্দিষ্ট আলো ও পানি দেওয়ার নির্দেশনা অনুসরণ করলে পরিচর্যা সহজ হবে।"}</p>
            {product.origin&&<p className="mt-3 text-sm text-slate-500">উৎপত্তিস্থল: {product.origin}</p>}
          </div>
          <div className="rounded-3xl border border-emerald-950/10 bg-white p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-xl font-black text-emerald-950"><UserRound size={22} aria-hidden="true" />দ্রুত পরিচর্যা গাইড</h2>
            <dl className="mt-3 space-y-3">
              {[[ "সূর্যালোক",product.sunlight,Sun],["পানি",product.watering,Droplets],["ফুল/ফল আসার সময়",product.flowering_season,Flower2]].filter((x)=>x[1]).map(([label,value,Icon])=><div key={label} className="flex gap-3 rounded-2xl bg-emerald-50/70 p-3"><Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" /><div><dt className="text-sm font-bold text-emerald-900">{label}</dt><dd className="mt-1 text-sm leading-6 text-slate-700">{value}</dd></div></div>)}
            </dl>
          </div>
        </section>

        {safeDescription&&<section id="plant-product-details" aria-label="পণ্যের বিস্তারিত বিবরণ" className="scroll-mt-24 mt-6 rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm md:p-8">
          <h2 className="mb-4 text-2xl font-black text-emerald-950">পণ্যের বিস্তারিত বিবরণ</h2>
          <div className="break-words text-base leading-8 text-slate-700 [&_h2]:my-3 [&_h2]:text-lg [&_h2]:font-extrabold [&_h3]:my-2 [&_h3]:font-bold [&_p]:my-3 [&_p]:leading-8 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-300 [&_blockquote]:pl-3 [&_a]:font-semibold [&_a]:text-emerald-800 [&_a]:underline" dangerouslySetInnerHTML={{__html:safeDescription}}/>
        </section>}

        {isCurryLeaf && <article aria-labelledby="curry-leaf-guide" className="mt-6 space-y-6">
          <section className="rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm md:p-8">
            <p className="text-sm font-bold text-emerald-700">উদ্ভিদ পরিচিতি ও ব্যবহার</p>
            <h2 id="curry-leaf-guide" className="mt-2 text-2xl font-black text-emerald-950">কারিপাতা গাছ: পরিচিতি, ব্যবহার ও চাষের সম্পূর্ণ নির্দেশিকা</h2>
            <p className="mt-4 text-base leading-8 text-slate-700">কারিপাতা একটি সুগন্ধি বহুবর্ষজীবী গাছ। এর কচি ও পরিণত পাতা দক্ষিণ এশিয়ার রান্নায় ডাল, তরকারি, ভাজি ও মসলা ফোড়নে স্বতন্ত্র ঘ্রাণ ও স্বাদ যোগ করতে ব্যবহৃত হয়। রান্নায় ব্যবহৃত কারিপাতা গাছ কারিপাউডার গাছ নয়; এটি আলাদা একটি উদ্ভিদ। গাছটি বাগান, উঠান কিংবা উপযুক্ত বড় টবে পরিচর্যা করা যায়।</p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl bg-emerald-50 p-4"><dt className="text-xs font-bold text-emerald-800">বৈজ্ঞানিক নাম</dt><dd className="mt-1 font-semibold italic text-slate-800">Murraya koenigii</dd></div>
              <div className="rounded-2xl bg-emerald-50 p-4"><dt className="text-xs font-bold text-emerald-800">পরিবার</dt><dd className="mt-1 font-semibold text-slate-800">Rutaceae</dd></div>
              <div className="rounded-2xl bg-emerald-50 p-4"><dt className="text-xs font-bold text-emerald-800">গাছের ধরন</dt><dd className="mt-1 font-semibold text-slate-800">সুগন্ধি, চিরসবুজ/বহুবর্ষজীবী গুল্ম বা ছোট গাছ</dd></div>
            </dl>
          </section>
          <section className="rounded-3xl border border-emerald-950/10 bg-white p-5 md:p-8">
            <h2 className="text-xl font-black text-emerald-950">কারিপাতা গাছের উপযোগী পরিবেশ</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f6f8f3] p-4"><h3 className="font-extrabold">☀️ আলো ও জায়গা</h3><p className="mt-2 text-sm leading-7 text-slate-700">পূর্ণ রোদ থেকে আংশিক ছায়াযুক্ত উজ্জ্বল স্থান বেছে নিন। নতুন চারা বা টবে থাকা গাছকে হঠাৎ প্রচণ্ড রোদে না দিয়ে ধীরে ধীরে বেশি আলোতে অভ্যস্ত করুন।</p></div>
              <div className="rounded-2xl bg-[#f6f8f3] p-4"><h3 className="font-extrabold">💧 পানি</h3><p className="mt-2 text-sm leading-7 text-slate-700">মাটির উপরিভাগ কিছুটা শুকালে পানি দিন। গাছের গোড়ায় পানি জমে থাকা বা টবের নিচে দীর্ঘক্ষণ পানি আটকে থাকা এড়িয়ে চলুন। বর্ষায় পানি নিষ্কাশন বিশেষভাবে খেয়াল করুন।</p></div>
              <div className="rounded-2xl bg-[#f6f8f3] p-4"><h3 className="font-extrabold">🌱 মাটি ও টব</h3><p className="mt-2 text-sm leading-7 text-slate-700">কম্পোস্ট মেশানো ঝুরঝুরে দোআঁশ মাটি ব্যবহার করুন। টবের নিচে পর্যাপ্ত ছিদ্র থাকা জরুরি। গাছের শিকড় টব ভরে ফেললে ধাপে ধাপে বড় টবে লাগান।</p></div>
              <div className="rounded-2xl bg-[#f6f8f3] p-4"><h3 className="font-extrabold">🌿 সার ও পরিচর্যা</h3><p className="mt-2 text-sm leading-7 text-slate-700">বৃদ্ধির মৌসুমে পরিমিত পরিমাণে পচা জৈব সার বা কম্পোস্ট দিন। গোড়ার আগাছা পরিষ্কার রাখুন এবং শুকনো, রোগাক্রান্ত বা ভাঙা ডাল ছাঁটাই করুন। অতিরিক্ত সার প্রয়োগ করবেন না।</p></div>
            </div>
          </section>
          <section className="rounded-3xl border border-emerald-950/10 bg-white p-5 md:p-8">
            <h2 className="text-xl font-black text-emerald-950">কারিপাতা গাছ লাগানোর নিয়ম</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-7 text-slate-700">
              <li>পানি বের হওয়ার ছিদ্রযুক্ত টব বা পানি নিষ্কাশন ভালো এমন জায়গা নির্বাচন করুন।</li>
              <li>ঝুরঝুরে মাটির সঙ্গে ভালোভাবে পচা কম্পোস্ট মিশিয়ে নিন।</li>
              <li>চারার গোড়ার মাটির বল অক্ষত রেখে গর্তে বসান; শিকড় খুব গভীরে চাপা দেবেন না।</li>
              <li>লাগানোর পর মাটি ভিজিয়ে দিন, তারপর মাটির আর্দ্রতা দেখে পরবর্তী সেচ দিন।</li>
              <li>প্রথম কয়েক দিন চারাকে স্থিতিশীল হতে দিন এবং অতিরিক্ত রোদ, ঝড়ো বাতাস ও জলাবদ্ধতা থেকে রক্ষা করুন।</li>
            </ol>
            <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-7 text-amber-950"><strong>মনে রাখুন:</strong> বীজ থেকে চারা তৈরি করতে হলে সদ্য পাকা বীজ ব্যবহার করা ভালো; শুকনো বা দীর্ঘদিন সংরক্ষিত বীজে অঙ্কুরোদ্গম অনিশ্চিত হতে পারে। চারা বা কাটিংয়ের সফলতা জাত, মৌসুম ও পরিচর্যার ওপর নির্ভর করে।</p>
          </section>
          <section className="rounded-3xl border border-emerald-950/10 bg-white p-5 md:p-8">
            <h2 className="text-xl font-black text-emerald-950">পাতা সংগ্রহ ও গাছ সুস্থ রাখার উপায়</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-700">
              <li>গাছ প্রতিষ্ঠিত ও পর্যাপ্ত পাতাযুক্ত হওয়ার পর প্রয়োজনমতো পাতা সংগ্রহ করুন।</li>
              <li>একবারে গাছের অধিকাংশ পাতা তুলে ফেলবেন না; নতুন বৃদ্ধির জন্য পর্যাপ্ত পাতা রাখুন।</li>
              <li>নিয়মিত হালকা ডগা ছাঁটাই করলে শাখা-প্রশাখা বাড়তে সহায়তা করতে পারে।</li>
              <li>পাতার নিচে পোকা, জাল, দাগ বা অস্বাভাবিক হলদে ভাব আছে কি না পরীক্ষা করুন।</li>
              <li>আক্রান্ত অংশ আলাদা করুন, বাতাস চলাচল নিশ্চিত করুন এবং সমস্যা শনাক্ত না করে নির্বিচারে কীটনাশক ব্যবহার করবেন না।</li>
            </ul>
            <p className="mt-4 text-xs leading-6 text-slate-500">পরিচর্যার ফলাফল গাছের বয়স, চারা/জাত, টবের আকার, আবহাওয়া ও স্থানীয় পরিবেশ অনুযায়ী ভিন্ন হতে পারে।</p>
          </section>
          <section aria-labelledby="curry-leaf-faq" className="rounded-3xl border border-emerald-950/10 bg-white p-5 md:p-8">
            <p className="text-sm font-bold text-emerald-700">প্রশ্ন ও উত্তর</p>
            <h2 id="curry-leaf-faq" className="mt-1 text-xl font-black text-emerald-950">কারিপাতা গাছ সম্পর্কে সাধারণ জিজ্ঞাসা (FAQ)</h2>
            <div className="mt-4 divide-y divide-emerald-100">{curryLeafFaqs.map((faq) => <details key={faq.question} className="py-4"><summary className="cursor-pointer font-bold text-emerald-950">{faq.question}</summary><p className="mt-2 text-sm leading-7 text-slate-700">{faq.answer}</p></details>)}</div>
          </section>
          <section className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-5 md:p-7">
            <h2 className="text-lg font-black text-emerald-950">কারিপাতা গাছের চারা কিনুন AGRIVA Plant Market থেকে</h2>
            <p className="mt-2 text-sm leading-7 text-slate-700">উপরের পণ্যের ছবি, মূল্য, মজুত, বিক্রেতার দেওয়া বিবরণ এবং ডেলিভারি তথ্য দেখে অর্ডার করুন। অর্ডার নিশ্চিত করার আগে Checkout-এ পরিমাণ ও মোট মূল্য যাচাই করে নিন।</p>
            <Link href="/plant-market" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-900 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">Plant Market-এ আরও গাছ দেখুন</Link>
          </section>
        </article>}
        {relatedProducts && relatedProducts.length>0 && <section aria-label="একই ধরনের আরও গাছ" className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold text-emerald-700">আরও পছন্দ</p><h2 className="mt-1 text-2xl font-black">একই ধরনের আরও গাছ ও চারা</h2></div><Link href="/plant-market" className="text-sm font-bold text-emerald-800 underline underline-offset-4">সব গাছ দেখুন →</Link></div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{relatedProducts.map(item=><Link key={item.id} href={"/plant-market/"+encodeURIComponent(canonicalPlantProductSlug(item.slug))} className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex aspect-square items-center justify-center bg-emerald-50">{item.image_url?<OptimizedImage src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain"/>:<Sprout size={48} strokeWidth={1.5} aria-hidden="true" className="text-emerald-600" />}</div><div className="p-3"><h3 className="line-clamp-2 text-sm font-extrabold">{item.name}</h3><p className="mt-2 font-black text-emerald-900">৳{Number(item.price).toLocaleString("bn-BD")} <span className="text-xs font-semibold text-slate-500">/ {unitLabels[String(item.unit||"piece").toLowerCase()]||item.unit||"পিস"}</span></p><p className="mt-1 text-xs text-slate-500">{Number(item.stock)>0?"স্টকে আছে":"স্টক শেষ"}</p></div></Link>)}</div>
        </section>}
      </div>
    </main>
  );
}
