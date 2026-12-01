import type { Metadata } from "next";
import Link from "next/link";
import CropDiseasePanel from "@/components/crop-disease/CropDiseasePanel";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");

const faqs = [
  {
    question: "ফসলের রোগ বিশ্লেষণের জন্য কেমন ছবি দিতে হবে?",
    answer: "একই সমস্যার ১–৪টি JPG, PNG বা WebP ছবি দিন; প্রতি ছবির সর্বোচ্চ আকার ৫ MB। পুরো গাছ এবং আক্রান্ত পাতা, কাণ্ড, ফল বা শীষের আলাদা পরিষ্কার ছবি দিলে দৃশ্যমান লক্ষণ বোঝা সহজ হয়।",
  },
  {
    question: "AGRIVA কি ছবি দেখে নিশ্চিতভাবে ফসলের রোগ নির্ণয় করে?",
    answer: "না। AI ছবি থেকে সম্ভাব্য লক্ষণ ও কারণের প্রাথমিক ধারণা দেয়। পুষ্টির ঘাটতি, আবহাওয়া, একাধিক রোগ বা ছবির মানের কারণে একই রকম লক্ষণ দেখা যেতে পারে। নিশ্চিত সিদ্ধান্তের জন্য স্থানীয় কৃষি কর্মকর্তা বা উপযুক্ত বিশেষজ্ঞের পরামর্শ নিন।",
  },
  {
    question: "ছবি বিশ্লেষণ করতে কি AGRIVA অ্যাকাউন্ট প্রয়োজন?",
    answer: "হ্যাঁ। ছবি আপলোড ও ব্যক্তিগত বিশ্লেষণের ইতিহাস ব্যবহারের জন্য AGRIVA-তে লগইন করতে হয়।",
  },
  {
    question: "AI বিশ্লেষণের পর কি সরাসরি কীটনাশক প্রয়োগ করা উচিত?",
    answer: "না। শুধু AI ফলাফলের ভিত্তিতে কীটনাশক বা ছত্রাকনাশক প্রয়োগ করবেন না। রোগ বা বালাই নিশ্চিত করে অনুমোদিত পণ্যের লেবেল, নিরাপত্তা নির্দেশনা এবং স্থানীয় কৃষি পরামর্শ অনুসরণ করুন।",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "হোম", item: siteUrl + "/" },
    { "@type": "ListItem", position: 2, name: "কৃষি টুলস", item: siteUrl + "/tools" },
    { "@type": "ListItem", position: 3, name: "ফসলের রোগ বিশ্লেষণ", item: siteUrl + "/crop-disease" },
  ],
};

export const metadata: Metadata = {
  title: "ছবি দিয়ে ফসলের রোগ বিশ্লেষণ: AI সহায়তা ও করণীয়",
  description: "ধান, টমেটো, আলুসহ বিভিন্ন ফসলের আক্রান্ত অংশের ছবি দিয়ে সম্ভাব্য রোগের লক্ষণ বিশ্লেষণ করুন। ছবির নিয়ম, সীমাবদ্ধতা ও নিরাপদ করণীয় জানুন।",
  alternates: { canonical: "/crop-disease" },
  openGraph: {
    siteName: "AGRIVA",
    title: "ছবি দিয়ে ফসলের রোগ বিশ্লেষণ",
    description: "ফসলের ছবি থেকে সম্ভাব্য রোগের লক্ষণ, প্রাথমিক করণীয় ও নিরাপদ পরবর্তী পদক্ষেপ জানুন।",
    url: "/crop-disease",
    type: "website",
    locale: "bn_BD",
  },
  twitter: {
    card: "summary_large_image",
    title: "ছবি দিয়ে ফসলের রোগ বিশ্লেষণ | AGRIVA",
    description: "ফসলের ছবি থেকে সম্ভাব্য রোগের লক্ষণ ও নিরাপদ করণীয় সম্পর্কে প্রাথমিক ধারণা নিন।",
  },
  keywords: [
    "ফসলের রোগ শনাক্তকরণ",
    "ছবি দিয়ে গাছের রোগ",
    "ধানের রোগ শনাক্ত",
    "ফসলের রোগ বিশ্লেষণ",
    "crop disease detection Bangladesh",
  ],
};

