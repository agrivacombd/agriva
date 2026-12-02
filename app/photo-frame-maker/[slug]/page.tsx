import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FRAME_DETAILS } from "@/lib/creative-studio/frame-details";
import TrackedStudioLink from "@/components/creative-studio/TrackedStudioLink";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return FRAME_DETAILS.map((frame) => ({ slug: frame.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const frame = FRAME_DETAILS.find((item) => item.slug === slug);
  if (!frame) return { title: "Frame not found", robots: { index: false, follow: false } };
  const canonical = `${site}/photo-frame-maker/${frame.slug}`;
  return {
    title: { absolute: frame.title }, description: frame.description,
    keywords: [frame.name + " photo frame", "AGRIVA Photo Frame Maker", frame.category, "কৃষি ফটো ফ্রেম"],
    alternates: { canonical },
    openGraph: { type: "website", url: canonical, siteName: "AGRIVA", locale: "bn_BD", title: frame.title, description: frame.description, images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: `AGRIVA official share image for ${frame.name} frame page` }] },
    twitter: { card: "summary_large_image", title: frame.title, description: frame.description, images: [`${site}/branding/agriva-brand-social-share-1200x630.png`] },
  };
}
export default async function FrameDetailPage({ params }: Props) {
  const { slug } = await params;
  const frame = FRAME_DETAILS.find((item) => item.slug === slug);
  if (!frame) notFound();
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
