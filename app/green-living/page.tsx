import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const pageUrl = `${siteUrl}/green-living`;

export const metadata: Metadata = {
  title: "ইনডোর প্ল্যান্ট ও ছাদবাগান গাইড | Green Living – AGRIVA",
  description:
    "ইনডোর প্ল্যান্টের যত্ন, গাছে পানি, আলো, মাটি-টব, ছাদবাগান ও বারান্দার গাছ নিয়ে বাংলাদেশি আবহাওয়ার উপযোগী সহজ বাংলা গাইড ও FAQ।",
  alternates: { canonical: "/green-living" },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    url: pageUrl,
    title: "ইনডোর প্ল্যান্ট, ছাদবাগান ও গাছের যত্ন | AGRIVA Green Living",
    description:
      "ঘরের গাছ, ছাদবাগান, পানি, আলো, মাটি ও পরিচর্যার প্রশ্নের উত্তর সহজ বাংলায় জানুন।",
    siteName: "AGRIVA",
  },
  twitter: {
    card: "summary",
    title: "ইনডোর প্ল্যান্ট ও ছাদবাগানের বাংলা গাইড | AGRIVA",
    description: "ঘরের গাছ ও ছাদবাগানের আলো, পানি, মাটি ও পরিচর্যা নিয়ে সহজ বাংলা নির্দেশনা।",
  },
};

