import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import Image from "next/image";
import {
  buildLandingPageStructuredData,
  isSafeLandingCtaUrl,
  normalizeLandingFaq,
  resolveLandingCanonical,
} from "@/lib/seo/landing-page";

type LandingPage = {
  slug: string;
  title: string;
  meta_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  noindex: boolean;
  hero_title: string | null;
  hero_description: string | null;
  body_markdown: string;
  faq: unknown;
  cta_label: string | null;
  cta_url: string | null;
  status: string;
  published_at: string | null;
  reviewed_at: string | null;
  updated_at: string | null;
  page_type: string;
  search_intent: string;
  locale: string;
  primary_keyword: string | null;
  secondary_keywords: string[];
  topic_cluster: string | null;
  audience: string | null;
  source_links: unknown;
  related_urls: string[];
  author_name: string | null;
  reviewer_name: string | null;
  content_reviewed_at: string | null;
  hero_image_url: string | null;
  hero_image_alt: string | null;
};

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");

async function getPage(slug: string): Promise<LandingPage | null> {
  if (!/^[a-z0-9-]{2,180}$/.test(slug)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await supabase
    .from("seo_landing_pages")
    .select("slug,title,meta_title,meta_description,canonical_url,noindex,hero_title,hero_description,body_markdown,faq,cta_label,cta_url,status,published_at,reviewed_at,updated_at,page_type,search_intent,locale,primary_keyword,secondary_keywords,topic_cluster,audience,source_links,related_urls,author_name,reviewer_name,content_reviewed_at,hero_image_url,hero_image_alt")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data || typeof data.title !== "string" || !data.title.trim()) return null;
  return data as LandingPage;
}

function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return { title: "Page not found", robots: { index: false, follow: false } };

  const title = (page.meta_title || page.title).trim().slice(0, 70);
  const description = (page.meta_description || page.hero_description || "").trim().slice(0, 200);
  const canonical = resolveLandingCanonical(page.slug, page.canonical_url, SITE_URL);

  return {
    title,
    description: description || undefined,
    alternates: { canonical },
    robots: { index: !page.noindex, follow: true },
    openGraph: {
      type: "website",
      siteName: "AGRIVA",
      locale: page.locale === "en-BD" ? "en_BD" : "bn_BD",
      title,
      description: description || undefined,
      url: canonical,
      ...(page.hero_image_url && isSafeLandingCtaUrl(page.hero_image_url) ? { images: [{ url: page.hero_image_url, alt: page.hero_image_alt || page.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description || undefined,
      ...(page.hero_image_url && isSafeLandingCtaUrl(page.hero_image_url) ? { images: [page.hero_image_url] } : {}),
    },
  };
}

function InlineMarkdown({ value }: { value: string }) {
  const parts = value.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link && isSafeLandingCtaUrl(link[2])) {
      if (link[2].startsWith("/") && !link[2].startsWith("//")) {
        return <Link key={index} href={link[2]} className="font-semibold text-emerald-800 underline underline-offset-2">{link[1]}</Link>;
      }
      return <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-800 underline underline-offset-2">{link[1]}</a>;
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

function MarkdownContent({ content }: { content: string }) {
  const lines = (content || "").split(/\r?\n/);
  const blocks: Array<{ type: "paragraph" | "h2" | "h3" | "list"; value: string }> = [];
  for (const raw of lines) {
    const value = raw.trim();
    if (!value) continue;
    if (value.startsWith("### ")) blocks.push({ type: "h3", value: value.slice(4) });
    else if (value.startsWith("## ")) blocks.push({ type: "h2", value: value.slice(3) });
    else if (value.startsWith("# ")) blocks.push({ type: "h2", value: value.slice(2) });
    else if (value.startsWith("- ") || value.startsWith("* ")) blocks.push({ type: "list", value: value.slice(2) });
    else blocks.push({ type: "paragraph", value });
  }

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        if (block.type === "h2") return <h2 key={index} className="pt-4 text-2xl font-black"><InlineMarkdown value={block.value} /></h2>;
        if (block.type === "h3") return <h3 key={index} className="pt-3 text-lg font-black"><InlineMarkdown value={block.value} /></h3>;
        if (block.type === "list") return <p key={index} className="pl-4 leading-7 text-slate-700">• <InlineMarkdown value={block.value} /></p>;
        return <p key={index} className="leading-8 text-slate-700"><InlineMarkdown value={block.value} /></p>;
      })}
    </div>
  );
}

