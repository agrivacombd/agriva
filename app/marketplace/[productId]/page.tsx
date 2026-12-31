import type { Metadata } from "next";
import Link from "next/link";
import { Check, Wheat } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import CheckoutButton from "@/components/marketplace/CheckoutButton";
import { isPackagePricedProduct } from "@/lib/marketplace/package-pricing";
import RelatedProductUpsell from "@/components/marketplace/RelatedProductUpsell";
import ProductClickTracker from "@/components/marketplace/ProductClickTracker";
import MetaProductView from "@/components/analytics/MetaProductView";
import ProductImageGallery from "@/components/marketplace/ProductImageGallery";
import ProductShareCard from "@/components/marketplace/ProductShareCard";
import MarketplaceProductDetails from "@/components/marketplace/MarketplaceProductDetails";
import MarketplaceProductReviews from "@/components/marketplace/MarketplaceProductReviews";
import SeedProductInformation from "@/components/marketplace/SeedProductInformation";
import { getProductTaxonomy } from "@/lib/marketplace/taxonomy";
import { getCropGuideLinks } from "@/lib/marketplace/crop-guide-links";
import { getSampleProduct } from "@/lib/marketplace/sample-products";
import { productDescriptionToText, sanitizeProductDescription } from "@/lib/marketplace/product-description";

type ProductPageProps = { params: Promise<{ productId: string }> };
type ProductRecord = {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  category_slug?: string | null;
  subcategory_slug?: string | null;
  price: number | string | null;
  original_price?: number | string | null;
  stock: number | null;
  unit?: string | null;
  shipping_class?: string | null;
  shipping_weight_grams?: number | null;
  description: string | null;
  image_url?: string | null;
  image_urls?: string[] | null;
  commission_percent?: number | null;
  seo_title?: string | null;
  seo_description?: string | null;
  focus_keyword?: string | null;
  seo_keywords?: string[] | null;
  brand?: string | null;
  origin?: string | null;
  highlights?: string[] | null;
  usage_instructions?: string | null;
  image_alt?: string | null;
  product_attributes?: Record<string, unknown> | null;
  product_type?: string | null;
  crop_suitability?: string[] | null;
  composition?: string | null;
  safety_information?: string | null;
  origin_district?: string | null;
  packaging_details?: string | null;
};

function normalizeSlug(value: string) {
  try {
    return decodeURIComponent(value).normalize("NFC").trim().toLocaleLowerCase();
  } catch {
    return value.normalize("NFC").trim().toLocaleLowerCase();
  }
}

async function getPublicProduct(slugOrId: string): Promise<ProductRecord | null> {
  const normalized = normalizeSlug(slugOrId);
  const sample = process.env.NODE_ENV !== "production" ? getSampleProduct(normalized) : null;
  if (sample) return { ...sample, id: sample.id, slug: sample.slug, commission_percent: null } as ProductRecord;

  const supabase = await createSupabaseServerClient();
  const columns = "id,slug,name,category,category_slug,subcategory_slug,price,original_price,stock,unit,shipping_class,shipping_weight_grams,description,image_url,image_urls,seo_title,seo_description,focus_keyword,seo_keywords,brand,origin,highlights,usage_instructions,image_alt,product_attributes,product_type,crop_suitability,composition,safety_information,origin_district,packaging_details";
  const { data: bySlug } = await supabase.from("products").select(columns).eq("slug", normalized).eq("status", "active").eq("marketplace_channel", "marketplace").is("deleted_at", null).maybeSingle();
  if (bySlug) return bySlug as ProductRecord;
  const { data: slugAlias } = await supabase.from("product_slug_history")
    .select("product_id").eq("market", "marketplace").eq("old_slug", normalized).maybeSingle();
  if (slugAlias?.product_id) {
    const { data: aliasedProduct } = await supabase.from("products").select(columns)
      .eq("id", slugAlias.product_id).eq("status", "active")
      .eq("marketplace_channel", "marketplace").is("deleted_at", null).maybeSingle();
    if (aliasedProduct) return aliasedProduct as ProductRecord;
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(normalized)) return null;
  const { data: byId } = await supabase.from("products").select(columns).eq("id", normalized).eq("status", "active").eq("marketplace_channel", "marketplace").is("deleted_at", null).maybeSingle();
  return (byId as ProductRecord | null) ?? null;
}

