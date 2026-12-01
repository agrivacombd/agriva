import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://agriva.com.bd";

export const metadata: Metadata = {
  title: "সম্পাদকীয় নীতি ও তথ্য যাচাই | AGRIVA",
  description: "AGRIVA-র কৃষি বিষয়ক কনটেন্ট কীভাবে প্রস্তুত, উৎস যাচাই, সংশোধন ও সীমাবদ্ধতা প্রকাশ করা হয়—সম্পাদকীয় নীতি পড়ুন।",
  alternates: { canonical: "/editorial-policy" },
  openGraph: {
    type: "website",
    siteName: "AGRIVA",
    title: "সম্পাদকীয় নীতি ও তথ্য যাচাই | AGRIVA",
    description: "AGRIVA-র কৃষি কনটেন্টের উৎস, যাচাই, সংশোধন ও স্বচ্ছতার নীতি।",
    url: "/editorial-policy",
    locale: "bn_BD",
  },
  robots: { index: true, follow: true },
};

const principles = [
  {
    title: "বিশ্বস্ত ও প্রাসঙ্গিক উৎসকে অগ্রাধিকার",
    body: "জাত, সার, বালাই ব্যবস্থাপনা, কৃষি আইন বা সরকারি সহায়তা নিয়ে তথ্য দেওয়ার সময় সম্ভব হলে সংশ্লিষ্ট সরকারি কৃষি সংস্থা, গবেষণা প্রতিষ্ঠান, বিশ্ববিদ্যালয় বা মূল প্রকাশনার তথ্যকে অগ্রাধিকার দেওয়া উচিত। তৃতীয় পক্ষের লেখা ব্যবহার করলে মূল উৎসের সঙ্গে মিলিয়ে দেখা প্রয়োজন।",
  },
  {
    title: "তথ্য, পরামর্শ ও মতামত আলাদা রাখা",
    body: "পরিমাপযোগ্য তথ্য, সাধারণ ব্যাখ্যা এবং ব্যক্তিগত বা সম্পাদকীয় মতামত এক বিষয় নয়। কোনো ফলন, কার্যকারিতা, certification, বাজারদর বা পণ্যের গুণমান নিশ্চিত বলে দাবি করার আগে উপযুক্ত প্রমাণ থাকা প্রয়োজন।",
  },
  {
    title: "স্থানীয় পার্থক্য ও সীমাবদ্ধতা স্পষ্ট করা",
    body: "মাটি, জাত, মৌসুম, আবহাওয়া, অঞ্চল ও চাষপদ্ধতি অনুযায়ী কৃষি পরামর্শ বদলাতে পারে। সাধারণ গাইডকে ব্যক্তিগত কৃষি পরামর্শ বা সরকারি নির্দেশনার বিকল্প হিসেবে উপস্থাপন করা হবে না।",
  },
  {
    title: "লেখক ও পর্যালোচকের পরিচয়ে স্বচ্ছতা",
    body: "কোনো লেখায় লেখক, বিষয়-পর্যালোচক বা প্রকাশ/হালনাগাদের তারিখ দেখানো থাকলে সেটি সংশ্লিষ্ট কনটেন্টের তথ্য হিসেবে বিবেচনা করুন। পরিচয় বা পর্যালোচনার তথ্য অনুপস্থিত থাকলে AGRIVA সেই লেখাকে নির্দিষ্ট বিশেষজ্ঞের পর্যালোচিত বলে দাবি করছে না।",
  },
  {
    title: "AI সহায়তা ও মানব যাচাই",
    body: "AI-সহায়ক টুল খসড়া, ভাষা বা তথ্য সংগঠনে ব্যবহৃত হতে পারে। AI-উৎপন্ন উত্তর নিজে কোনো প্রমাণ বা বিশেষজ্ঞ মতামত নয়। গুরুত্বপূর্ণ কৃষি, স্বাস্থ্য, আর্থিক বা নিরাপত্তা-সম্পর্কিত তথ্য প্রকাশের আগে নির্ভরযোগ্য উৎসের সঙ্গে যাচাই করা প্রয়োজন।",
  },
  {
    title: "সংশোধন ও পাঠকের প্রতিক্রিয়া",
    body: "কোনো তথ্য ভুল, পুরোনো, অসম্পূর্ণ বা বিভ্রান্তিকর মনে হলে সংশ্লিষ্ট পৃষ্ঠার লিংক, সমস্যার বিবরণ এবং সম্ভব হলে নির্ভরযোগ্য উৎসসহ আমাদের জানান। যাচাইয়ের পর প্রয়োজন অনুযায়ী সংশোধন বা স্পষ্টীকরণ করা হবে।",
  },
];