const guides: { icon: string; category: string; title: string; description: string; points: string[]; href?: string }[] = [
  {
    icon: "plant",
    category: "ইনডোর প্ল্যান্ট",
    title: "ঘরের ভেতর গাছ রাখার আগে যে বিষয়গুলো দেখবেন",
    description:
      "জানালার আলো, বাতাস চলাচল, টবের ড্রেনেজ ও গাছের জায়গা বুঝে ইনডোর প্ল্যান্ট বেছে নেওয়ার প্রাথমিক নির্দেশনা।",
    points: ["পরোক্ষ আলো কতটা আসে দেখুন", "ড্রেনেজ ছিদ্রযুক্ত টব বেছে নিন", "পাতা ও মাটির অবস্থা নিয়মিত দেখুন"],
  },
  {
    icon: "plant",
    category: "ছাদ ও বারান্দা",
    title: "ছোট জায়গায় বাগান শুরু করার সহজ পরিকল্পনা",
    description:
      "ছাদ বা বারান্দার জায়গা, রোদ, বাতাস এবং গাছের ওজন বিবেচনা করে ছোট বাগানের পরিকল্পনা করুন।",
    points: ["দিনে কতক্ষণ রোদ পড়ে লক্ষ্য করুন", "ভারী টব রাখার আগে ছাদের নিরাপত্তা বিবেচনা করুন", "একসঙ্গে অল্প কয়েকটি গাছ দিয়ে শুরু করুন"],
  },
  {
    icon: "water",
    category: "গাছের যত্ন",
    title: "গাছে পানি দেওয়ার একটাই নিয়ম সবার জন্য নয়",
    description:
      "গাছের প্রজাতি, টবের আকার, মাটির মিশ্রণ, আলো ও আবহাওয়া অনুযায়ী পানির প্রয়োজন বদলায়।",
    points: ["পানি দেওয়ার আগে মাটির আর্দ্রতা দেখুন", "টবে অতিরিক্ত পানি জমতে দেবেন না", "একই ক্যালেন্ডার সব গাছে প্রয়োগ করবেন না"],
  },
  {
    icon: "plant",
    category: "মাটি ও টব",
    title: "টবের মাটি ও ড্রেনেজ কেন গুরুত্বপূর্ণ",
    description:
      "শিকড়ের জন্য বাতাস চলাচল, পানি বের হওয়ার ব্যবস্থা এবং গাছ অনুযায়ী উপযুক্ত growing medium বেছে নিন।",
    points: ["বাগানের ভারী মাটি সরাসরি সব টবে ব্যবহার করবেন না", "গাছের ধরন অনুযায়ী মিশ্রণ বাছুন", "নতুন মাটি ব্যবহারের আগে মান ও পরিচ্ছন্নতা যাচাই করুন"],
  },
  {
    icon: "bug",
    category: "সমস্যা শনাক্ত",
    title: "পাতা হলুদ হলে প্রথমে কী পরীক্ষা করবেন",
    description:
      "পাতা হলুদ হওয়ার কারণ অতিরিক্ত পানি, কম আলো, পুষ্টির সমস্যা বা পোকাসহ বিভিন্ন বিষয় হতে পারে। লক্ষণ দেখে একা নিশ্চিত সিদ্ধান্ত নেবেন না।",
    points: ["মাটির ভেজাভাব ও ড্রেনেজ পরীক্ষা করুন", "পাতার দুই পাশ ও কাণ্ডে পোকা দেখুন", "একসঙ্গে অনেক সার বা রাসায়নিক প্রয়োগ করবেন না"],
  },
  {
    icon: "bug",
    category: "সমস্যা শনাক্ত",
    title: "গাছের পাতা হলুদ কেন? Causes & Solutions",
    description:
      "অতিরিক্ত পানি, কম আলো, পুষ্টি, পোকা বা স্বাভাবিক পুরোনো পাতা—লক্ষণ দেখে সম্ভাব্য কারণ ও নিরাপদ সমাধান জানুন।",
    points: ["মাটি ও drainage পরীক্ষা করুন", "পাতার pattern ও pest দেখুন", "কারণ না বুঝে fertilizer দেবেন না"],
  },
  {
    icon: "camera",
    category: "গাছের অগ্রগতি",
    title: "ছবি দিয়ে গাছের বেড়ে ওঠা নথিবদ্ধ করুন",
    description:
      "একই আলো ও কোণ থেকে নিয়মিত ছবি তুলে পাতার নতুন বৃদ্ধি, রিপটিং এবং যত্নের পরিবর্তন পর্যবেক্ষণ করুন।",
    points: ["ছবির সঙ্গে তারিখ লিখুন", "পানি, সার ও টব বদলের নোট রাখুন", "সমস্যা দেখা দিলে আগের ছবির সঙ্গে তুলনা করুন"],
  },
  {
    icon: "plant",
    category: "ছাদবাগান",
    title: "বাংলাদেশে ছাদবাগানের জন্য সেরা গাছ",
    description: "ছাদের রোদ, বাতাস, বৃষ্টি ও পাত্রের উপযোগিতা বুঝে সবজি, ফল, ফুল ও ভেষজ গাছ বেছে নিন।",
    points: ["শুরুর জন্য সহজ গাছের তালিকা", "মৌসুম ও আলো অনুযায়ী নির্বাচন", "টব ও ছাদের নিরাপত্তা checklist"],
  },
  {
    icon: "water",
    category: "বর্ষার যত্ন",
    title: "বর্ষায় ছাদবাগানের যত্ন: বৃষ্টি, জলাবদ্ধতা ও ঝড়",
    description: "টবের drainage, অতিবৃষ্টি, ঝোড়ো হাওয়া ও পাতার সমস্যা সামলে বর্ষায় ছাদবাগান নিরাপদ রাখুন।",
    points: ["প্রতিটি বৃষ্টির পর মাটি ও drainage দেখুন", "ঝড়ের আগে টব ও support নিরাপদ করুন", "পাতার দাগ ও পচন নিয়মিত পরীক্ষা করুন"],
    href: "/green-living/rooftop-gardening-during-monsoon",
  },
  {
    icon: "plant",
    category: "বারান্দার বাগান",
    title: "ছোট বারান্দায় বাগান: গাছ, টব ও যত্নের গাইড",
    description: "অ্যাপার্টমেন্টের ছোট বারান্দায় আলো, বাতাস, জায়গা ও নিরাপত্তা বুঝে গাছ বাছাই ও পরিচর্যা করুন।",
    points: ["আলো অনুযায়ী গাছ নির্বাচন", "ছোট জায়গার layout ও টব", "পানি, drainage ও নিরাপত্তা checklist"],
    href: "/green-living/balcony-gardening-small-apartments",
  },
];

