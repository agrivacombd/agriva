import TrackedStudioLink from "@/components/creative-studio/TrackedStudioLink";
import { FRAMES } from "@/components/creative-studio/frame-registry";

export type FrameLandingConfig = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  audience: string;
  useCases: string[];
  templates: { name: string; bangla: string; note: string; detailSlug?: string }[];
  faqs: { q: string; a: string }[];
  keywords: string[];
  featuredFrameId?: string;
};

export default function FrameCategoryLanding({ config }: { config: FrameLandingConfig }) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
  const canonical = `${site}/${config.slug}`;
  const editorHref = config.featuredFrameId
    ? `/photo-frame-maker?frame=${encodeURIComponent(config.featuredFrameId)}#studio-editor`
    : "/photo-frame-maker#studio-editor";
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "AGRIVA", item: site },
      { "@type": "ListItem", position: 2, name: "Photo Frame Maker", item: `${site}/photo-frame-maker` },
      { "@type": "ListItem", position: 3, name: config.title, item: canonical },
    ],
  };
  const page = {
    "@context": "https://schema.org", "@type": "WebPage", name: config.title,
    url: canonical, description: config.description, inLanguage: "bn-BD",
    isPartOf: { "@id": `${site}/#website` }, about: { "@id": `${site}/#organization` },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(page).replace(/</g, "\\u003c") }} />
      <main className="min-h-screen bg-[#f5f8f3] pb-16 text-slate-900">
        <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl px-4 pt-5 text-xs text-slate-500 sm:px-6">
          <TrackedStudioLink href="/" className="hover:text-emerald-800">AGRIVA</TrackedStudioLink><span className="mx-2">/</span><TrackedStudioLink href="/photo-frame-maker" className="hover:text-emerald-800">Photo Frame Maker</TrackedStudioLink><span className="mx-2">/</span><span aria-current="page">{config.title}</span>
        </nav>
        <header className="mt-4 bg-[#0B6B3A] px-4 py-12 text-white sm:py-16">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-extrabold uppercase tracking-[.18em] text-emerald-100">AGRIVA PHOTO FRAME MAKER</p>
            <h1 className="mt-3 max-w-4xl text-3xl font-black leading-tight sm:text-5xl">{config.h1}</h1>
            <p className="mt-5 max-w-3xl text-sm leading-8 text-emerald-50 sm:text-base">{config.intro}</p>
            <TrackedStudioLink href={editorHref} className="mt-7 inline-flex min-h-12 items-center rounded-xl bg-[#F4B400] px-6 py-3 font-extrabold text-[#173b26] hover:bg-amber-300">নিজের ছবি দিয়ে ফ্রেম তৈরি করুন →</TrackedStudioLink>
          </div>
        </header>
        <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
          <section>
            <h2 className="text-2xl font-black">{config.audience}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {config.templates.map((item, index) => { const registeredFrame = FRAMES.find((frame) => frame.name === item.name); return <article key={item.name} className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <div className="flex aspect-[4/3] flex-col items-center justify-center bg-gradient-to-br from-[#0B6B3A] to-[#06452b] p-5 text-center text-white">
                  <span className="text-xs font-bold tracking-widest text-emerald-100">AGRIVA • {String(index + 1).padStart(2, "0")}</span>
                  <strong className="mt-5 text-xl font-black text-[#F4B400]">{registeredFrame?.bnTitle || item.bangla}</strong>
                  <span className="mt-3 text-xs text-emerald-50">{registeredFrame?.name || item.name}</span>
                  <span className="mt-5 text-[10px] font-bold tracking-wider">GROWING LIFE. SHAPING THE FUTURE.</span>
                  <span className="mt-1 text-[10px]">AGRIVA.com.bd</span>
                </div>
                <div className="p-4"><h3 className="font-extrabold">{registeredFrame?.name || item.name}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{item.note}</p>{registeredFrame && <TrackedStudioLink href={`/photo-frame-maker?frame=${encodeURIComponent(registeredFrame.id)}#studio-editor`} className="mt-3 mr-3 inline-flex text-xs font-extrabold text-emerald-800 underline underline-offset-4">Use this frame →</TrackedStudioLink>}{item.detailSlug && <TrackedStudioLink href={`/photo-frame-maker/${item.detailSlug}`} className="mt-3 inline-flex text-xs font-extrabold text-emerald-800 underline underline-offset-4">Frame details & create →</TrackedStudioLink>}</div>
              </article>; })}
            </div>
          </section>
          <section className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
            <h2 className="text-xl font-black">এই ফ্রেমগুলো কীভাবে ব্যবহার করবেন?</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-700">
              <li>AGRIVA Photo Frame Maker খুলে আপনার পছন্দের ক্যাটাগরি থেকে ফ্রেম বেছে নিন।</li>
              <li>নিজের ছবি আপলোড করে crop, zoom ও অবস্থান ঠিক করুন।</li>
              <li>ইচ্ছা হলে নিজের নাম, জেলা, উপজেলা, পরিচয় বা ছোট বার্তা যোগ করুন।</li>
              <li>PNG বা JPG হিসেবে ডাউনলোড করে Facebook, WhatsApp বা Instagram-এ নিজে শেয়ার করুন।</li>
            </ol>
            <p className="mt-4 text-sm leading-7 text-slate-600">ছবি সম্পাদনা আপনার ব্রাউজারেই হয়। সামাজিক মাধ্যমে প্রকাশের আগে ছবিটি দেখে নিন; AGRIVA আপনার হয়ে কোনো অ্যাকাউন্টে পোস্ট করে না।</p>
            <TrackedStudioLink href={editorHref} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-950">Free Photo Frame Maker ব্যবহার করুন →</TrackedStudioLink>
          </section>
          <section>
            <h2 className="text-xl font-black">সাধারণ প্রশ্ন</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {config.faqs.map((faq) => <article key={faq.q} className="rounded-xl border border-emerald-100 bg-white p-4"><h3 className="font-bold text-emerald-900">{faq.q}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{faq.a}</p></article>)}
            </div>
          </section>
          <footer className="rounded-2xl bg-[#0B6B3A] p-6 text-white">
            <h2 className="text-xl font-black">AGRIVA — Growing Life. Shaping The Future.</h2>
            <p className="mt-2 text-sm leading-7 text-emerald-50">বাংলাদেশের কৃষক, বাগানপ্রেমী, কৃষি শিক্ষার্থী ও উদ্যোক্তাদের জন্য AGRIVA-এর কৃষিভিত্তিক ডিজিটাল সেবা।</p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-bold text-[#F4B400]"><TrackedStudioLink href="/photo-frame-maker">Photo Frame Maker</TrackedStudioLink><TrackedStudioLink href="/sell-harvest">Sell Harvest</TrackedStudioLink><TrackedStudioLink href="/plant-market">Plant Market</TrackedStudioLink><TrackedStudioLink href="/marketplace">Marketplace</TrackedStudioLink><TrackedStudioLink href="/blog">Agriculture Blog</TrackedStudioLink><TrackedStudioLink href="/learn">Agriculture Learning</TrackedStudioLink><TrackedStudioLink href="/tools">Agriculture Tools</TrackedStudioLink></div>
          </footer>
        </div>
      </main>
    </>
  );
}
