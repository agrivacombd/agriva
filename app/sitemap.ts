import type { MetadataRoute } from "next";
import { canonicalPlantProductSlug } from "@/lib/plant-market/product-slugs";
import { createClient } from "@supabase/supabase-js";
import { LESSONS } from "@/lib/learn/lessons";
import { ENGLISH_BLOG_ARTICLES } from "@/lib/content/english-blog";
import { MARKETPLACE_CATEGORIES, matchesProductCategory, matchesSubcategory } from "@/lib/marketplace/taxonomy";

type SitemapProduct = { slug: string; updated_at?: string | null; image_url?: string | null; image_urls?: string[] | null; category?: string | null; category_slug?: string | null; subcategory_slug?: string | null };
type SitemapPlantProduct = { slug: string; updated_at?: string | null; image_url?: string | null };
type SitemapJob = { slug: string; updated_at: string | null };
type SitemapExchangeListing = { slug: string; updated_at: string | null };
type SitemapLandingPage = { slug: string; updated_at: string | null; canonical_url?: string | null; page_type?: string | null };
type SitemapArticle = { slug: string; updated_at: string | null };
const isValidSlug = (slug: unknown): slug is string => typeof slug === "string" && /^[a-z0-9\u0980-\u09ff]+(?:-[a-z0-9\u0980-\u09ff]+)*$/.test(slug);

const SITEMAP_PAGE_SIZE = 1000;

type SitemapPageResult<T> = {
  data: T[] | null;
  error: { message: string } | null;
};

async function fetchAllSitemapRows<T>(
  fetchPage: (from: number, to: number) => Promise<SitemapPageResult<T>>,
): Promise<T[]> {
  const rows: T[] = [];

  for (let offset = 0; ; offset += SITEMAP_PAGE_SIZE) {
    const { data, error } = await fetchPage(offset, offset + SITEMAP_PAGE_SIZE - 1);
    if (error) throw new Error(`Sitemap query failed: ${error.message}`);

    const page = data ?? [];
    rows.push(...page);
    if (page.length < SITEMAP_PAGE_SIZE) return rows;
  }
}


