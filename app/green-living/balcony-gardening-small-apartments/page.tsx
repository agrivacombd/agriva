import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const pageUrl = `${siteUrl}/green-living/balcony-gardening-small-apartments`;

export const metadata: Metadata = {
  title: "ছোট বারান্দায় বাগান: গাছ, টব ও যত্নের গাইড | AGRIVA",
  description: "ছোট অ্যাপার্টমেন্টের বারান্দায় রোদ, বাতাস, জায়গা ও নিরাপত্তা বুঝে গাছ বাছাই, টব সাজানো, পানি দেওয়া এবং পরিচর্যার সহজ বাংলা গাইড।",
  alternates: { canonical: "/green-living/balcony-gardening-small-apartments" },
  openGraph: {
    type: "article", locale: "bn_BD", url: pageUrl,
    title: "ছোট বারান্দায় বাগান করার সহজ গাইড | AGRIVA",
    description: "বাংলাদেশের অ্যাপার্টমেন্টের ছোট বারান্দায় ব্যবহারযোগ্য গাছ, পাত্র, আলো ও পরিচর্যার পরামর্শ।",
    siteName: "AGRIVA",
  },
  twitter: { card: "summary", title: "ছোট বারান্দায় বাগান | AGRIVA", description: "অল্প জায়গায় বারান্দার বাগান পরিকল্পনা ও যত্নের বাংলা নির্দেশনা।" },
};

const faqs = [
  { q: "ছোট বারান্দায় কোন গাছ দিয়ে শুরু করা ভালো?", a: "বারান্দায় কতক্ষণ রোদ আসে তা দেখে শুরু করুন। রোদ বেশি হলে মরিচ, তুলসী বা পুদিনার মতো উপযোগী গাছ বিবেচনা করা যায়; উজ্জ্বল পরোক্ষ আলোতে মানানসই ইনডোর foliage plant বেছে নিন। গাছের নির্দিষ্ট আলো ও পানির চাহিদা মিলিয়ে নিন।" },
  { q: "বারান্দায় গাছের জন্য কত ঘণ্টা রোদ দরকার?", a: "একটি নির্দিষ্ট সময় সব গাছের জন্য প্রযোজ্য নয়। ফলধারী ও অনেক সবজি গাছে বেশি সরাসরি আলো লাগে; কিছু foliage plant উজ্জ্বল পরোক্ষ আলোতে ভালো থাকে। সকাল ও বিকেলের আলো আলাদা করে পর্যবেক্ষণ করুন।" },
  { q: "বারান্দায় ঝুলন্ত টব ব্যবহার করা নিরাপদ?", a: "শুধু শক্ত, উপযুক্ত support এবং নির্ভরযোগ্য fixing থাকলে ব্যবহার করুন। রেলিংয়ের বাইরে ভারী বা ঝুলন্ত পাত্র রাখবেন না; বাড়ির নিয়ম ও পথচারীর নিরাপত্তা বিবেচনা করুন।" },
  { q: "ছোট বারান্দার গাছে কত ঘন ঘন পানি দেব?", a: "ক্যালেন্ডার ধরে নয়—গাছের ধরন, পাত্র, মাটির মিশ্রণ, রোদ, বাতাস ও আবহাওয়া দেখে পানি দিন। পানি দেওয়ার আগে মাটির আর্দ্রতা এবং পাত্রের drainage পরীক্ষা করুন।" },
  { q: "বর্ষায় বারান্দার গাছ কীভাবে রক্ষা করব?", a: "বৃষ্টির পানি জমছে কি না দেখুন, drainage hole খোলা রাখুন, অতিরিক্ত ভেজা পাত্রকে প্রয়োজনমতো বৃষ্টির সরাসরি ধারা থেকে সরান এবং ঝোড়ো হাওয়ায় পড়ে যেতে পারে এমন পাত্র নিরাপদ করুন।" },
  { q: "ভাড়া বাসার বারান্দায় বাগান করা যাবে?", a: "সাধারণত portable ও হালকা পাত্র দিয়ে শুরু করা সুবিধাজনক। তবে ভবনের নিয়ম, landlord-এর অনুমতি, পানি পড়া, দেয়াল বা মেঝের ক্ষতি এবং রেলিং ব্যবহারের শর্ত আগে জেনে নিন।" },
];