const faqs = [
  {
    question: "ইনডোর প্ল্যান্টের যত্ন কীভাবে শুরু করব?",
    answer:
      "প্রথমে গাছের নাম, ঘরের আলো, টবের ড্রেনেজ এবং মাটির আর্দ্রতা বুঝুন। নির্দিষ্ট গাছের প্রয়োজন অনুযায়ী যত্নের নিয়ম ঠিক করুন।",
  },
  {
    question: "সব গাছে কি নির্দিষ্ট দিন পরপর পানি দিতে হয়?",
    answer:
      "না। গাছের প্রজাতি, টব, মাটি, তাপমাত্রা ও আলো অনুযায়ী পানির প্রয়োজন বদলায়। ক্যালেন্ডারকে স্মরণ করিয়ে দেওয়ার উপায় হিসেবে নিন, মাটি পরীক্ষা করার বিকল্প হিসেবে নয়।",
  },
  {
    question: "ছাদবাগান শুরু করার আগে কী বিবেচনা করা জরুরি?",
    answer:
      "সূর্যালোক, বাতাস, পানি নিষ্কাশন, নিরাপদ চলাচল এবং ভেজা মাটি ও টবের ওজন বিবেচনা করুন। কাঠামোগত নিরাপত্তা নিয়ে সন্দেহ থাকলে বিশেষজ্ঞের পরামর্শ নিন।",
  },
  {
    question: "পাতা হলুদ হলে কি সার দেওয়া উচিত?",
    answer:
      "অবশ্যই নয়। অতিরিক্ত পানি, শিকড়ের সমস্যা, আলো বা পোকাও কারণ হতে পারে। আগে লক্ষণ ও মাটির অবস্থা পরীক্ষা করুন; কারণ না বুঝে অতিরিক্ত সার দেবেন না।",
  },
];

