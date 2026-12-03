import Link from "next/link";
import { getSellerIntentPage } from "@/lib/seo/seller-intent-pages";

const SITE_URL = "https://agriva.com.bd";

export default function SellerIntentLandingPage({ slug }: { slug: string }) {
  const page = getSellerIntentPage(slug);
  if (!page) return null;

  const pageUrl = `${SITE_URL}/${page.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: page.title,
        description: page.description,
        inLanguage: "bn-BD",
        isPartOf: { "@type": "WebSite", name: "AGRIVA", url: SITE_URL },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#service` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "AGRIVA", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: page.h1, item: pageUrl },
        ],
      },
      {
        "@type": "Service",
        "@id": `${pageUrl}#service`,
        name: page.serviceName,
        serviceType: "Agricultural marketplace seller onboarding and product discovery",
        provider: { "@type": "Organization", name: "AGRIVA", url: SITE_URL },
        areaServed: { "@type": "Country", name: "Bangladesh" },
        url: pageUrl,
        description: page.description,
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  return (
    <main className="bg-[#f7f9f5] text-[#17351f]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="border-b border-emerald-950/10 bg-[linear-gradient(120deg,#f7faf3_0%,#edf5e8_58%,#e4f0df_100%)]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <nav aria-label="Breadcrumb" className="mb-7 text-sm text-emerald-800">
            <Link href="/">AGRIVA</Link><span aria-hidden="true"> / </span><span>{page.h1}</span>
          </nav>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">বিক্রেতা হওয়ার সহায়িকা</p>
          <h1 className="mt-4 max-w-4xl text-3xl font-black leading-tight sm:text-5xl">{page.h1}</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-[#526658] sm:text-lg">{page.intro}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={page.ctaHref} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#145b3b] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#104a30] focus:outline-none focus:ring-4 focus:ring-emerald-700/20">{page.ctaLabel}</Link>
            <Link href="/marketplace" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-950/15 bg-white px-6 py-3 text-sm font-bold text-emerald-950 hover:bg-emerald-50">মার্কেটপ্লেস দেখুন</Link>
          </div>
        </div>
      </section>

      {slug === "become-a-seller" && (
        <section aria-labelledby="seller-path-title" className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
          <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 sm:p-7">
            <h2 id="seller-path-title" className="text-xl font-black sm:text-2xl">কোন ধরনের পণ্য বিক্রি করবেন?</h2>
            <p className="mt-2 text-sm leading-6 text-[#526658]">আপনার পণ্যের ধরন অনুযায়ী সঠিক আবেদন বেছে নিন। দুই ধরনের বিক্রির অনুমোদন আলাদা।</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link href="/sell-on-marketplace" className="flex min-h-24 flex-col justify-center rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 transition hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
                <span className="font-extrabold text-emerald-950">বীজ, সার ও কৃষিপণ্য বিক্রি</span>
                <span className="mt-1 text-sm text-emerald-900/75">Marketplace বিক্রেতার আবেদন শুরু করুন</span>
              </Link>
              <Link href="/sell-on-plant-market" className="flex min-h-24 flex-col justify-center rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 transition hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">
                <span className="font-extrabold text-emerald-950">গাছ, চারা ও নার্সারি পণ্য বিক্রি</span>
                <span className="mt-1 text-sm text-emerald-900/75">Plant Market বিক্রেতার আবেদন শুরু করুন</span>
              </Link>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">আবেদন জমা দিলেই বিক্রি শুরু হয় না। যাচাই ও অনুমোদনের পর সংশ্লিষ্ট বিক্রির সুবিধা চালু হবে।</p>
          </div>
        </section>
      )}

      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_18rem] lg:py-16">
        <div className="space-y-10">
          <section>
            <h2 className="text-2xl font-black">কারা এই সুবিধা ব্যবহার করতে পারেন?</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {page.audience.map((item) => <li key={item} className="rounded-xl border border-emerald-950/10 bg-white p-4 text-sm font-semibold">{item}</li>)}
            </ul>
          </section>
          <section>
            <h2 className="text-2xl font-black">AGRIVA-তে কীভাবে এগোবেন</h2>
            <ol className="mt-5 space-y-3">
              {page.steps.map((item, index) => <li key={item} className="flex gap-4 rounded-xl border border-emerald-950/10 bg-white p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-black text-emerald-900">{index + 1}</span><span className="pt-1 text-sm leading-6">{item}</span></li>)}
            </ol>
          </section>
          <section>
            <h2 className="text-2xl font-black">কেন AGRIVA ব্যবহার করবেন?</h2>
            <ul className="mt-5 space-y-3">
              {page.benefits.map((item) => <li key={item} className="flex gap-3 text-sm leading-7"><span className="font-black text-emerald-700" aria-hidden="true">✓</span><span>{item}</span></li>)}
            </ul>
          </section>
          <section>
            <h2 className="text-2xl font-black">সাধারণ প্রশ্ন ও উত্তর</h2>
            <div className="mt-5 space-y-4">
              {page.faqs.map((faq) => <details key={faq.question} className="rounded-xl border border-emerald-950/10 bg-white p-5"><summary className="cursor-pointer font-bold">{faq.question}</summary><p className="mt-3 text-sm leading-7 text-[#526658]">{faq.answer}</p></details>)}
            </div>
          </section>
          <section className="rounded-2xl bg-[#e8f1e3] p-6 sm:p-8">
            <h2 className="text-2xl font-black">English overview</h2>
            <p className="mt-3 text-sm leading-7 text-[#526658]">{page.englishIntro}</p>
            <p className="mt-3 text-xs leading-6 text-[#526658]">Seller access and product publication are subject to applicable review, approval, and AGRIVA policies.</p>
          </section>
        </div>
        <aside className="h-fit rounded-2xl border border-emerald-950/10 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-black">আরও জানুন</h2>
          <div className="mt-4 space-y-3 text-sm font-semibold">
            <Link className="block text-emerald-800 hover:underline" href="/sell-on-marketplace">Marketplace Seller</Link>
            <Link className="block text-emerald-800 hover:underline" href="/sell-on-plant-market">Plant Market Seller</Link>
            <Link className="block text-emerald-800 hover:underline" href="/sell-harvest">Sell Harvest</Link>
            <Link className="block text-emerald-800 hover:underline" href="/krishi-bazar">কৃষি বাজার</Link>
            <Link className="block text-emerald-800 hover:underline" href="/contact-us">যোগাযোগ</Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