const zones = [
  { title: "সরাসরি রোদ পড়ে", desc: "বারান্দায় কয়েক ঘণ্টা সরাসরি রোদ থাকলে আলোপ্রিয় edible plant বা flowering plant বেছে নিন। পাত্রের আকার ও গাছের পূর্ণবয়স্ক বিস্তার বিবেচনা করুন।", picks: "মরিচ, তুলসী, গাঁদা—স্থানীয় মৌসুম ও পর্যাপ্ত আলো থাকলে" },
  { title: "উজ্জ্বল পরোক্ষ আলো", desc: "রোদ সরাসরি না পড়লেও জায়গাটি উজ্জ্বল হলে ছায়া-সহনশীল foliage plant বা কিছু ভেষজ গাছ বিবেচনা করা যায়।", picks: "মানিপ্ল্যান্ট/পথোস, কিছু ফিলোডেনড্রন, পুদিনা—উপযুক্ত আলো ও বাতাস চলাচলে" },
  { title: "কম আলো", desc: "খুব কম আলোতে গাছের বৃদ্ধি ধীর হতে পারে। অন্ধকার কোণে সবজি বা ফুলের গাছ বসানোর বদলে আলো বাড়ানোর উপায় খুঁজুন অথবা কম আলো সহনশীল indoor plant বেছে নিন।", picks: "স্নেক প্ল্যান্ট বা ZZ plant; কম আলো মানে আলো একেবারেই লাগে না নয়" },
];

