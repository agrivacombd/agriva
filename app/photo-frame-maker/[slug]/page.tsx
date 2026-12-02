import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { FRAME_DETAILS } from "@/lib/creative-studio/frame-details";
import { getFrameById } from "@/components/creative-studio/frame-registry";
import TrackedStudioLink from "@/components/creative-studio/TrackedStudioLink";
import {
  buildLandingPageStructuredData,
  isSafeLandingCtaUrl,
  normalizeLandingFaq,
  normalizeLandingSources,
  normalizeRelatedLandingUrls,
  resolveLandingCanonical,
} from "@/lib/seo/landing-page";

export const dynamic = "force-dynamic";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
type Props = { params: Promise<{ slug: string }> };
type CmsFramePage = {
  slug: string; title: string; meta_title: string | null; meta_description: string | null;
  canonical_url: string | null; noindex: boolean; hero_title: string | null;
  hero_description: string | null; body_markdown: string; faq: unknown;
  cta_label: string | null; cta_url: string | null; page_type: string;
  locale: string; primary_keyword: string | null; audience: string | null;
  source_links: unknown; related_urls: string[]; author_name: string | null;
  reviewer_name: string | null; content_reviewed_at: string | null;
  reviewed_at: string | null; published_at: string | null; updated_at: string | null;
  hero_image_url: string | null; hero_image_alt: string | null;
};

export function generateStaticParams() {
  return FRAME_DETAILS.map((frame) => ({ slug: frame.slug }));
}

async function getCmsFramePage(slug: string): Promise<CmsFramePage | null> {
  if (!/^[a-z0-9-]{2,180}$/.test(slug)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await supabase.from("seo_landing_pages")
      .select("slug,title,meta_title,meta_description,canonical_url,noindex,hero_title,hero_description,body_markdown,faq,cta_label,cta_url,page_type,locale,primary_keyword,audience,source_links,related_urls,author_name,reviewer_name,content_reviewed_at,reviewed_at,published_at,updated_at,hero_image_url,hero_image_alt")
      .eq("slug", slug).eq("status", "published").maybeSingle();
    if (error || !data || !["tool", "product_landing"].includes(data.page_type)) return null;
    const canonical = resolveLandingCanonical(data.slug, data.canonical_url, site);
    if (new URL(canonical).pathname !== `/photo-frame-maker/${slug}`) return null;
    return data as CmsFramePage;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cms = await getCmsFramePage(slug);
  if (cms) {
    const canonical = resolveLandingCanonical(cms.slug, cms.canonical_url, site);
    const title = (cms.meta_title || cms.title).trim().slice(0, 160);
    const description = (cms.meta_description || cms.hero_description || "").trim().slice(0, 320);
    const image = cms.hero_image_url && isSafeLandingCtaUrl(cms.hero_image_url) ? cms.hero_image_url : null;
    return {
      title: { absolute: title }, description: description || undefined,
      alternates: { canonical }, robots: { index: !cms.noindex, follow: true },
      openGraph: { type: "website", siteName: "AGRIVA", locale: cms.locale === "en-BD" ? "en_BD" : "bn_BD", url: canonical, title, description, ...(image ? { images: [{ url: image, alt: cms.hero_image_alt || cms.title }] } : {}) },
      twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
    };
  }
  const detail = FRAME_DETAILS.find((item) => item.slug === slug);
  if (!detail) return { title: "Frame not found", robots: { index: false, follow: false } };
  const registryFrame = getFrameById(detail.frameId);
  const frame = { ...detail, ...(registryFrame ? { name: registryFrame.name, category: registryFrame.category, banglaTitle: registryFrame.bnTitle } : {}) };
  const canonical = `${site}/photo-frame-maker/${frame.slug}`;
  return {
    title: { absolute: frame.title }, description: frame.description,
    keywords: [frame.name + " photo frame", "AGRIVA Photo Frame Maker", frame.category, "কৃষি ফটো ফ্রেম"],
    alternates: { canonical },
    openGraph: { type: "website", url: canonical, siteName: "AGRIVA", locale: "bn_BD", title: frame.title, description: frame.description, images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: `AGRIVA official share image for ${frame.name} frame page` }] },
    twitter: { card: "summary_large_image", title: frame.title, description: frame.description, images: [`${site}/branding/agriva-brand-social-share-1200x630.png`] },
  };
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