// Query Supabase at request time, not during the static production build.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let products: SitemapProduct[] = [];
  let plantProducts: SitemapPlantProduct[] = [];
  let jobs: SitemapJob[] = [];
  let exchangeListings: SitemapExchangeListing[] = [];
  let landingPages: SitemapLandingPage[] = [];
  let cmsArticles: SitemapArticle[] = [];
  let publishedCropFeed: { slug: string; published_at: string }[] = [];
  let categoryUrls: MetadataRoute.Sitemap = [];
  const now = new Date();
  // Only explicitly published feed entries belong in the public sitemap.
  if (url && key) {
    try {
      const publicDb = createClient(url, key);
      const { data, error } = await publicDb.from("crop_health_feed").select("slug,published_at").order("published_at", { ascending: false }).limit(1000);
      if (!error) publishedCropFeed = data || [];
    } catch (error) {
      console.error("Public crop feed sitemap unavailable:", error);
    }
  }


  if (url && key) {
    const supabase = createClient(url, key);
    // Keep the sitemap accessible when an individual catalogue table is temporarily unavailable.
    // A failing optional section must not turn /sitemap.xml into an HTTP 500.
    const results = await Promise.allSettled([
      fetchAllSitemapRows<SitemapProduct>(async (from, to) =>
        supabase.from("products").select("slug,updated_at,image_url,image_urls,category,category_slug,subcategory_slug").eq("status", "active").eq("marketplace_channel", "marketplace").is("deleted_at", null).not("slug", "is", null).order("slug", { ascending: true }).range(from, to),
      ),
      fetchAllSitemapRows<SitemapPlantProduct>(async (from, to) =>
        supabase.from("plant_market_products").select("slug,updated_at,image_url").eq("status", "active").not("slug", "is", null).order("slug", { ascending: true }).range(from, to),
      ),
      fetchAllSitemapRows<SitemapJob>(async (from, to) =>
        supabase.from("job_posts").select("slug,updated_at").eq("status", "published").or("application_deadline.is.null,application_deadline.gt." + now.toISOString()).order("slug", { ascending: true }).range(from, to),
      ),
      fetchAllSitemapRows<SitemapExchangeListing>(async (from, to) =>
        supabase.from("green_exchange_listings").select("slug,updated_at").eq("status", "active").eq("moderation_status", "approved").order("slug", { ascending: true }).range(from, to),
      ),
      fetchAllSitemapRows<SitemapLandingPage>(async (from, to) =>
        supabase.from("seo_landing_pages").select("slug,updated_at,canonical_url,page_type").eq("status", "published").eq("noindex", false).order("slug", { ascending: true }).range(from, to),
      ),
      fetchAllSitemapRows<SitemapArticle>(async (from, to) =>
        supabase.from("content_drafts").select("slug,updated_at").eq("status", "published").eq("content_type", "article").is("deleted_at",null).order("slug", { ascending: true }).range(from, to),
      ),
    ]);
    const sitemapSection = <T,>(index: number, name: string): T[] => {
      const result = results[index];
      if (result.status === "fulfilled") return result.value as T[];
      console.error(`Sitemap section ${name} unavailable:`, result.reason);
      return [];
    };
    const productRows = sitemapSection<SitemapProduct>(0, "products");
    const plantProductRows = sitemapSection<SitemapPlantProduct>(1, "plant_market_products");
    const jobRows = sitemapSection<SitemapJob>(2, "job_posts");
    const exchangeRows = sitemapSection<SitemapExchangeListing>(3, "green_exchange_listings");
    const landingRows = sitemapSection<SitemapLandingPage>(4, "seo_landing_pages");
    const articleRows = sitemapSection<SitemapArticle>(5, "content_drafts");
    plantProducts = plantProductRows.filter((product) => isValidSlug(product.slug));
    jobs = jobRows.filter((job) => isValidSlug(job.slug));
    exchangeListings = exchangeRows.filter((listing) => isValidSlug(listing.slug));
    landingPages = landingRows.filter((page) => {
      if (!isValidSlug(page.slug)) return false;
      if (!page.canonical_url) return true;
      try {
        const canonical = new URL(page.canonical_url, base);
        const standardLanding = canonical.pathname === `/landing/${page.slug}`;
        const frameLanding = ["tool", "product_landing"].includes(page.page_type || "") &&
          canonical.pathname === `/photo-frame-maker/${page.slug}`;
        const alreadyListedFrame = frameLanding && [
          "proud-farmer-frame", "my-first-harvest-frame", "plant-lover-frame", "my-green-garden-frame",
        ].includes(page.slug);
        if (alreadyListedFrame) return false;
        return canonical.origin === new URL(base).origin &&
          (standardLanding || frameLanding) &&
          !canonical.search &&
          !canonical.hash &&
          !canonical.username &&
          !canonical.password;
      } catch {
        return false;
      }
    });
    cmsArticles = articleRows.filter((article) => isValidSlug(article.slug));
    products = productRows.filter((product) => isValidSlug(product.slug));
    categoryUrls = MARKETPLACE_CATEGORIES.flatMap((category) => {
      const categoryHasProducts = products.some((product) => matchesProductCategory(product.category ?? null, category, product.category_slug));
      if (!categoryHasProducts) return [];
      const urls: MetadataRoute.Sitemap = [{ url: `${base}/marketplace/category/${category.slug}`, changeFrequency: "daily", priority: 0.8 }];
      for (const subcategory of category.subcategories) {
        const subcategoryHasProducts = products.some((product) => matchesSubcategory(product.category ?? null, category, subcategory, product.category_slug, product.subcategory_slug));
        if (subcategoryHasProducts) urls.push({ url: `${base}/marketplace/category/${category.slug}/${subcategory.slug}`, changeFrequency: "weekly", priority: 0.7 });
      }
      return urls;
    });
  }

  const staticUrls: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/marketplace`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/sell-on-marketplace`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/sell-on-plant-market`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/become-agro-dealer`, changeFrequency: "monthly", priority: 0.65 },
    { url: `${base}/agriculture-wholesale-marketplace`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/sell-farm-products`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/sell-seeds-online`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/krishi-bazar`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/plant-market`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/photo-frame-maker`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/farmer-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/plant-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/harvest-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/agriculture-identity-card`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/gardening-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/agriculture-student-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/agri-entrepreneur-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/nursery-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/smart-farming-photo-frame`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/photo-frame-maker/proud-farmer-frame`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/photo-frame-maker/my-first-harvest-frame`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/photo-frame-maker/plant-lover-frame`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/photo-frame-maker/my-green-garden-frame`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/ai`, changeFrequency: "weekly", priority: 0.75 },
    { url: `${base}/jobs`, changeFrequency: "daily", priority: 0.85 },
    { url: `${base}/jobs/cv-builder`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/agriculture-calculators`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/land-calculator`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/tools`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/en/tools`, changeFrequency: "weekly", priority: 0.75 },
    { url: `${base}/tools/irrigation-water-calculator`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/tools/harvest-date-calculator`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/tools/farm-weather`, changeFrequency: "daily", priority: 0.75 },
    { url: `${base}/tools/farm-cost-calculator`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/tools/crop-profit-calculator`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/tools/crop-calendar`, changeFrequency: "weekly", priority: 0.75 },
    { url: `${base}/krishi-calculator`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/fertilizer-calculator`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/seed-rate-calculator`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/farming-cost-profit-calculator`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/en`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/en/agriculture-calculators`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/en/fertilizer-calculator`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/en/seed-rate-calculator`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/en/farming-cost-profit-calculator`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${base}/en/crop-calendar`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/en/soil-fertilizer`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/en/crop-choice`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/learn`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/learn/plant-science`, changeFrequency: "weekly", priority: 0.85 },
    ...LESSONS.map((lesson) => ({url: `${base}/learn/${lesson.slug}`, changeFrequency: "monthly" as const, priority: 0.7})),
    { url: `${base}/green-living`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/green-exchange`, changeFrequency: "weekly", priority: 0.75 },
    { url: `${base}/impact`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/weather`, changeFrequency: "daily", priority: 0.75 },
    { url: `${base}/market-prices`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/crop-calendar`, changeFrequency: "weekly", priority: 0.75 },
    { url: `${base}/crop-choice`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/soil-fertilizer`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/sell-harvest`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/buyer-demands`, changeFrequency: "daily", priority: 0.75 },
    { url: `${base}/transport`, changeFrequency: "weekly", priority: 0.65 },
    { url: `${base}/blog`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/en/blog`, changeFrequency: "weekly", priority: 0.75, alternates: { languages: { "bn-BD": `${base}/blog`, en: `${base}/en/blog` } } },
    { url: `${base}/crop-disease`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/about-us`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contact-us`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/privacy-policy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/cookie-policy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms-of-service`, changeFrequency: "yearly", priority: 0.3 },
  ];

  return [
    ...staticUrls,
    ...categoryUrls,
    ...publishedCropFeed.map((item) => ({ url: `${base}/crop-disease/feed/${item.slug}`, lastModified: new Date(item.published_at), changeFrequency: "monthly" as const, priority: 0.65 })),
    ...products.map((product) => ({
      url: `${base}/marketplace/${product.slug}`,
      ...(product.updated_at ? { lastModified: new Date(product.updated_at) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      ...(Array.isArray(product.image_urls) || product.image_url ? { images: [...new Set([...(product.image_urls || []), product.image_url].filter((image): image is string => typeof image === "string" && /^https:\/\//i.test(image)))].slice(0, 10) } : {}),
    })),
    ...plantProducts.map((product) => ({
      url: `${base}/plant-market/${canonicalPlantProductSlug(product.slug)}`,
      ...(product.updated_at ? { lastModified: new Date(product.updated_at) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      ...(product.image_url && /^https:\/\//i.test(product.image_url) ? { images: [product.image_url] } : {}),
    })),
    ...exchangeListings.map((listing) => ({
      url: `${base}/green-exchange/${encodeURIComponent(listing.slug)}`,
      ...(listing.updated_at ? { lastModified: new Date(listing.updated_at) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
    ...jobs.map((job) => ({
      url: `${base}/jobs/${job.slug}`,
      ...(job.updated_at ? { lastModified: new Date(job.updated_at) } : {}),
      changeFrequency: "daily" as const,
      priority: 0.75,
    })),
    ...ENGLISH_BLOG_ARTICLES.map((article) => ({ url: `${base}/en/blog/${article.slug}`, lastModified: new Date(article.publishedAt), changeFrequency: "monthly" as const, priority: 0.65 })),
    ...cmsArticles.map((article) => ({
      url: `${base}/blog/${article.slug}`,
      ...(article.updated_at ? { lastModified: new Date(article.updated_at) } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...landingPages.map((page) => ({
      url: page.canonical_url ? new URL(page.canonical_url, base).toString() : `${base}/landing/${page.slug}`,
      ...(page.updated_at ? { lastModified: new Date(page.updated_at) } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];
}