const articleJsonLd = {
  "@context": "https://schema.org", "@type": "Article",
  headline: "ছোট বারান্দায় বাগান: গাছ, টব ও যত্নের গাইড",
  description: "বাংলাদেশের ছোট অ্যাপার্টমেন্টের বারান্দায় গাছ নির্বাচন, জায়গা পরিকল্পনা ও পরিচর্যা।",
  mainEntityOfPage: pageUrl, inLanguage: "bn-BD",
  author: { "@type": "Organization", name: "AGRIVA" },
  publisher: { "@type": "Organization", name: "AGRIVA", url: siteUrl },
};
const faqJsonLd = {
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function BalconyGardeningGuide() {
  return (
    <main className="min-h-screen bg-[#f6faf7] text-slate-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([articleJsonLd, faqJsonLd]).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-4xl px-4 pb-14 pt-5 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <Link href="/" className="font-semibold hover:text-emerald-800">AGRIVA</Link><span aria-hidden="true">/</span>
          <Link href="/green-living" className="font-semibold hover:text-emerald-800">Green Living</Link><span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-emerald-900">Balcony Gardening</span>
        </nav>
        <header className="mt-5 rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-700 px-5 py-9 text-white sm:px-9 sm:py-12">
          <p className="text-xs font-black tracking-widest text-emerald-200">AGRIVA GREEN LIVING · SMALL-SPACE GARDENING</p>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-5xl">ছোট বারান্দায় বাগান: গাছ, টব ও যত্নের সহজ গাইড</h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-emerald-50">ছোট অ্যাপার্টমেন্টেও পরিকল্পনা করে সবুজ জায়গা তৈরি করা যায়। আগে বারান্দার আলো, বাতাস, পানি নিষ্কাশন ও নিরাপত্তা বুঝুন; তারপর জায়গার সঙ্গে মানানসই কয়েকটি গাছ দিয়ে শুরু করুন।</p>
        </header>

        <section className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-7">
          <p className="text-xs font-black tracking-wider text-emerald-800">QUICK ANSWER</p>
          <h2 className="mt-2 text-xl font-black text-emerald-950">বারান্দার বাগান শুরু করার ৬ ধাপ</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-700">
            <li>সকাল ও বিকেলে আলো কতক্ষণ আসে পর্যবেক্ষণ করুন।</li><li>বাতাস চলাচল, বৃষ্টির ধারা ও পানি বের হওয়ার পথ দেখুন।</li>
            <li>রেলিং, দরজা ও হাঁটার জায়গা ফাঁকা রেখে layout করুন।</li><li>হালকা, drainage hole-যুক্ত পাত্র বেছে নিন।</li>
            <li>জায়গার আলো অনুযায়ী অল্প কয়েকটি গাছ নিন।</li><li>মাটি পরীক্ষা করে পানি দিন এবং গাছের পরিবর্তন নোট করুন।</li>
          </ol>
        </section>

        <section className="mt-8" aria-labelledby="light-zones">
          <h2 id="light-zones" className="text-2xl font-black text-emerald-950 sm:text-3xl">আলো অনুযায়ী গাছ বাছাই</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">একই অ্যাপার্টমেন্টের দুই বারান্দাতেও আলো আলাদা হতে পারে। নিচের উদাহরণগুলো প্রাথমিক ধারণা—গাছ কেনার আগে নির্দিষ্ট variety-র care requirement মিলিয়ে নিন।</p>
          <div className="mt-4 grid gap-3">
            {zones.map((z) => <article key={z.title} className="rounded-2xl border border-emerald-100 bg-white p-5">
              <h3 className="text-lg font-extrabold text-emerald-950">{z.title}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-700">{z.desc}</p>
              <p className="mt-2 text-sm leading-7 text-emerald-900"><strong>বিবেচনা করতে পারেন:</strong> {z.picks}</p>
            </article>)}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
          <h2 className="text-2xl font-black text-emerald-950">ছোট জায়গার smart layout</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-emerald-900 text-white"><tr><th className="p-3">জায়গা</th><th className="p-3">কীভাবে ব্যবহার করবেন</th><th className="p-3">সতর্কতা</th></tr></thead>
              <tbody className="divide-y divide-emerald-100">
                <tr><td className="p-3 font-semibold">মেঝে</td><td className="p-3">কয়েকটি স্থিতিশীল পাত্র এক পাশে রাখুন।</td><td className="p-3">দরজা, drain ও হাঁটার পথ বন্ধ নয়।</td></tr>
                <tr><td className="p-3 font-semibold">দেয়ালের পাশে</td><td className="p-3">অনুমোদিত shelf বা stand ব্যবহার করুন।</td><td className="p-3">দেয়াল ও fixing-এর ধারণক্ষমতা যাচাই করুন।</td></tr>
                <tr><td className="p-3 font-semibold">রেলিংয়ের ভেতর</td><td className="p-3">নিরাপদভাবে আটকানো ছোট planter বিবেচনা করুন।</td><td className="p-3">বাইরে ঝুলিয়ে বা পথচারীর ওপর কিছু রাখবেন না।</td></tr>
                <tr><td className="p-3 font-semibold">জানালার ধারে</td><td className="p-3">আলোপ্রিয় ছোট পাত্র রাখুন।</td><td className="p-3">ঝড়ো হাওয়া ও পড়ে যাওয়ার ঝুঁকি দেখুন।</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm leading-7 text-slate-600">ভেজা মাটি, পানি ও পাত্রের ওজন শুকনো পাত্রের চেয়ে বেশি হয়। বারান্দার load capacity সম্পর্কে নিশ্চিত না হলে ভারী planter, বড় water tank বা একসঙ্গে অনেক পাত্র রাখবেন না।</p>
        </section>

        <section className="mt-8" aria-labelledby="care">
          <h2 id="care" className="text-2xl font-black text-emerald-950 sm:text-3xl">দৈনন্দিন পরিচর্যা</h2>
          <div className="mt-4 space-y-3">
            <article className="rounded-2xl border border-emerald-100 bg-white p-5"><h3 className="font-extrabold text-emerald-950">পানি ও drainage</h3><p className="mt-2 text-sm leading-7 text-slate-700">পানি দেওয়ার আগে মাটির আর্দ্রতা দেখুন। পাত্রের নিচে ছিদ্র রাখুন, saucer-এ জমা পানি ফেলে দিন এবং বৃষ্টির পর নতুন করে পানি দেওয়ার প্রয়োজন আছে কি না যাচাই করুন।</p></article>
            <article className="rounded-2xl border border-emerald-100 bg-white p-5"><h3 className="font-extrabold text-emerald-950">মাটি ও পাত্র</h3><p className="mt-2 text-sm leading-7 text-slate-700">গাছের ধরন অনুযায়ী ঝুরঝুরে growing medium ব্যবহার করুন। অকারণে খুব বড় পাত্র নেবেন না; অতিরিক্ত মাটি দীর্ঘসময় ভেজা থাকতে পারে।</p></article>
            <article className="rounded-2xl border border-emerald-100 bg-white p-5"><h3 className="font-extrabold text-emerald-950">বাতাস ও গাছের দূরত্ব</h3><p className="mt-2 text-sm leading-7 text-slate-700">পাতা যেন একেবারে গাদাগাদি না হয়। বাতাস চলাচলের জায়গা রাখুন, শুকনো পাতা সরান এবং pest আছে কি না পাতার নিচে দেখুন।</p></article>
            <article className="rounded-2xl border border-emerald-100 bg-white p-5"><h3 className="font-extrabold text-emerald-950">বর্ষা ও ঝড়</h3><p className="mt-2 text-sm leading-7 text-slate-700">অতিরিক্ত বৃষ্টির পানি সরাসরি পড়লে সংবেদনশীল পাত্রকে নিরাপদ ছাউনিতে নিন। ঝড়ের আগে হালকা পাত্র স্থিতিশীল করুন; ঝড়ের সময় ভেজা বা পিচ্ছিল বারান্দায় ঝুঁকি নিয়ে কাজ করবেন না।</p></article>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-7">
          <h2 className="text-xl font-black text-amber-950">বারান্দার নিরাপত্তা checklist</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-amber-950">
            <li>রেলিংয়ের বাইরে পাত্র, ঝুড়ি বা ঝুলন্ত basket রাখবেন না।</li><li>পানি যেন নিচের ফ্ল্যাট বা পথচারীর ওপর না পড়ে—drip tray ও drainage দেখুন।</li>
            <li>দরজা, emergency exit ও চলাচলের পথ খোলা রাখুন।</li><li>ভবনের নিয়ম ও landlord-এর শর্ত মেনে shelf বা hook বসান।</li>
            <li>ভেজা মেঝে দ্রুত শুকান এবং বৈদ্যুতিক socket/যন্ত্রের কাছে পানি জমতে দেবেন না।</li>
          </ul>
        </section>

        <section className="mt-8 rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7" aria-labelledby="faq">
          <h2 id="faq" className="text-2xl font-black text-emerald-950">সাধারণ প্রশ্ন (FAQ)</h2>
          <div className="mt-4 divide-y divide-emerald-100">{faqs.map((f) => <details key={f.q} className="group py-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-900 [&::-webkit-details-marker]:hidden"><span>{f.q}</span><span aria-hidden="true" className="text-xl text-emerald-800">+</span></summary>
            <p className="pb-2 pt-3 text-sm leading-7 text-slate-600">{f.a}</p>
          </details>)}</div>
        </section>

        <section className="mt-8 rounded-2xl bg-emerald-950 p-5 text-white sm:p-7">
          <h2 className="text-2xl font-black">আরও Plant Care Guide</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/green-living/how-often-to-water-plants-bangladesh" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold hover:bg-white/10">গাছে পানি দেওয়ার নিয়ম</Link>
            <Link href="/green-living/low-light-indoor-plants-bangladesh" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold hover:bg-white/10">কম আলোতে indoor plants</Link>
            <Link href="/green-living/rooftop-gardening-during-monsoon" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold hover:bg-white/10">বর্ষায় ছাদবাগানের যত্ন</Link>
            <Link href="/green-living" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-emerald-950">Green Living hub</Link>
          </div>
        </section>
        <aside className="mt-8 text-sm leading-7 text-slate-600">এই গাইড সাধারণ বাগান পরিচর্যার তথ্য। ভবনের কাঠামোগত নিরাপত্তা, রেলিং বা বারান্দার ধারণক্ষমতা সম্পর্কে সন্দেহ থাকলে ভবন কর্তৃপক্ষ বা যোগ্য পেশাজীবীর পরামর্শ নিন।</aside>
        <footer className="mt-8 border-t border-emerald-100 pt-5 text-sm text-slate-600"><Link href="/green-living" className="font-bold text-emerald-800 hover:underline">← Green Living-এ ফিরে যান</Link></footer>
      </div>
    </main>
  );
}