export default async function LandingPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();

  const canonical = resolveLandingCanonical(page.slug, page.canonical_url, SITE_URL);
  const faq = normalizeLandingFaq(page.faq);
  const english = page.locale === "en-BD";
  const structuredData = buildLandingPageStructuredData({
    slug: page.slug,
    title: page.title,
    metaTitle: page.meta_title,
    metaDescription: page.meta_description,
    heroDescription: page.hero_description,
    canonicalUrl: page.canonical_url,
    noindex: page.noindex,
    faq,
    datePublished: page.published_at,
    dateModified: page.updated_at || page.content_reviewed_at || page.reviewed_at,
    pageType: page.page_type,
    locale: page.locale,
    primaryKeyword: page.primary_keyword,
    authorName: page.author_name,
    heroImageUrl: page.hero_image_url && isSafeLandingCtaUrl(page.hero_image_url) ? page.hero_image_url : null,
  }, SITE_URL);
  const hasSafeCta = Boolean(page.cta_label && isSafeLandingCtaUrl(page.cta_url));
  const ctaIsExternal = Boolean(page.cta_url && /^https:\/\//i.test(page.cta_url));

  return (
    <main className="min-h-screen bg-[#f6f8f3] px-4 py-10 text-[#17351f] sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }} />
      <article className="mx-auto max-w-4xl">
        <nav aria-label="Breadcrumb" className="text-sm text-emerald-800">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/">{english ? "Home" : "হোম"}</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href={english ? "/en/blog" : "/blog"}>{english ? "Agriculture Knowledge" : "কৃষি জ্ঞান"}</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold">{page.title}</li>
          </ol>
        </nav>
        <header className="mt-6 rounded-3xl bg-gradient-to-br from-emerald-950 to-emerald-700 p-7 text-white sm:p-12">
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">{page.hero_title || page.title}</h1>
          {page.hero_image_url && isSafeLandingCtaUrl(page.hero_image_url) && <Image src={page.hero_image_url} alt={page.hero_image_alt || page.title} width={1200} height={630} unoptimized className="mt-6 max-h-[420px] w-full rounded-2xl object-cover" />}
          {page.hero_description && <p className="mt-5 max-w-3xl leading-8 text-emerald-50">{page.hero_description}</p>}
          {hasSafeCta && page.cta_url && page.cta_label && (
            ctaIsExternal
              ? <a href={page.cta_url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-emerald-900">{page.cta_label}</a>
              : <Link href={page.cta_url} className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-emerald-900">{page.cta_label}</Link>
          )}
        </header>
        <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-10">
          <MarkdownContent content={page.body_markdown} />
        </section>
        {(page.content_reviewed_at || page.reviewed_at) && (
          <p className="mt-4 text-xs text-slate-500">{english ? "Last reviewed: " : "সর্বশেষ পর্যালোচনা: "}<time dateTime={page.content_reviewed_at || page.reviewed_at || ""}>{new Date(page.content_reviewed_at || page.reviewed_at || "").toLocaleDateString(page.locale || "bn-BD", { year: "numeric", month: "long", day: "numeric" })}</time></p>
        )}
        {(page.author_name || page.reviewer_name) && (
          <p className="mt-2 text-xs text-slate-600">
            {page.author_name && <>{english ? "Author: " : "লেখক: "}{page.author_name}</>}
            {page.author_name && page.reviewer_name && " · "}
            {page.reviewer_name && <>{english ? "Reviewer: " : "পর্যালোচক: "}{page.reviewer_name}</>}
          </p>
        )}
        {Array.isArray(page.source_links) && page.source_links.length > 0 && (
          <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-black">{english ? "Sources" : "তথ্যসূত্র"}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
              {page.source_links.flatMap((item, index) => {
                if (!item || typeof item !== "object") return [];
                const source = item as { label?: unknown; url?: unknown };
                const label = typeof source.label === "string" ? source.label : "";
                const url = typeof source.url === "string" ? source.url : "";
                return label && /^https:\/\//i.test(url) && isSafeLandingCtaUrl(url)
                  ? [<li key={index}><a href={url} target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">{label}</a></li>]
                  : [];
              })}
            </ul>
          </section>
        )}
        {Array.isArray(page.related_urls) && page.related_urls.some((url) => typeof url === "string" && url.startsWith("/") && !url.startsWith("//")) && (
          <nav aria-label="সম্পর্কিত পৃষ্ঠা" className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-black">{english ? "Related pages" : "সম্পর্কিত পৃষ্ঠা"}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
              {page.related_urls.filter((url) => typeof url === "string" && url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")).map((url) => (
                <li key={url}><Link href={url} className="text-emerald-800 underline">{url.replace(/^\//, "").replace(/-/g, " ")}</Link></li>
              ))}
            </ul>
          </nav>
        )}
        {faq.length > 0 && (
          <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-10">
            <h2 className="text-2xl font-black">{english ? "Frequently Asked Questions" : "সাধারণ জিজ্ঞাসা"}</h2>
            <div className="mt-4 space-y-4">
              {faq.map((item, index) => (
                <div key={index} className="border-b border-slate-100 pb-4">
                  <h3 className="font-bold">{item.question}</h3>
                  <p className="mt-2 leading-7 text-slate-700">{item.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}
        <p className="mt-6 text-xs text-slate-500">{english ? "For agricultural decisions, verify local recommendations with an agriculture officer and authoritative public sources." : "কৃষি-সংক্রান্ত সিদ্ধান্তে স্থানীয় কৃষি কর্মকর্তা ও নির্ভরযোগ্য সরকারি নির্দেশনা যাচাই করুন।"}</p>
      </article>
    </main>
  );
}
