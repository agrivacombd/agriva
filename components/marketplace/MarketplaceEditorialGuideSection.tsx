import Link from "next/link";
import type { MarketplaceEditorialGuide } from "@/lib/marketplace/taxonomy";

export default function MarketplaceEditorialGuideSection({ guide }: { guide: MarketplaceEditorialGuide }) {
  return (
    <section aria-labelledby="marketplace-editorial-guide-title" className="mt-6 rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-7">
      <h2 id="marketplace-editorial-guide-title" className="text-xl font-black text-[#17351f] sm:text-2xl">{guide.heading}</h2>
      <div className="mt-3 max-w-4xl space-y-3 text-sm leading-7 text-slate-700 sm:text-base">
        {guide.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {guide.checklist.map((item, index) => (
          <article key={item.title} className="rounded-2xl border border-emerald-100 bg-[#f7faf5] p-4">
            <p className="text-xs font-black text-emerald-800">যাচাই {String(index + 1).padStart(2, "0")}</p>
            <h3 className="mt-1 font-extrabold text-[#17351f]">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
          </article>
        ))}
      </div>
      {guide.links?.length ? (
        <nav aria-label="সম্পর্কিত AGRIVA সেবা" className="mt-5 flex flex-wrap gap-2">
          {guide.links.map((item) => <Link key={item.href} href={item.href} className="inline-flex min-h-10 items-center rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700">{item.label}</Link>)}
        </nav>
      ) : null}
      {guide.faqs.length ? (
        <section aria-labelledby="marketplace-editorial-faq-title" className="mt-6 border-t border-emerald-100 pt-5">
          <h3 id="marketplace-editorial-faq-title" className="text-lg font-black text-[#17351f]">সাধারণ প্রশ্ন ও উত্তর</h3>
          <div className="mt-2 divide-y divide-emerald-100">
            {guide.faqs.map((faq) => <details key={faq.question} className="py-3">
              <summary className="cursor-pointer font-bold text-[#17351f]">{faq.question}</summary>
              <p className="mt-2 max-w-4xl text-sm leading-7 text-slate-600">{faq.answer}</p>
            </details>)}
          </div>
        </section>
      ) : null}
    </section>
  );
}