function InlineContent({ value }: { value: string }) {
  const parts = value.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link && isSafeLandingCtaUrl(link[2])) {
      if (link[2].startsWith("/") && !link[2].startsWith("//")) return <Link key={index} href={link[2]} className="font-semibold text-emerald-800 underline">{link[1]}</Link>;
      return <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-800 underline">{link[1]}</a>;
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

function CmsMarkdown({ value }: { value: string }) {
  const blocks = (value || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return <div className="space-y-4">{blocks.map((line, index) => {
    if (line.startsWith("### ")) return <h3 key={index} className="pt-3 text-lg font-black"><InlineContent value={line.slice(4)} /></h3>;
    if (line.startsWith("## ") || line.startsWith("# ")) return <h2 key={index} className="pt-4 text-2xl font-black"><InlineContent value={line.slice(line.startsWith("## ") ? 3 : 2)} /></h2>;
    if (line.startsWith("- ") || line.startsWith("* ")) return <p key={index} className="pl-4 leading-7 text-slate-700">• <InlineContent value={line.slice(2)} /></p>;
    return <p key={index} className="leading-8 text-slate-700"><InlineContent value={line} /></p>;
  })}</div>;
}

function CmsFrameDetail({ page }: { page: CmsFramePage }) {
  const canonical = resolveLandingCanonical(page.slug, page.canonical_url, site);
  const faq = normalizeLandingFaq(page.faq);
  const sources = normalizeLandingSources(page.source_links);
  const related = normalizeRelatedLandingUrls(page.related_urls);
  const heroImage = page.hero_image_url && isSafeLandingCtaUrl(page.hero_image_url) ? page.hero_image_url : null;
  const cta = page.cta_url && isSafeLandingCtaUrl(page.cta_url) ? page.cta_url : null;
  const ctaExternal = Boolean(cta && /^https:\/\//i.test(cta));
  const schema = buildLandingPageStructuredData({
    slug: page.slug, title: page.title, metaTitle: page.meta_title,
    metaDescription: page.meta_description, heroDescription: page.hero_description,
    canonicalUrl: page.canonical_url, noindex: page.noindex, faq,
    datePublished: page.published_at, dateModified: page.updated_at || page.content_reviewed_at || page.reviewed_at,
    pageType: page.page_type, locale: page.locale, primaryKeyword: page.primary_keyword,
    authorName: page.author_name, heroImageUrl: heroImage, sourceLinks: sources, audience: page.audience,
  }, site);
  const schemaGraph = schema["@graph"] as Record<string, unknown>[];
  const frameSchema = {
    ...schema,
    "@graph": schemaGraph.map((entry) => entry["@type"] === "BreadcrumbList" ? {
      ...entry,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: page.locale === "en-BD" ? "Home" : "হোম", item: site },
        { "@type": "ListItem", position: 2, name: "Photo Frame Maker", item: `${site}/photo-frame-maker` },
        { "@type": "ListItem", position: 3, name: page.title, item: canonical },
      ],
    } : entry),
  };
  return <main className="min-h-screen bg-[#f5f8f3] px-4 py-10 text-[#17351f] sm:px-6">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(frameSchema) }} />
    <article className="mx-auto max-w-4xl">
      <nav aria-label="Breadcrumb" className="text-sm text-emerald-800"><ol className="flex flex-wrap items-center gap-2"><li><Link href="/">AGRIVA</Link></li><li aria-hidden="true">/</li><li><Link href="/photo-frame-maker">Photo Frame Maker</Link></li><li aria-hidden="true">/</li><li aria-current="page" className="font-semibold">{page.title}</li></ol></nav>
      <header className="mt-6 rounded-3xl bg-gradient-to-br from-emerald-950 to-emerald-700 p-7 text-white sm:p-12">
        <h1 className="text-3xl font-black leading-tight sm:text-5xl">{page.hero_title || page.title}</h1>
        {heroImage && <Image src={heroImage} alt={page.hero_image_alt || page.title} width={1200} height={630} unoptimized className="mt-6 max-h-[420px] w-full rounded-2xl object-cover" />}
        {page.hero_description && <p className="mt-5 max-w-3xl leading-8 text-emerald-50">{page.hero_description}</p>}
        {page.audience && <p className="mt-3 text-sm text-emerald-100">যাদের জন্য: {page.audience}</p>}
        {cta && page.cta_label && (ctaExternal ? <a href={cta} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-emerald-900">{page.cta_label}</a> : <Link href={cta} className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-emerald-900">{page.cta_label}</Link>)}
      </header>
      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-10"><CmsMarkdown value={page.body_markdown} /></section>
      {(page.content_reviewed_at || page.reviewed_at) && <p className="mt-4 text-xs text-slate-500">সর্বশেষ পর্যালোচনা: <time dateTime={page.content_reviewed_at || page.reviewed_at || ""}>{new Date(page.content_reviewed_at || page.reviewed_at || "").toLocaleDateString(page.locale || "bn-BD", { year: "numeric", month: "long", day: "numeric" })}</time></p>}
      {(page.author_name || page.reviewer_name) && <p className="mt-2 text-xs text-slate-600">{page.author_name && <>লেখক: {page.author_name}</>}{page.author_name && page.reviewer_name && " · "}{page.reviewer_name && <>পর্যালোচক: {page.reviewer_name}</>}</p>}
      {sources.length > 0 && <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-black">তথ্যসূত্র</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">{source.label}</a></li>)}</ul></section>}
      {related.length > 0 && <nav aria-label="সম্পর্কিত পৃষ্ঠা" className="mt-6 rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-black">সম্পর্কিত পৃষ্ঠা</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{related.map((url) => <li key={url}><Link href={url} className="text-emerald-800 underline">{url.replace(/^\//, "").replace(/-/g, " ")}</Link></li>)}</ul></nav>}
      {faq.length > 0 && <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-10"><h2 className="text-2xl font-black">সাধারণ জিজ্ঞাসা</h2><div className="mt-4 space-y-4">{faq.map((item, index) => <div key={index} className="border-b border-slate-100 pb-4"><h3 className="font-bold">{item.question}</h3><p className="mt-2 leading-7 text-slate-700">{item.answer}</p></div>)}</div></section>}
      <p className="mt-6 text-xs text-slate-500">কৃষি-সংক্রান্ত তথ্য বা দাবির ক্ষেত্রে নির্ভরযোগ্য উৎস যাচাই করুন।</p>
    </article>
  </main>;
}

export default async function FrameDetailPage({ params }: Props) {
  const { slug } = await params;
  const cms = await getCmsFramePage(slug);
  if (cms) return <CmsFrameDetail page={cms} />;
  const detail = FRAME_DETAILS.find((item) => item.slug === slug);
  if (!detail) notFound();
  const registryFrame = getFrameById(detail.frameId);
  const frame = { ...detail, ...(registryFrame ? { name: registryFrame.name, category: registryFrame.category, banglaTitle: registryFrame.bnTitle } : {}) };
  const canonical = `${site}/photo-frame-maker/${frame.slug}`;
  const schemas = [
    { "@context": "https://schema.org", "@type": "WebPage", "@id": canonical + "#webpage", name: frame.title, url: canonical, description: frame.description, inLanguage: "bn-BD", about: { "@id": `${site}/#organization` }, isPartOf: { "@id": `${site}/#website` } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "AGRIVA", item: site }, { "@type": "ListItem", position: 2, name: "Photo Frame Maker", item: `${site}/photo-frame-maker` }, { "@type": "ListItem", position: 3, name: frame.name, item: canonical }] },
  ];
  const outputs = [{ label: "Portrait", ratio: "4:5", dimensions: "1080 × 1350" }, { label: "Square", ratio: "1:1", dimensions: "1080 × 1080" }, { label: "Story", ratio: "9:16", dimensions: "1080 × 1920" }, { label: "Landscape", ratio: "1200:630", dimensions: "1200 × 630" }];
  return <main className="min-h-screen bg-[#f5f8f3] pb-16 text-slate-900">
    {schemas.map((schema, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />)}
    <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl px-4 pt-6 text-sm text-slate-500"><Link href="/" className="hover:text-emerald-800">AGRIVA</Link><span className="mx-2">/</span><Link href="/photo-frame-maker" className="hover:text-emerald-800">Photo Frame Maker</Link><span className="mx-2">/</span><span aria-current="page">{frame.name}</span></nav>
    <header className="mx-auto mt-5 max-w-5xl px-4">
      <div className="overflow-hidden rounded-3xl bg-[#0B6B3A] text-white">
        <div className="border-b border-white/10 px-6 py-5 text-xs font-extrabold tracking-[.18em] text-emerald-100">AGRIVA PHOTO FRAME MAKER · {frame.category.toUpperCase()}</div>
        <div className="grid gap-6 p-6 sm:grid-cols-[1fr_1.1fr] sm:p-10">
          <div className="flex aspect-[4/5] flex-col justify-between rounded-2xl border border-white/20 bg-gradient-to-b from-emerald-700 via-emerald-800 to-[#063b27] p-5 text-center shadow-inner">
            <div className="text-xs font-bold tracking-widest text-emerald-100">{frame.category.toUpperCase()}</div>
            <div className="rounded-xl border border-white/20 bg-white/5 px-3 py-12"><span className="text-sm text-emerald-100">YOUR PHOTO</span><p className="mt-2 text-xs text-emerald-100/70">Upload your own image in the editor</p></div>
            <div><h2 className="text-xl font-black text-[#F4B400]">{frame.banglaTitle}</h2><p className="mt-2 text-xs font-semibold">GROWING LIFE. SHAPING THE FUTURE.</p><p className="mt-1 text-[10px]">AGRIVA.COM.BD</p></div>
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-200">Frame detail</p>
            <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">{frame.h1}</h1>
            <p className="mt-4 leading-8 text-emerald-50">{frame.summary}</p>
            <TrackedStudioLink href={`/photo-frame-maker?frame=${encodeURIComponent(frame.frameId)}#studio-editor`} className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#F4B400] px-5 py-3 font-extrabold text-[#173b26] hover:bg-amber-300">Create This Photo Frame →</TrackedStudioLink>
          </div>
        </div>
      </div>
    </header>
    <article className="mx-auto mt-8 max-w-5xl space-y-8 px-4">
      <section className="rounded-2xl border border-emerald-100 bg-white p-6 sm:p-8"><h2 className="text-2xl font-black">এই ফ্রেমটি কারা ব্যবহার করবেন?</h2><p className="mt-3 leading-8 text-slate-700">{frame.audience}।</p><h2 className="mt-7 text-xl font-black">কীভাবে ব্যবহার করবেন?</h2><ol className="mt-3 list-decimal space-y-2 pl-5 leading-7 text-slate-700"><li>Create This Photo Frame চাপুন।</li><li>নিজের JPG, PNG অথবা WEBP ছবি আপলোড করুন (সর্বোচ্চ ১২ MB)।</li><li>প্রিভিউতে drag ও zoom করে ছবির অবস্থান ঠিক করুন।</li><li>ঐচ্ছিক নাম, জেলা, উপজেলা, পরিচয় বা বার্তা যোগ করুন।</li><li>PNG অথবা JPG আউটপুট বেছে ডাউনলোড বা সমর্থিত ডিভাইসে শেয়ার করুন।</li></ol></section>
      <section className="rounded-2xl border border-emerald-100 bg-white p-6 sm:p-8"><h2 className="text-2xl font-black">Frame design ও ব্যবহার</h2><p className="mt-3 leading-8 text-slate-700">{frame.designTheme}। ছবি ক্যানভাসের মূল অংশে থাকে; উপরের বিভাগ শিরোনাম ও নিচের AGRIVA পরিচয়-অংশ ডিজাইনে থাকে।</p><ul className="mt-4 list-disc space-y-2 pl-5 leading-7 text-slate-700">{frame.useCases.map((item) => <li key={item}>{item}</li>)}</ul><h3 className="mt-6 text-lg font-black">Supported input ও download formats</h3><p className="mt-2 leading-7 text-slate-700">Input: JPG, PNG ও WEBP (সর্বোচ্চ ১২ MB)। Output: PNG অথবা JPG।</p><h3 className="mt-6 text-lg font-black">Available output dimensions</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{outputs.map((item) => <div key={item.label} className="rounded-xl bg-[#f5f8f3] p-3"><strong>{item.label} · {item.ratio}</strong><p className="mt-1 text-sm text-slate-600">{item.dimensions} px</p></div>)}</div><p className="mt-4 text-sm leading-7 text-slate-600">ছবির মান ও উপযুক্ত orientation আপনার মূল ছবির ওপর নির্ভর করে। ফ্রেমটি ক্যানভাসে ছবি fit করে; ব্যবহার করার আগে preview দেখে নিন।</p></section>
      <section className="rounded-2xl border border-emerald-100 bg-white p-6 sm:p-8"><h2 className="text-2xl font-black">সাধারণ প্রশ্ন</h2><div className="mt-4 space-y-4">{frame.faqs.map((faq) => <div key={faq.question} className="border-b border-slate-100 pb-4"><h3 className="font-bold">{faq.question}</h3><p className="mt-2 leading-7 text-slate-700">{faq.answer}</p></div>)}</div></section>
      <nav aria-label="Related frames" className="flex flex-wrap gap-3"><Link href="/farmer-photo-frame" className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-bold text-emerald-900">Farmer frames</Link><Link href="/plant-photo-frame" className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-bold text-emerald-900">Plant frames</Link><Link href="/harvest-photo-frame" className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-bold text-emerald-900">Harvest frames</Link><Link href="/agriculture-identity-card" className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-bold text-emerald-900">Agriculture identity</Link><Link href="/photo-frame-maker" className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-bold text-emerald-900">All frames</Link></nav>
    </article>
  </main>;
}