const cleanText = (value: string) => value.replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { productId } = await params;
  const product = await getPublicProduct(productId);
  if (!product) return { title: "পণ্য পাওয়া যায়নি", robots: { index: false, follow: false } };

  const name = cleanText(product.name);
  // The site layout already defines a title template. Product titles are absolute
  // so the brand is not duplicated in search previews or cut off mid-word.
  const countrySuffix = " in Bangladesh";
  const defaultTitle = name.toLocaleLowerCase().includes("bangladesh") || name.length + countrySuffix.length > 61
    ? name : name + countrySuffix;
  const unbrandedTitle = cleanText(product.seo_title || defaultTitle).replace(/\s*\|\s*AGRIVA\s*$/i, "");
  const titleSuffix = " | AGRIVA";
  const maxTitleLength = 60;
  const maxTitleBaseLength = maxTitleLength - [...titleSuffix].length;
  // Country context is already established by AGRIVA's Bangladesh-first storefront;
  // remove the redundant English suffix before truncating a long custom SEO title.
  const preferredTitle = [...unbrandedTitle].length > maxTitleBaseLength
    ? unbrandedTitle.replace(/\s+in Bangladesh$/i, "")
    : unbrandedTitle;
  const titleCharacters = [...preferredTitle];
  const titleBase = titleCharacters.length > maxTitleBaseLength
    ? (titleCharacters.slice(0, maxTitleBaseLength).join("").replace(/\s+\S*$/, "").trimEnd() ||
      titleCharacters.slice(0, maxTitleBaseLength).join(""))
    : preferredTitle;
  const title = titleBase + titleSuffix;
  const descriptionText = productDescriptionToText(sanitizeProductDescription(product.description || ""));
  const description = cleanText(product.seo_description || descriptionText || ("Explore " + name + " on AGRIVA Marketplace. Check product details, current price, availability and seller-provided information.")).slice(0, 160);
  const image = product.image_url || (Array.isArray(product.image_urls) ? product.image_urls.find(url => typeof url === "string" && url.trim()) : undefined) || undefined;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/marketplace/${product.slug}` },
    ...(product.id.startsWith("sample-") ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title,
      description,
      type: "website",
      locale: "bn_BD",
      url: "/marketplace/" + product.slug,
      ...(image ? { images: [{ url: image, alt: name + " product image" }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { productId } = await params;
  const product = await getPublicProduct(productId);
  if (!product) notFound();
  if (normalizeSlug(productId) !== product.slug) permanentRedirect(`/marketplace/${product.slug}`);

  const taxonomy = getProductTaxonomy(product.category, product.category_slug, product.subcategory_slug);
  const category = taxonomy?.category;
  const cropGuideLinks = getCropGuideLinks(product.slug);
  const subcategory = taxonomy?.subcategory;
  const canonicalPath = "/marketplace/" + product.slug;
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
  const productUrl = base + canonicalPath;
  const isSample = product.id.startsWith("sample-");
  // Package-priced products expose quantity-dependent tiers in the UI; the database base price is not a single purchasable offer.
  const packagePriced = isPackagePricedProduct(product.slug);
  const hasRealPrice = !isSample && !packagePriced && product.price !== null && Number.isFinite(Number(product.price)) && Number(product.price) >= 0;
  const hasStock = product.stock !== null && product.stock !== undefined;
  // Package-priced products have no single base Offer price, but remain purchasable
  // through their quantity tiers. Do not disable their checkout on hasRealPrice.
  const checkoutDisabled = (!packagePriced && !hasRealPrice) || !hasStock || Number(product.stock) < 1;
  const galleryImages = [...new Set([...(Array.isArray(product.image_urls) ? product.image_urls : []), product.image_url].filter((value): value is string => typeof value === "string" && value.trim().length > 0))].slice(0, 4);
  const image = galleryImages[0];
  const description = sanitizeProductDescription(product.description || "");
  // Hard category boundary: no seed information query or rendering for any other category.
  const seedInformation = product.category_slug === "seeds" && !isSample
    ? await (async () => {
        const supabase = await createSupabaseServerClient();
        const [sectionResult, detailResult] = await Promise.all([
          supabase.from("seed_category_content_sections").select("id,title,summary").eq("category_slug", "seeds").eq("is_enabled", true).order("sort_order").order("title"),
          supabase.from("product_seed_details").select("variety_name,germination_rate,purity_rate,seed_treatment,special_warnings,seed_crop_guides(id,crop_name,summary)").eq("product_id", product.id).maybeSingle(),
        ]);
        return { sections: sectionResult.data ?? [], details: detailResult.data ?? null };
      })()
    : null;
  // Show verified, in-stock Marketplace recommendations only. Prioritize the
  // same subcategory/brand without claiming unverified "frequently bought" data.
  const relatedProducts = isSample ? [] : await (async () => {
    const supabase = await createSupabaseServerClient();
    let query = supabase.from("products")
      .select("id,slug,name,price,stock,unit,image_url,subcategory_slug,brand")
      .eq("status", "active")
      .eq("marketplace_channel", "marketplace")      .is("deleted_at", null)
      .neq("id", product.id)
      .gt("stock", 0)
      .not("price", "is", null);
    if (product.category_slug) query = query.eq("category_slug", product.category_slug);
    const { data, error } = await query.order("created_at", { ascending: false }).limit(24);
    if (error) return [];
    const score = (item: { subcategory_slug: string | null; brand: string | null }) =>
      (product.subcategory_slug && item.subcategory_slug === product.subcategory_slug ? 2 : 0)
      + (product.brand && item.brand?.trim().toLowerCase() === product.brand.trim().toLowerCase() ? 1 : 0);
    return (data ?? [])
      .filter(item => Number.isFinite(Number(item.price)) && Number(item.price) >= 0 && Number(item.stock) > 0)
      .sort((a, b) => score(b) - score(a))
      .slice(0, 4);
  })();

  const descriptionText = productDescriptionToText(description);
  const descriptionSummary = descriptionText.length > 210 ? descriptionText.slice(0, 207).replace(/\s+\S*$/, "") + "…" : descriptionText;
  const unitLabels: Record<string, string> = { kg: "কেজি", g: "গ্রাম", piece: "পিস", pack: "প্যাকেট", liter: "লিটার", bag: "বস্তা" };
  const unitLabel = product.unit ? unitLabels[product.unit] || null : null;
  const formattedPrice = product.price !== null && product.price !== undefined && Number.isFinite(Number(product.price))
    ? packagePriced
      ? "৳" + Number(product.price).toLocaleString("en-BD") + " থেকে · প্যাকেজভিত্তিক"
      : "৳" + Number(product.price).toLocaleString("en-BD") + (unitLabel ? " / " + unitLabel : "")
    : "মূল্য উল্লেখ নেই";
  // Show savings only for genuine regular-price discounts. Package-tier seed
  // pricing is calculated separately and must never inherit this badge.
  const discountAmount = !isSample && !packagePriced && product.price != null && product.original_price != null
    && Number.isFinite(Number(product.price)) && Number.isFinite(Number(product.original_price))
    && Number(product.original_price) > Number(product.price) && Number(product.price) >= 0
    ? Number(product.original_price) - Number(product.price)
    : 0;
  const discountPercent = discountAmount > 0
    ? Math.round((discountAmount / Number(product.original_price)) * 100)
    : 0;
  const stockLabel = isSample
    ? "নমুনা তথ্য · বাস্তব স্টক নয়"
    : hasStock
      ? Number(product.stock) > 0
        ? "স্টকে আছে"
        : "স্টকে নেই"
      : "মজুতের তথ্য নেই";

  // Prefer the dedicated brand column; fall back only to a seller-supplied
  // product attribute. Keep SKU distinct from GTIN/global identifiers.
  const attributeBrand = typeof product.product_attributes?.brand === "string"
    ? cleanText(product.product_attributes.brand)
    : "";
  const productBrand = cleanText(product.brand || attributeBrand);
  const productSku = typeof product.product_attributes?.sku === "string"
    ? cleanText(product.product_attributes.sku)
    : "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url: productUrl,
    ...(galleryImages.length ? { image: galleryImages } : {}),
    ...(descriptionText ? { description: descriptionText } : {}),
    category: product.category || undefined,
    ...(productBrand ? { brand: { "@type": "Brand", name: productBrand } } : {}),
    ...(productSku ? { sku: productSku } : {}),
    ...(product.origin ? { countryOfOrigin: product.origin } : {}),
    ...((product.focus_keyword || product.seo_keywords?.length) ? { keywords: [product.focus_keyword, ...(product.seo_keywords || [])].filter(Boolean).join(", ") } : {}),
    ...(product.highlights?.length ? { additionalProperty: product.highlights.slice(0,5).map((value) => ({ "@type": "PropertyValue", name: "Product highlight", value })) } : {}),
    ...(hasRealPrice ? {
      offers: {
        "@type": "Offer",
        priceCurrency: "BDT",
        price: Number(product.price),
        ...(hasStock ? { availability: Number(product.stock) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } : {}),
        url: productUrl,
      },
    } : {}),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "হোম", item: base },
      { "@type": "ListItem", position: 2, name: "মার্কেটপ্লেস", item: base + "/marketplace" },
      ...(category ? [{ "@type": "ListItem", position: 3, name: category.name, item: base + "/marketplace/category/" + category.slug }] : []),
      { "@type": "ListItem", position: category ? 4 : 3, name: product.name, item: productUrl },
    ],
  };
  const faqs = [
    {
      question: product.name + " এর দাম কত?",
      answer: product.price !== null && product.price !== undefined
        ? (packagePriced ? "প্যাকেজ মূল্য: ১ কেজি ৳৩৫০, ২ কেজি ৳৬৫০, ৫ কেজি ৳১,৫৫০ এবং ১০ কেজি ৳২,৮০০। কুরিয়ার চার্জ আলাদা।" : "এই listing-এ দেখানো বর্তমান মূল্য " + formattedPrice + "। অর্ডারের আগে checkout-এ চূড়ান্ত মূল্য ও প্রযোজ্য চার্জ যাচাই করুন।")
        : "এই listing-এ মূল্য উল্লেখ নেই। মূল্য জানতে বিক্রেতার সঙ্গে যোগাযোগ করুন বা পণ্যের অর্ডার-সংক্রান্ত নির্দেশনা দেখুন।",
    },
    {
      question: product.name + " কি এখন পাওয়া যাচ্ছে?",
      answer: isSample
        ? "এটি শুধু প্রিভিউ নমুনা; বাস্তব বিক্রির তালিকা বা স্টক নয়।"
        : hasStock
          ? Number(product.stock) > 0 ? "Listing অনুযায়ী বর্তমানে মজুত আছে। অর্ডার নিশ্চিত করার সময় স্টক আবার যাচাই করুন।" : "Listing অনুযায়ী বর্তমানে স্টক নেই। প্রাপ্যতা জানতে বিক্রেতার সঙ্গে যোগাযোগ করুন।"
          : "এই listing-এ মজুতের তথ্য দেওয়া নেই। অর্ডারের আগে বিক্রেতার কাছ থেকে প্রাপ্যতা নিশ্চিত করুন।",
    },
    {
      question: "কেনার আগে কী কী যাচাই করা উচিত?",
      answer: "পণ্যের নাম ও ধরন, প্যাকেটের পরিমাণ, বিক্রেতার দেওয়া specification, মূল্য, মজুত, ডেলিভারি এবং প্রযোজ্য শর্ত যাচাই করুন। প্রয়োজন হলে অর্ডারের আগে বিক্রেতার কাছে অতিরিক্ত তথ্য চান।",
    },
  ];

  return (
    <main data-storefront-detail="marketplace" className="min-h-screen bg-[#f7f9f7] pb-20 text-[#17351f] sm:pb-0"><ProductClickTracker market="marketplace" productId={product.id} productName={product.name} price={product.price !== null && Number.isFinite(Number(product.price)) ? Number(product.price) : null} categoryName={category?.name || product.category} categorySlug={product.category_slug} subcategorySlug={product.subcategory_slug} /><MetaProductView productId={product.id} price={product.price === null ? Number.NaN : Number(product.price)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }} />

      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-5 sm:py-5 lg:px-8 lg:py-7">
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-y-1 text-xs text-slate-500 sm:mb-4 sm:text-sm">
          <Link href="/" className="hover:text-emerald-800">হোম</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <Link href="/marketplace" className="hover:text-emerald-800">মার্কেটপ্লেস</Link>
          {category && <>
            <span className="mx-2" aria-hidden="true">/</span>
            <Link href={"/marketplace/category/" + category.slug} className="hover:text-emerald-800">{category.name}</Link>
          </>}
          {subcategory && <>
            <span className="mx-2" aria-hidden="true">/</span>
            <Link href={"/marketplace/category/" + category?.slug + "/" + subcategory.slug} className="hover:text-emerald-800">{subcategory.name}</Link>
          </>}
          <span className="mx-2" aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-slate-700">{product.name}</span>
        </nav>


        <section aria-labelledby="product-title" className="grid min-w-0 rounded-2xl border border-emerald-950/10 bg-white shadow-[0_18px_60px_rgba(19,63,43,.08)] lg:grid-cols-[minmax(0,1.03fr)_minmax(0,.97fr)] lg:items-start lg:rounded-3xl">
          <div className="min-w-0 border-b border-slate-100 bg-[#f8faf7] p-3 sm:p-5 lg:sticky lg:top-24 lg:self-start lg:border-b-0 lg:border-r lg:p-6">
            {image ? (
              <ProductImageGallery
                images={galleryImages}
                productName={product.name}
                imageAlt={product.image_alt || (product.name + " — AGRIVA Marketplace product image")}
              />
            ) : (
              <div className="grid aspect-[4/3] w-full place-items-center rounded-xl border border-slate-200 bg-white p-6 text-center sm:aspect-square">
                <div>
                  <Wheat size={52} strokeWidth={1.5} aria-hidden="true" className="text-emerald-600" />
                  <p className="mt-3 text-sm text-slate-600">এই পণ্যের ছবি এখনো যোগ করা হয়নি।</p>
                </div>
              </div>
            )}
          </div>

          <div className="min-w-0 px-4 pb-6 pt-5 sm:p-6 lg:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              {(category || product.category) && <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-emerald-800">{category?.name || product.category}</span>}
              {isSample && <span className="rounded-md bg-amber-50 px-2.5 py-1 text-amber-900">নমুনা প্রিভিউ</span>}
              {product.brand && <span className="min-w-0 break-words text-slate-500">{product.brand}</span>}
            </div>

            <h1 id="product-title" className="mt-3 break-words text-[1.5rem] font-black leading-[1.35] tracking-tight text-slate-950 sm:text-[1.85rem] lg:text-[2.1rem]">{product.name}</h1>
            {product.origin && <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">উৎপত্তিস্থল: {product.origin}</p>}

            <div className="mt-5 rounded-2xl border border-emerald-100 bg-gradient-to-br from-[#eff9f1] to-[#f9fcf8] px-4 py-4 sm:px-5 sm:py-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-emerald-800">বর্তমান মূল্য</p>
                {discountPercent > 0 && <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-extrabold text-rose-800">{discountPercent}% ছাড়</span>}
              </div>
              {discountAmount > 0 && <p className="mt-1 text-sm font-semibold text-slate-500 line-through">৳{Number(product.original_price).toLocaleString("en-BD")}{unitLabel ? " / " + unitLabel : ""}</p>}
              <p className="mt-1 break-words text-[2rem] font-black tracking-tight text-[#123d2b] sm:text-[2.5rem]">{isSample && product.price !== null ? "নমুনা · " : ""}{formattedPrice}</p>
              {discountAmount > 0 && <p className="mt-1 text-xs font-bold text-emerald-800">আপনি সাশ্রয় করছেন ৳{discountAmount.toLocaleString("en-BD")}{unitLabel ? " / " + unitLabel : ""}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                <span className={Number(product.stock) > 0 && !isSample ? "font-bold text-emerald-800" : "font-bold text-rose-700"}>{stockLabel}</span>
                {hasStock && !isSample && <span className="text-slate-600">মজুত: {Number(product.stock).toLocaleString("en-BD")}{unitLabel ? " " + unitLabel : ""}</span>}
              </div>
            </div>

            {descriptionSummary && (
              <div className="mt-3 sm:mt-4">
                <p className="line-clamp-3 break-words text-sm leading-6 text-slate-600">{descriptionSummary}</p>
                {description && <a href="#product-details" className="mt-1.5 inline-flex min-h-9 items-center text-sm font-bold text-emerald-800 underline decoration-emerald-300 underline-offset-4 hover:text-emerald-950">সম্পূর্ণ বিবরণ দেখুন</a>}
              </div>
            )}

            {(product.highlights || []).filter((item) => item.trim()).slice(0, 3).length > 0 && (
              <section aria-label="পণ্যের মূল বৈশিষ্ট্য" className="mt-4 rounded-xl border border-emerald-100 bg-[#f6faf5] p-3.5">
                <h2 className="text-xs font-extrabold text-emerald-950">এক নজরে মূল বৈশিষ্ট্য</h2>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {(product.highlights || []).filter((item) => item.trim()).slice(0, 3).map((item, index) => (
                    <li key={index} className="flex min-w-0 items-start gap-2 text-sm leading-6 text-slate-700">
                      <Check size={16} aria-hidden="true" className="mt-1 shrink-0 text-emerald-700" />
                      <span className="break-words">{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[10px] leading-4 text-slate-500">বৈশিষ্ট্যগুলো বিক্রেতার দেওয়া পণ্যের তথ্য।</p>              </section>
            )}

            <div className="mt-4 grid gap-2 text-xs font-semibold text-emerald-950 sm:grid-cols-2">
              <p className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5"><Check size={16} aria-hidden="true" className="text-emerald-700" /> ক্যাশ অন ডেলিভারিতে অর্ডার</p>
              <p className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"><span className="text-base" aria-hidden="true">৳</span> চূড়ান্ত চার্জ অর্ডারের আগে দেখুন</p>
            </div>
            <div id="purchase-options" className="mt-4 scroll-mt-28 border-t border-slate-100 pt-4">
              {isSample ? (
                <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-bold leading-6 text-amber-900">এটি শুধু UI প্রিভিউ। নমুনা পণ্যে অর্ডার করা যাবে না।</p>
              ) : (
                <CheckoutButton productId={product.id} productSlug={product.slug} productName={product.name} unitPrice={Number(product.price)} stock={Number(product.stock ?? 0)} unitLabel={unitLabel || (isPackagePricedProduct(product.slug) ? "কেজি" : "টি")} shippingClass={product.shipping_class ?? null} shippingWeightGrams={product.shipping_weight_grams ?? null} disabled={checkoutDisabled} />
              )}
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">অর্ডার নিশ্চিত করার আগে পণ্যের পরিমাণ, স্টক ও ডেলিভারিসহ মোট মূল্য যাচাই করুন।</p>
            <ProductShareCard productName={product.name} productUrl={productUrl} imageUrl={image || null} priceLabel={formattedPrice} />
          </div>
        </section>

        <nav aria-label="পণ্যের তথ্য দ্রুত দেখুন" className="mt-4 flex min-w-0 items-center gap-2 overflow-x-auto pb-1 text-xs font-bold sm:mt-5 sm:text-sm">
          <a href="#product-details" className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-emerald-200 bg-white px-4 text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">পণ্যের তথ্য</a>
          {description && <a href="#product-description" className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-emerald-200 bg-white px-4 text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">সম্পূর্ণ বিবরণ</a>}
          {relatedProducts.length > 0 && <a href="#related-marketplace-products" className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-emerald-200 bg-white px-4 text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">সম্পর্কিত পণ্য</a>}
          <a href="#product-faq-heading" className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-emerald-200 bg-white px-4 text-emerald-900 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">সাধারণ প্রশ্ন</a>
        </nav>

        <div className="mt-4 min-w-0 space-y-5 sm:mt-6 sm:space-y-6">
          <MarketplaceProductDetails
            name={product.name}
            category={category?.name || product.category}
            categorySlug={product.category_slug}
            brand={product.brand}
            origin={product.origin}
            priceLabel={formattedPrice}
            stockLabel={stockLabel}
            description={description}
            descriptionText={descriptionText}
            highlights={product.highlights}
            productAttributes={product.product_attributes}
            productType={product.product_type}
            cropSuitability={product.crop_suitability}
            composition={product.composition}
            safetyInformation={product.safety_information}
            originDistrict={product.origin_district}
            packagingDetails={product.packaging_details}
            usageInstructions={product.usage_instructions}
            unitLabel={unitLabel}
            stock={hasStock ? Number(product.stock) : null}
            shippingClass={product.shipping_class}
            shippingWeightGrams={product.shipping_weight_grams}
          />

          {!isSample && <MarketplaceProductReviews productId={product.id} />}

          {seedInformation && <SeedProductInformation sections={seedInformation.sections} details={seedInformation.details} />}

          {cropGuideLinks.length > 0 && (
            <section aria-labelledby="crop-guide-links-heading" className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
              <h2 id="crop-guide-links-heading" className="text-xl font-extrabold text-slate-950 sm:text-2xl">এই ফসলের সহায়ক গাইড</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">বীজ নির্বাচন ও চাষের পরিকল্পনার জন্য AGRIVA-র সংশ্লিষ্ট গাইডগুলো পড়ুন।</p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {cropGuideLinks.map((guide) => (
                  <li key={guide.href} className="rounded-xl border border-slate-200 p-3">
                    <Link href={guide.href} className="font-bold text-emerald-800 underline decoration-emerald-300 underline-offset-4 hover:text-emerald-950">{guide.title}</Link>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{guide.description}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {relatedProducts.length > 0 && (
            <div id="related-marketplace-products" className="scroll-mt-28">
            <RelatedProductUpsell
              products={relatedProducts}
              heading={product.category_slug === "seeds" ? "আপনার প্রয়োজন হতে পারে এমন আরও বীজ" : "সম্পর্কিত আরও পণ্য"}
              subtitle="একই ধরনের আরও পণ্য দেখুন। প্রয়োজন অনুযায়ী একই কার্টে যোগ করতে পারবেন।"
              categoryHref={category ? "/marketplace/category/" + category.slug : "/marketplace"}
            />
            </div>
          )}

          <section aria-labelledby="product-faq-heading" className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
            <h2 id="product-faq-heading" className="text-xl font-extrabold text-slate-950 sm:text-2xl">সাধারণ জিজ্ঞাসা</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {faqs.map(faq => (
                <details key={faq.question} className="group py-3">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold leading-6 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:text-base">
                    <span className="min-w-0">{faq.question}</span>
                    <span aria-hidden="true" className="shrink-0 text-lg text-emerald-700 transition group-open:rotate-45">＋</span>
                  </summary>
                  <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <footer className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs leading-6 text-slate-500">
          পণ্যের তথ্য বিক্রেতার দেওয়া listing-এর ভিত্তিতে দেখানো হয়। কেনার আগে specification, প্রাপ্যতা, মূল্য ও সরবরাহের শর্ত নিশ্চিত করুন।
        </footer>
      </div>
      {!isSample && hasRealPrice && hasStock && Number(product.stock) > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-900/10 bg-white/95 px-3 py-3 shadow-[0_-8px_28px_rgba(15,55,32,.12)] backdrop-blur sm:hidden" data-mobile-product-purchase-bar>
          <div className="mx-auto flex max-w-7xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold text-slate-500">বর্তমান মূল্য</p>
              <p className="truncate text-base font-black text-emerald-950">{formattedPrice}</p>
              <p className="text-[10px] font-semibold text-emerald-700">{stockLabel}</p>
            </div>
            <a href="#purchase-options" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2">
              অর্ডার অপশন দেখুন
            </a>
          </div>
        </div>
      )}
    </main>
  );
}