export default function EditorialPolicyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "AGRIVA Editorial Policy",
    description: "AGRIVA editorial transparency, sourcing, corrections and AI assistance policy.",
    url: `${SITE_URL}/editorial-policy`,
    inLanguage: "bn-BD",
    isPartOf: { "@type": "WebSite", name: "AGRIVA", url: SITE_URL },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "হোম", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "সম্পাদকীয় নীতি", item: `${SITE_URL}/editorial-policy` },
      ],
    },
  };

  return (
    <main className="min-h-screen bg-[#f8faf7] px-4 py-10 text-[#173629] sm:px-6 sm:py-16">
      <article className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-sm">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <header className="bg-[#123f30] px-6 py-10 text-white sm:px-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="text-sm text-emerald-100"><Link href="/">হোম</Link><span aria-hidden="true" className="mx-2">/</span><span aria-current="page">সম্পাদকীয় নীতি</span></nav>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">EDITORIAL TRANSPARENCY</p>
          <h1 className="mt-3 text-3xl font-black sm:text-5xl">সম্পাদকীয় নীতি ও তথ্য যাচাই</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-emerald-50/90">AGRIVA-তে প্রকাশিত কৃষি বিষয়ক তথ্যের উৎস, সীমাবদ্ধতা, লেখক-পর্যালোচকের পরিচয় এবং সংশোধন সম্পর্কে পাঠক যেন পরিষ্কার ধারণা পান—এই নীতির উদ্দেশ্য সেটিই।</p>
        </header>
        <div className="space-y-8 px-6 py-8 sm:px-10 sm:py-10">
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">
            <h2 className="font-extrabold">গুরুত্বপূর্ণ স্বচ্ছতা নোট</h2>
            <p className="mt-2">সব কনটেন্টে একই ধরনের লেখক, বিশেষজ্ঞ পর্যালোচনা বা উৎসতালিকা এখনো প্রদর্শিত নাও হতে পারে। কোনো পৃষ্ঠায় এসব তথ্য না থাকলে সেটিকে বিশেষজ্ঞ-পর্যালোচিত বা নির্দিষ্ট গবেষণার ভিত্তিতে তৈরি বলে ধরে নেবেন না।</p>
          </section>
          <section>
            <h2 className="text-2xl font-extrabold">আমাদের সম্পাদকীয় নীতিমালা</h2>
            <div className="mt-5 space-y-6">
              {principles.map((item, index) => <section key={item.title} className="border-l-2 border-emerald-600 pl-4"><h3 className="font-bold">{index + 1}. {item.title}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{item.body}</p></section>)}
            </div>
          </section>
          <section>
            <h2 className="text-xl font-extrabold">কৃষি সিদ্ধান্তের আগে</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">এই ওয়েবসাইটের গাইড, ক্যালকুলেটর বা AI-সহায়ক উত্তর সাধারণ তথ্যের জন্য। স্থানীয় কৃষি কর্মকর্তা, কৃষি সম্প্রসারণ অধিদপ্তর, বাংলাদেশ ধান গবেষণা ইনস্টিটিউট, বাংলাদেশ কৃষি গবেষণা ইনস্টিটিউট বা প্রাসঙ্গিক বিশেষজ্ঞের বর্তমান নির্দেশনা প্রয়োজন অনুযায়ী যাচাই করুন।</p>
          </section>
          <section className="rounded-2xl bg-emerald-50 p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">ভুল বা পুরোনো তথ্য পেয়েছেন?</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">পৃষ্ঠার URL, সংশ্লিষ্ট অংশ এবং সম্ভব হলে নির্ভরযোগ্য প্রমাণ পাঠালে আমরা বিষয়টি পর্যালোচনা করতে পারব।</p>
            <Link href="/contact-us" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900">সংশোধনের জন্য যোগাযোগ করুন</Link>
          </section>
          <p className="text-xs leading-6 text-slate-500">এই নীতি AGRIVA-র প্রকাশিত কনটেন্টের স্বচ্ছতা সম্পর্কে পাঠককে জানায়; এটি প্রতিটি পৃষ্ঠায় ইতিমধ্যে লেখক বা বিশেষজ্ঞ পর্যালোচক যুক্ত থাকার নিশ্চয়তা নয়।</p>
        </div>
      </article>
    </main>
  );
}