const starterChecklist = [
  ["জায়গা ও আলো", "দিনের কোন সময়ে জানালা দিয়ে আলো আসে এবং কতক্ষণ থাকে লিখে রাখুন।"],
  ["গাছ নির্বাচন", "আপনার আলো ও জায়গার সঙ্গে মানানসই ১–২টি গাছ দিয়ে শুরু করুন।"],
  ["টব ও ড্রেনেজ", "টবের নিচে পানি বের হওয়ার ছিদ্র আছে কি না নিশ্চিত করুন।"],
  ["পানি দেওয়ার আগে", "মাটির উপরিভাগ ও টবের ওজন/আর্দ্রতা পরীক্ষা করুন।"],
  ["পর্যবেক্ষণ", "পাতা, নতুন বৃদ্ধি, পোকা ও মাটির অবস্থা সপ্তাহে কয়েকবার দেখুন।"],
  ["নোট", "পানি, স্থান পরিবর্তন বা সার দেওয়ার তারিখ ছোট নোটে লিখুন।"],
];
const lightLevels = [
  ["উজ্জ্বল পরোক্ষ আলো", "জানালার কাছাকাছি উজ্জ্বল জায়গা, যেখানে পাতায় দীর্ঘক্ষণ সরাসরি কড়া রোদ পড়ে না।"],
  ["মাঝারি আলো", "জানালা থেকে কিছুটা দূরে আলো পাওয়া জায়গা; বৃদ্ধি ধীর হতে পারে।"],
  ["কম আলো", "আলো কম পাওয়া কোণ; সব গাছ এই পরিবেশে টিকে থাকতে পারে না।"],
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

type GreenIconName = "plant" | "exchange" | "globe" | "guide" | "sun" | "journal" | "water" | "bug" | "camera";

function GreenIcon({ name, className = "h-8 w-8" }: { name: GreenIconName; className?: string }) {
  const shared = { stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...shared}>
      {name === "plant" ? (
        <>
          <path d="M12 20v-8" strokeWidth="2.2" />
          <path d="M11 11C6.2 10.8 4.2 7.7 4 4.5c4.5-.2 7.2 2.2 7.8 6.5Z" fill="#22c55e" stroke="#166534" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M13 13c.3-4.4 3.2-7.2 7-7.4.1 4.4-2.4 7.2-7 7.4Z" fill="#86efac" stroke="#166534" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M7 16h10l-1.5 5h-7z" fill="#a16207" stroke="#854d0e" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M6 15h12v2H6z" fill="#d97706" stroke="#854d0e" strokeWidth="1.3" strokeLinejoin="round" />
        </>
      ) : name === "exchange" ? (
        <>
          <path d="M7 7h13l-3-3M20 7l-3 3M17 17H4l3 3M4 17l3-3" />
        </>
      ) : name === "globe" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
        </>
      ) : name === "guide" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m15.5 8.5-3 7-4-4 7-3Z" />
        </>
      ) : name === "sun" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M5 5l1.4 1.4M17.6 17.6 19 19M2 12h2M20 12h2M5 19l1.4-1.4M17.6 6.4 19 5" />
        </>
      ) : name === "journal" ? (
        <>
          <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />
        </>
      ) : name === "water" ? (
        <path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11Z" />
      ) : name === "bug" ? (
        <>
          <path d="M8 9h8v7a4 4 0 0 1-8 0V9ZM12 5v4M5 12h3M16 12h3M5 17h3M16 17h3M7 6l2 2M17 6l-2 2" />
        </>
      ) : (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m8 5 2-2h4l2 2" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

function IndoorPlantIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="ইনডোর প্ল্যান্ট">
      <path d="M16 25V14" fill="none" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M15 14C8 14 6 9 5 5c7-.5 10 3 10 9Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M17 17C17 9 22 5 28 5c0 7-4 12-11 12Z" fill="#86efac" stroke="#14532d" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M10 21h12l-2 8h-8z" fill="#b45309" stroke="#78350f" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M9 20h14v3H9z" fill="#d97706" stroke="#78350f" strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  );
}

