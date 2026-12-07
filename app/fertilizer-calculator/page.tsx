import type { Metadata } from "next";
import Link from "next/link";
import StandaloneCalculator from "@/components/tools/StandaloneCalculator";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "সার হিসাব ক্যালকুলেটর: জমি অনুযায়ী সারের পরিমাণ",
  description: "জমির আয়তন ও যাচাই করা সারের হার দিয়ে মোট প্রয়োজনীয় পরিমাণ হিসাব করুন। একর, হেক্টর ও শতকের রূপান্তর, সূত্র এবং BARC-এর নির্দেশনা জানুন।",
  alternates: {
    canonical: "/fertilizer-calculator",
    languages: {
      "bn-BD": "/fertilizer-calculator",
      en: "/en/fertilizer-calculator",
      "x-default": "/fertilizer-calculator",
    },
  },
  openGraph: {
    title: "সার হিসাব ক্যালকুলেটর | AGRIVA",
    description: "জমির আয়তন ও আপনার নির্ধারিত সারের হার দিয়ে মোট প্রয়োজনীয় পরিমাণ হিসাব করুন।",
    url: "/fertilizer-calculator",
    type: "website",
    locale: "bn_BD",
  },
  keywords: [
    "সার হিসাব",
    "সার হিসাব ক্যালকুলেটর",
    "জমি অনুযায়ী সারের পরিমাণ",
    "প্রতি একরে সারের হিসাব",
    "fertilizer quantity calculator",
  ],
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "AGRIVA", item: siteUrl + "/" },
    { "@type": "ListItem", position: 2, name: "কৃষি ক্যালকুলেটর", item: siteUrl + "/agriculture-calculators" },
    { "@type": "ListItem", position: 3, name: "সার হিসাব ক্যালকুলেটর", item: siteUrl + "/fertilizer-calculator" },
  ],
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "এই ক্যালকুলেটর কি ফসলের জন্য সঠিক সারের মাত্রা নির্ধারণ করে?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "না। এটি কেবল আপনার দেওয়া জমির পরিমাণ ও প্রতি একরের সারের হার দিয়ে মোট পরিমাণ হিসাব করে। সারের হার মাটি পরীক্ষা, BARC-এর নির্দেশিকা এবং স্থানীয় কৃষি কর্মকর্তার পরামর্শ থেকে যাচাই করতে হবে।",
      },
    },
    {
      "@type": "Question",
      name: "জমি শতকে দিলে সারের হার কোন এককে দিতে হবে?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "জমির একক শতক নির্বাচন করা যাবে, তবে সারের হার কেজি/একর হিসেবে দিতে হবে। ১০০ শতক সমান ১ একর।",
      },
    },
    {
      "@type": "Question",
      name: "ইউরিয়া, TSP ও MOP-এর জন্য কি একই হার ব্যবহার করব?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "না। প্রতিটি সার বা পুষ্টি উপাদানের সুপারিশ আলাদা হতে পারে। সংশ্লিষ্ট পণ্যের জন্য প্রযোজ্য যাচাই করা হার আলাদাভাবে ব্যবহার করুন; পুষ্টি উপাদানের হারকে সরাসরি সারের পণ্যের কেজি হিসেবে ইনপুট দেবেন না।",
      },
    },
  ],
};

const toolJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "@id": siteUrl + "/fertilizer-calculator#application",
  name: "AGRIVA সার হিসাব ক্যালকুলেটর",
  url: siteUrl + "/fertilizer-calculator",
  description: "জমির আয়তন ও ব্যবহারকারীর দেওয়া যাচাই করা সারের হার দিয়ে মোট প্রয়োজনীয় পরিমাণ হিসাবের টুল।",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any",
  inLanguage: "bn-BD",
  isAccessibleForFree: true,
  provider: { "@id": siteUrl + "/#organization" },
};