export default function CropDiseasePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <CropDiseasePanel />
      <section className="bg-[#f5faf6] px-4 pb-12 text-slate-800 sm:px-6">
        <article className="mx-auto max-w-5xl rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-9">
          <h2 className="text-2xl font-black text-slate-950">ছবি দিয়ে ফসলের রোগ বিশ্লেষণ কীভাবে করবেন?</h2>
          <p className="mt-4 text-sm leading-7 text-slate-700 sm:text-base">
            ধান, টমেটো, আলু, বেগুন, মরিচ, পাট, গম, ভুট্টা ও আমসহ তালিকাভুক্ত ফসলের আক্রান্ত অংশের ছবি দিয়ে
            AGRIVA-তে সম্ভাব্য রোগের লক্ষণ বিশ্লেষণ করা যায়। ফসল নির্বাচন করুন, চাইলে জেলা ও দৃশ্যমান লক্ষণ লিখুন,
            তারপর একই সমস্যার ১–৪টি পরিষ্কার ছবি আপলোড করুন। বিশ্লেষণের ফলাফলকে নিশ্চিত রোগ নির্ণয় নয়,
            বরং পরবর্তী যাচাইয়ের প্রাথমিক সহায়তা হিসেবে ব্যবহার করুন।
          </p>

          <h3 className="mt-7 text-lg font-extrabold text-slate-900">ভালো ফলের জন্য ছবি তোলার নিয়ম</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-700">
            <li>পুরো গাছের একটি ছবি এবং আক্রান্ত অংশের কাছ থেকে আলাদা ছবি তুলুন।</li>
            <li>পাতার দুই পাশ, কাণ্ড, ফল বা শীষে লক্ষণ থাকলে সেগুলোর স্পষ্ট ছবি দিন।</li>
            <li>পর্যাপ্ত আলোতে ছবি তুলুন; ঝাপসা, অতিরিক্ত অন্ধকার বা দূর থেকে তোলা ছবি এড়িয়ে চলুন।</li>
            <li>একই সমস্যার ছবি দিন; অন্য গাছ বা ভিন্ন সমস্যার ছবি একসঙ্গে মেশাবেন না।</li>
            <li>সম্ভব হলে লক্ষণ কখন শুরু হয়েছে এবং জমির কোন অংশে ছড়িয়েছে তা লিখুন।</li>
          </ul>

          <h3 className="mt-7 text-lg font-extrabold text-slate-900">AI ফলাফল ব্যবহারে সতর্কতা</h3>
          <p className="mt-3 text-sm leading-7 text-slate-700">
            পুষ্টির ঘাটতি, পানি বা আবহাওয়াজনিত চাপ, পোকামাকড় এবং একাধিক রোগে কাছাকাছি লক্ষণ দেখা যেতে পারে।
            তাই শুধু ছবির মিল দেখে রোগ বা বালাইনাশক নির্ধারণ করা নিরাপদ নয়। আক্রান্ত গাছের সংখ্যা দ্রুত বাড়লে,
            ফলন ঝুঁকিতে পড়লে বা লক্ষণ অস্পষ্ট হলে উপজেলা কৃষি অফিস/স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন।
            কোনো বালাইনাশক ব্যবহারের আগে পণ্যের অনুমোদন, লেবেল, মাত্রা, প্রয়োগপদ্ধতি ও সুরক্ষা নির্দেশনা যাচাই করুন।
          </p>

          <h2 className="mt-9 text-2xl font-black text-slate-950">ফসলের রোগ বিশ্লেষণ নিয়ে সাধারণ প্রশ্ন</h2>
          <div className="mt-4 space-y-4">
            {faqs.map(({ question, answer }) => (
              <section key={question} className="border-t border-slate-100 pt-4">
                <h3 className="font-extrabold text-slate-900">{question}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-700">{answer}</p>
              </section>
            ))}
          </div>

          <nav aria-label="সম্পর্কিত কৃষি টুল" className="mt-8 border-t border-slate-100 pt-5">
            <h3 className="font-extrabold text-slate-900">সম্পর্কিত AGRIVA টুল</h3>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-emerald-800">
              <li><Link className="underline underline-offset-4" href="/tools/crop-calendar">বাংলাদেশের ফসল ক্যালেন্ডার</Link></li>
              <li><Link className="underline underline-offset-4" href="/fertilizer-calculator">সার হিসাব ক্যালকুলেটর</Link></li>
              <li><Link className="underline underline-offset-4" href="/seed-rate-calculator">বীজের পরিমাণ হিসাব</Link></li>
              <li><Link className="underline underline-offset-4" href="/learn">কৃষি শেখার কেন্দ্র</Link></li>
            </ul>
          </nav>
        </article>
      </section>
    </>
  );
}