export default function GreenLivingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#f6faf7] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-5 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <Link href="/" className="font-semibold hover:text-emerald-800">AGRIVA</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-emerald-900">Green Living</span>
        </nav>

        <header className="relative mt-5 overflow-hidden rounded-2xl sm:rounded-[2rem] bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-700 px-5 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border-[32px] border-white/10 sm:h-80 sm:w-80" />
          <p className="relative text-sm font-bold tracking-wide text-emerald-200">AGRIVA · GREEN LIVING</p>
          <h1 className="relative mt-4 max-w-3xl text-[clamp(1.75rem,7vw,3.75rem)] font-black leading-[1.12] sm:text-5xl lg:text-6xl">
            আপনার ঘর, ছাদ আর বারান্দায় আরও একটু সবুজ
          </h1>
          <p className="relative mt-5 max-w-2xl text-base leading-8 text-emerald-50 sm:text-lg">
            ইনডোর প্ল্যান্ট, ছাদবাগান ও শখের গাছের যত্ন নিয়ে সহজ বাংলা গাইড। ছোট জায়গা থেকে শুরু করুন, নিজের গাছকে বুঝুন, আর ধীরে ধীরে গড়ে তুলুন আপনার সবুজ জগৎ।
          </p>
          <div className="relative mt-7 flex flex-col gap-3 sm:flex-row">
            <a href="#garden-guides" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-emerald-950 transition hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60">
              গাছের যত্নের গাইড দেখুন
            </a>
            <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/40 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60">
              AGRIVA-তে সাইন ইন
            </Link>
          </div>
          <p className="relative mt-4 text-xs leading-6 text-emerald-100">বাংলাদেশের গরম, বর্ষা, আলো ও ছোট জায়গার বাস্তবতা মাথায় রেখে শেখার জন্য তৈরি।</p>
        </header>

        <section aria-labelledby="green-living-tools" className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm"><GreenIcon name="plant" className="h-8 w-8 text-emerald-800" /><h2 className="mt-3 font-extrabold text-emerald-950">নিজের Garden গড়ুন</h2><p className="mt-2 text-sm leading-6 text-slate-600">নিজের গাছের তালিকা ও care task এক জায়গায় রাখুন।</p><Link href="/garden" className="mt-4 inline-flex min-h-10 items-center font-bold text-emerald-800 underline underline-offset-4">Personal Garden খুলুন</Link></article>
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm"><GreenIcon name="exchange" className="h-8 w-8 text-emerald-800" /><h2 className="mt-3 font-extrabold text-emerald-950">গাছ বিনিময় করুন</h2><p className="mt-2 text-sm leading-6 text-slate-600">চারা, কাটিং বা গাছ ভাগ করে স্থানীয় বাগানিদের সঙ্গে যুক্ত হোন।</p><Link href="/green-exchange/board" className="mt-4 inline-flex min-h-10 items-center font-bold text-emerald-800 underline underline-offset-4">Exchange board দেখুন</Link></article>
          <article className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm"><GreenIcon name="globe" className="h-8 w-8 text-emerald-800" /><h2 className="mt-3 font-extrabold text-emerald-950">কমিউনিটির অগ্রগতি</h2><p className="mt-2 text-sm leading-6 text-slate-600">বাস্তব platform activity থেকে Green Impact metrics দেখুন।</p><Link href="/impact" className="mt-4 inline-flex min-h-10 items-center font-bold text-emerald-800 underline underline-offset-4">Impact dashboard</Link></article>
        </section>

        <section aria-labelledby="quick-answer" className="mt-8 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-7">
          <p className="text-xs font-black tracking-wider text-emerald-800">QUICK ANSWER · দ্রুত শুরু</p>
          <h2 id="quick-answer" className="mt-2 text-xl font-black text-emerald-950 sm:text-2xl">বাড়িতে গাছ লাগানো শুরু করবেন কীভাবে?</h2>
          <p className="mt-3 text-sm leading-7 text-slate-700">প্রথমে আপনার ঘর বা বারান্দায় আলো কতটা আসে তা দেখুন। সেই জায়গার উপযোগী গাছ বেছে ড্রেনেজ ছিদ্রযুক্ত টবে লাগান। পানি দেওয়ার আগে মাটির আর্দ্রতা পরীক্ষা করুন এবং গাছের পরিবর্তন নোট রাখুন। একসঙ্গে অনেক গাছ না নিয়ে অল্প কয়েকটি দিয়ে শুরু করলে পরিচর্যা সহজ হয়।</p>
        </section>

        <section aria-labelledby="starter-title" className="mt-10">
          <h2 id="starter-title" className="text-2xl font-black text-emerald-950 sm:text-3xl">নতুন বাগানির জন্য ৬ ধাপের চেকলিস্ট</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">ঘরে গাছ আনার আগে এই তালিকা দেখে নিন।</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {starterChecklist.map(([title, description], i) => <article key={title} className="flex gap-3 rounded-xl border border-emerald-100 bg-white p-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-800 text-sm font-bold text-white">{i+1}</span><div><h3 className="font-extrabold text-emerald-950">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{description}</p></div></article>)}
          </div>
        </section>

        <section aria-labelledby="light-title" className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <h2 id="light-title" className="text-2xl font-black text-emerald-950">ঘরের গাছের জন্য আলো কীভাবে বুঝবেন?</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">আলো গাছের বৃদ্ধির গুরুত্বপূর্ণ উপাদান। শুধু “ইনডোর” লেখা থাকলেই অন্ধকার জায়গায় রাখা যাবে না—গাছভেদে আলোর চাহিদা আলাদা।</p>
          <div className="mt-4 grid gap-3">
            {lightLevels.map(([title, description]) => <div key={title} className="rounded-xl bg-[#f6faf7] p-4"><h3 className="font-bold text-emerald-950">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{description}</p></div>)}
          </div>
        </section>

        <section aria-labelledby="bd-season-title" className="mt-10">
          <h2 id="bd-season-title" className="text-2xl font-black text-emerald-950 sm:text-3xl">বাংলাদেশের আবহাওয়ায় গাছের যত্নের ৪টি বিষয়</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl border bg-white p-4"><h3 className="font-bold text-emerald-950">গরম ও তীব্র রোদ</h3><p className="mt-2 text-sm leading-7 text-slate-600">জানালার কড়া রোদ বা ছাদের গরমে পাতায় stress দেখা দিলে গাছের অবস্থান ও মাটির আর্দ্রতা যাচাই করুন।</p></article>
            <article className="rounded-xl border bg-white p-4"><h3 className="font-bold text-emerald-950">বর্ষা ও আর্দ্রতা</h3><p className="mt-2 text-sm leading-7 text-slate-600">বৃষ্টির পানি জমে থাকা, ভেজা মাটি ও বাতাস চলাচল কমে যাওয়ার বিষয়টি লক্ষ্য রাখুন।</p></article>
            <article className="rounded-xl border bg-white p-4"><h3 className="font-bold text-emerald-950">বাতাস চলাচল</h3><p className="mt-2 text-sm leading-7 text-slate-600">বন্ধ ও স্যাঁতসেঁতে কোণে গাছ গাদাগাদি করে রাখবেন না; স্বাভাবিক বাতাস চলাচলের জায়গা দিন।</p></article>
            <article className="rounded-xl border bg-white p-4"><h3 className="font-bold text-emerald-950">ছাদ বা বারান্দার নিরাপত্তা</h3><p className="mt-2 text-sm leading-7 text-slate-600">টবের ওজন, ঝড়ো বাতাস, পানি নিষ্কাশন ও চলাচলের জায়গা বিবেচনা করুন।</p></article>
          </div>
        </section>

        <section aria-labelledby="topic-guides" className="mt-10">
          <h2 id="topic-guides" className="text-2xl font-black text-emerald-950 sm:text-3xl">বিষয়ভিত্তিক বিস্তারিত গাইড</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">আপনার পরিস্থিতি অনুযায়ী আলাদা গাইড থেকে আরও নির্দিষ্ট উত্তর ও করণীয় জানুন।</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link href="/green-living/how-often-to-water-plants-bangladesh" className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
              <h3 className="text-lg font-extrabold text-emerald-950">How Often to Water Plants in Bangladesh</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">গরম, বর্ষা ও শীতকালে indoor, rooftop ও balcony গাছে কখন পানি দেবেন—soil check ও সহজ watering tips।</p>
              <span className="mt-3 inline-block font-bold text-emerald-800 underline underline-offset-4">Watering guide পড়ুন</span>
            </Link>
            <Link href="/green-living/low-light-indoor-plants-bangladesh" className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
              <h3 className="text-lg font-extrabold text-emerald-950">Best Indoor Plants for Low Light</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">কম আলো পাওয়া ঘর ও apartment-এর জন্য ১০টি গাছ, আলো বুঝে নির্বাচন এবং beginner care tips।</p>
              <span className="mt-3 inline-block font-bold text-emerald-800 underline underline-offset-4">Low-light plant guide পড়ুন</span>
            </Link>
            <Link href="/green-living/indoor-plants-bangladesh" className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
              <h3 className="text-lg font-extrabold text-emerald-950">Indoor Plants in Bangladesh</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">ঘরের আলো বুঝে গাছ বাছাই, পানি, মাটি, এসি রুম, বর্ষা ও সমস্যা সমাধানের গাইড।</p>
              <span className="mt-3 inline-block font-bold text-emerald-800 underline underline-offset-4">Indoor plant guide পড়ুন</span>
            </Link>
            <Link href="/green-living/rooftop-gardening-bangladesh" className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
              <h3 className="text-lg font-extrabold text-emerald-950">Rooftop Gardening Guide</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">ছাদের নিরাপত্তা, রোদ, planter, drainage, গরম-বর্ষার যত্ন ও beginner checklist।</p>
              <span className="mt-3 inline-block font-bold text-emerald-800 underline underline-offset-4">Rooftop guide পড়ুন</span>
            </Link>
          </div>
        </section>

        <section aria-labelledby="internal-links" className="mt-10 rounded-2xl bg-emerald-950 p-5 text-white sm:p-7">
          <h2 id="internal-links" className="text-2xl font-black">গাছ শেখা, কেনা ও যত্ন—এক জায়গায়</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/plant-market" className="rounded-lg bg-white px-4 py-3 text-sm font-bold text-emerald-950">গাছ ও বাগানের পণ্য দেখুন</Link>
            <Link href="/green-exchange/board" className="rounded-lg border border-white/40 px-4 py-3 text-sm font-bold text-white">গাছ বিনিময় বোর্ড</Link>
            <Link href="/garden" className="rounded-lg border border-white/40 px-4 py-3 text-sm font-bold text-white">Personal Garden</Link>
            <Link href="/impact" className="rounded-lg border border-white/40 px-4 py-3 text-sm font-bold text-white">Green Impact</Link>
          </div>
        </section>

        <section aria-labelledby="why-green-living" className="mt-10">
          <div className="max-w-2xl">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-800">শখ থেকে অভ্যাস</p>
            <h2 id="why-green-living" className="mt-2 text-2xl font-black tracking-tight text-emerald-950 sm:text-3xl">বাগান করা হোক সহজ, আনন্দের ও ধারাবাহিক</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">প্রথম গাছ কেনা থেকে যত্নের ভুল বুঝতে পারা—ধাপে ধাপে শিখুন। সব গাছের জন্য এক নিয়ম নয়; আপনার গাছ, জায়গা ও পরিবেশ বুঝে সিদ্ধান্ত নিন।</p>
          </div>
          <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {[
              { icon: "guide", title: "সহজ নির্দেশনা", text: "প্রথমবার বাগান শুরু করলেও ছোট ছোট ধাপে এগোন।" },
              { icon: "sun", title: "জায়গা বুঝে যত্ন", text: "আলো, বাতাস, টব ও মাটির অবস্থা বিবেচনা করুন।" },
              { icon: "journal", title: "নিজের অভিজ্ঞতা", text: "ছবি ও নোট রেখে কী কাজ করছে তা বুঝে নিন।" },
            ].map((item) => (
              <article key={item.title} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <GreenIcon name={item.icon as GreenIconName} className="h-8 w-8 text-emerald-800" />
                <h3 className="mt-3 text-lg font-extrabold text-emerald-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="garden-guides" aria-labelledby="garden-guides-title" className="mt-12 scroll-mt-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-800">বাংলা গাইড</p>
              <h2 id="garden-guides-title" className="mt-2 text-2xl font-black text-emerald-950 sm:text-3xl">গাছের যত্ন শিখুন</h2>
            </div>
            <p className="max-w-xl text-sm leading-6 text-slate-600">শুরু করার জন্য প্রয়োজনীয় বিষয়গুলো এক জায়গায়।</p>
          </div>
          <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {guides.map((guide) => (
              <article key={guide.title} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-emerald-50">{guide.category === "ইনডোর প্ল্যান্ট" ? <IndoorPlantIcon className="h-8 w-8" /> : <GreenIcon name={guide.icon as GreenIconName} className="h-6 w-6 text-emerald-800" />}</span>
                  <p className="text-xs font-bold text-emerald-800">{guide.category}</p>
                </div>
                <h3 className="mt-4 text-lg font-extrabold leading-7 text-slate-900">{guide.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{guide.description}</p>
                {guide.href ? <Link href={guide.href} className="mt-4 inline-flex min-h-10 items-center font-bold text-emerald-800 underline underline-offset-4">গাইডটি পড়ুন →</Link> : null}
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-700">
                  {guide.points.map((point) => <li key={point} className="flex gap-2"><span aria-hidden="true" className="font-bold text-emerald-700">✓</span><span>{point}</span></li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="habit-title" className="mt-12 rounded-3xl border border-emerald-100 bg-white p-6 sm:p-9">
          <div className="max-w-2xl">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-800">ধারাবাহিক যত্ন</p>
            <h2 id="habit-title" className="mt-2 text-2xl font-black text-emerald-950 sm:text-3xl">প্রতিদিন সব গাছে পানি নয়—প্রতিদিন একটু পর্যবেক্ষণ</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">গাছের যত্নে নির্দিষ্ট রুটিন কাজে লাগে, কিন্তু পানি বা সার দেওয়ার সিদ্ধান্ত গাছের বাস্তব অবস্থা দেখে নিন। পাতার রং, মাটির আর্দ্রতা, নতুন বৃদ্ধি ও পোকামাকড় লক্ষ্য করলে সমস্যা আগে ধরতে সুবিধা হয়।</p>
          </div>
          <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2">
            {[
              ["১", "দেখুন", "পাতা, কাণ্ড, মাটি ও টবের ড্রেনেজ পর্যবেক্ষণ করুন।"],
              ["২", "বুঝুন", "গাছের ধরন, আলো ও সাম্প্রতিক আবহাওয়ার কথা ভাবুন।"],
              ["৩", "কাজ করুন", "প্রয়োজন অনুযায়ী পানি, অবস্থান বা যত্নে পরিবর্তন আনুন।"],
              ["৪", "নোট রাখুন", "তারিখসহ ছবি বা ছোট নোট লিখে ফলাফল দেখুন।"],
            ].map(([number, title, text]) => (
              <div key={number} className="flex gap-3 rounded-xl bg-[#f6faf7] p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-800 text-sm font-black text-white">{number}</span>
                <div><h3 className="font-extrabold text-emerald-950">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{text}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq-title" className="mt-12">
          <h2 id="faq-title" className="text-2xl font-black text-emerald-950 sm:text-3xl">বাগান নিয়ে সাধারণ প্রশ্ন</h2>
          <div className="mt-5 divide-y divide-emerald-100 rounded-2xl border border-emerald-100 bg-white px-5">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 [&::-webkit-details-marker]:hidden">
                  <span>{faq.question}</span>
                  <span aria-hidden="true" className="text-xl text-emerald-800 transition group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-4xl pb-2 pt-3 text-sm leading-7 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <aside className="mt-10 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">
          <strong>মনে রাখুন:</strong> এই গাইডগুলো প্রাথমিক শিক্ষামূলক তথ্য। গাছের প্রজাতি, স্থানীয় পরিবেশ ও সমস্যার ধরন অনুযায়ী যত্ন বদলাতে পারে। রোগ বা পোকা নিশ্চিত না হয়ে কীটনাশক প্রয়োগ করবেন না; পণ্যের লেবেল ও স্থানীয় বিশেষজ্ঞের পরামর্শ অনুসরণ করুন।
        </aside>

        <footer className="mt-10 flex flex-col gap-3 border-t border-emerald-100 pt-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>AGRIVA Green Living · শখের বাগানের বাংলা সহায়ক কেন্দ্র</p>
          <Link href="/" className="font-bold text-emerald-800 hover:underline">AGRIVA হোমে ফিরুন →</Link>
        </footer>
      </div>
    </main>
  );
}