export default function FertilizerCalculatorPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(toolJsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <StandaloneCalculator kind="fertilizer" locale="bn" />
      <article className="agriva-seo-content mx-auto mt-10 mb-12 w-full max-w-4xl rounded-2xl border border-emerald-100 bg-white px-5 py-7 shadow-sm sm:px-8 sm:py-10">
        <h2>সারের পরিমাণ কীভাবে হিসাব করবেন?</h2>
        <p>
          জমির আয়তন, সারের ধরন এবং ওই ফসল ও জমির জন্য যাচাই করা প্রয়োগের হার জানা থাকলে মোট প্রয়োজনীয়
          পরিমাণ বের করা যায়। প্রথমে মাটি পরীক্ষার রিপোর্ট বা নির্ভরযোগ্য কৃষি নির্দেশনা থেকে হার সংগ্রহ
          করুন। এরপর ক্যালকুলেটরে জমির পরিমাণ, জমির একক এবং প্রতি একরে সারের হার লিখুন। ফলাফলটি আপনার
          দেওয়া তথ্যের গাণিতিক হিসাব—এটি নিজে থেকে কোনো সার প্রয়োগের মাত্রা সুপারিশ করে না।
        </p>

        <h3>সারের পরিমাণ হিসাবের সূত্র ও উদাহরণ</h3>
        <p><strong>মোট সারের পরিমাণ (কেজি) = জমির পরিমাণ (একর) × প্রতি একরে সারের হার (কেজি)</strong></p>
        <p>
          ধরুন, আপনার জমির জন্য কৃষি কর্মকর্তার কাছ থেকে যাচাই করা কোনো নির্দিষ্ট সারের হার ৩০ কেজি/একর
          এবং জমির আয়তন ০.৫ একর। তাহলে প্রয়োজনীয় পরিমাণ হবে ০.৫ × ৩০ = ১৫ কেজি। ৩০ কেজি এখানে কেবল
          অঙ্ক বোঝানোর উদাহরণ; এটি কোনো ফসলের জন্য সার প্রয়োগের সুপারিশ নয়।
        </p>

        <h3>একর, হেক্টর ও শতকের রূপান্তর</h3>
        <ul>
          <li>১ একর = ১০০ শতক।</li>
          <li>১ হেক্টর ≈ ২.৪৭১ একর।</li>
          <li>৫০ শতক = ০.৫ একর; তাই প্রতি একরে ৩০ কেজি হার হলে গাণিতিক ফল ১৫ কেজি।</li>
        </ul>
        <p>
          ক্যালকুলেটরে জমির একক একর, হেক্টর বা শতক যেটিই বেছে নিন, সারের হার ইনপুট দিতে হবে কেজি/একর
          হিসেবে। আপনার কাছে হার কেজি/হেক্টর হিসেবে থাকলে ইনপুট দেওয়ার আগে একক রূপান্তর করুন। এককের
          ভিত্তি না মিললে ফলও ভুল হবে।
        </p>

        <h3>সারের হার নির্ধারণের আগে যে বিষয়গুলো দেখবেন</h3>
        <ul>
          <li><strong>মাটি পরীক্ষা:</strong> মাটির pH ও পুষ্টি উপাদানের অবস্থা বুঝে সুপারিশ নিতে মাটি পরীক্ষা করান।</li>
          <li><strong>ফসল ও জাত:</strong> ধান, গম, ভুট্টা বা সবজির পুষ্টি চাহিদা এক নয়; একই ফসলের জাতেও পার্থক্য থাকতে পারে।</li>
          <li><strong>জমির অবস্থান ও মৌসুম:</strong> মাটির ধরন, পানি ব্যবস্থাপনা, আগের ফসল ও উৎপাদন লক্ষ্যমাত্রা বিবেচনা করুন।</li>
          <li><strong>সারের পণ্য:</strong> ইউরিয়া, TSP, MOP বা জিপসামের পরিমাণ একে অপরের বিকল্প নয়। পুষ্টি উপাদানের হার ও বাজারের সার-পণ্যের ওজন গুলিয়ে ফেলবেন না।</li>
        </ul>

        <h3>BARC নির্দেশিকা থেকে সঠিক হার যাচাই</h3>
        <p>
          বাংলাদেশ কৃষি গবেষণা কাউন্সিলের <a href="https://apps.barc.gov.bd/fertilizer_recommendation/FRG%20English%2030.10.2024.pdf" target="_blank" rel="noopener noreferrer">Fertilizer Recommendation Guide-2024</a>
          এবং <a href="https://portal.cropzoning.gov.bd/" target="_blank" rel="noopener noreferrer">BARC কৃষি পরামর্শক বাতায়ন</a>
          থেকে ফসল, এলাকা ও উৎপাদন পরিস্থিতির সঙ্গে মেলে এমন নির্দেশনা খুঁজুন। নির্দেশিকার কোনো হার
          সরাসরি ব্যবহার করার আগে সেটি আপনার ফসলের মৌসুম, জাত, জমির অবস্থা এবং সারের পণ্যের সঙ্গে মেলে
          কি না নিশ্চিত করুন। প্রয়োজনে উপজেলা কৃষি অফিসের পরামর্শ নিন।
        </p>

        <h3>এই ক্যালকুলেটর কী করে—এবং কী করে না</h3>
        <p>
          AGRIVA ক্যালকুলেটর জমির একককে একরে রূপান্তর করে আপনার দেওয়া হার দিয়ে মোট পরিমাণ গুণ করে।
          এটি মাটির পরীক্ষার ফল বিশ্লেষণ, N-P-K চাহিদা নির্ধারণ, সারের ধরন নির্বাচন, ভাগ করে প্রয়োগের
          সময়সূচি তৈরি বা জমির জন্য সুপারিশ তৈরি করে না। একাধিক সার ব্যবহার করলে প্রতিটি পণ্যের যাচাই
          করা হার আলাদাভাবে হিসাব করুন। প্রয়োগের আগে স্থানীয় কৃষি পরামর্শকে অগ্রাধিকার দিন।
        </p>

        <h3>সম্পর্কিত AGRIVA টুল ও গাইড</h3>
        <ul>
          <li><Link href="/soil-fertilizer">মাটি ও সার পরিকল্পনাকারী</Link> — মাটি পরীক্ষার রিপোর্টের পুষ্টি উপাদানভিত্তিক হিসাবের জন্য।</li>
          <li><Link href="/seed-rate-calculator">বীজের পরিমাণ ক্যালকুলেটর</Link> — জমির আয়তন অনুযায়ী বীজের পরিমাণ বের করতে।</li>
          <li><Link href="/agriculture-calculators">সব কৃষি ক্যালকুলেটর</Link> — AGRIVA-এর অন্যান্য কৃষি হিসাবের টুল দেখতে।</li>
        </ul>

        <h2>সার হিসাব নিয়ে সাধারণ প্রশ্ন</h2>
        <h3>এই ক্যালকুলেটর কি ফসলের জন্য সঠিক সারের মাত্রা নির্ধারণ করে?</h3>
        <p>না। এটি কেবল আপনার দেওয়া হার অনুযায়ী পরিমাণ হিসাব করে। সঠিক হার মাটি পরীক্ষা, BARC নির্দেশিকা ও স্থানীয় কৃষি কর্মকর্তার পরামর্শ থেকে যাচাই করুন।</p>
        <h3>জমি শতকে দিলে সারের হার কোন এককে দিতে হবে?</h3>
        <p>জমির একক শতক নির্বাচন করুন, কিন্তু সারের হার কেজি/একর হিসেবে লিখুন। ৫০ শতক জমি ০.৫ একরের সমান।</p>
        <h3>ইউরিয়া, TSP ও MOP-এর জন্য কি একই হার ব্যবহার করব?</h3>
        <p>না। প্রতিটি সারের পণ্য ও পুষ্টি উপাদানের সুপারিশ আলাদা। সংশ্লিষ্ট পণ্যের জন্য প্রযোজ্য হার যাচাই করে আলাদাভাবে হিসাব করুন।</p>
      </article>
    </>
  );
}
