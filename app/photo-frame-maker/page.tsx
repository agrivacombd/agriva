import type { Metadata } from "next";
import TrackedStudioLink from "@/components/creative-studio/TrackedStudioLink";
import CreativeStudioClient from "@/components/creative-studio/CreativeStudioClient";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const canonical = `${siteUrl}/photo-frame-maker`;
const title = "Free Agriculture Photo Frame Maker | AGRIVA";
const description = "Create free agriculture photo frames with AGRIVA. Add your photo, choose farmer, gardening or harvest frames, personalize your design and download or share it online.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    "Agriculture Photo Frame Maker", "Free Photo Frame Maker", "Agriculture Photo Frame",
    "Farmer Photo Frame", "Photo Frame Maker Online", "Plant Photo Frame",
    "Harvest Photo Frame", "Agriculture Photo Editor", "Facebook Photo Frame Maker",
    "Gardening Photo Frame", "Farmer Profile Photo Frame", "Free Online Photo Frame Editor",
    "কৃষি ফটো ফ্রেম", "কৃষকের ছবি ফ্রেম", "ফ্রি ফটো ফ্রেম মেকার", "কৃষি ছবি এডিটর",
    "krishi photo frame", "krishok photo frame", "chashi photo frame", "gacher photo frame",
  ],
  alternates: { canonical },
  openGraph: {
    type: "website",
    url: canonical,
    title,
    description,
    siteName: "AGRIVA",
    locale: "bn_BD",
    images: [{ url: `${siteUrl}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: "AGRIVA Photo Frame Maker — agriculture photo frames" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [`${siteUrl}/branding/agriva-brand-social-share-1200x630.png`] },
};

const pageJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    name: title,
    url: canonical,
    description,
    inLanguage: "bn-BD",
    isPartOf: { "@id": `${siteUrl}/#website` },
    about: { "@id": `${siteUrl}/#organization` },
    breadcrumb: { "@id": `${canonical}#breadcrumb` },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${canonical}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "AGRIVA", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "AGRIVA Photo Frame Maker", item: canonical },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${canonical}#software`,
    name: "AGRIVA Creative Studio",
    alternateName: "AGRIVA Photo Frame Maker",
    applicationCategory: "MultimediaApplication",
    applicationSubCategory: "Agricultural Creative Tool",
    operatingSystem: "Web browser",
    isAccessibleForFree: true,
    url: canonical,
    description: "A free browser-based agriculture photo frame maker for farmers, gardeners, nursery owners, agriculture students and agricultural entrepreneurs in Bangladesh.",
    image: `${siteUrl}/branding/agriva-brand-social-share-1200x630.png`,
    publisher: { "@id": `${siteUrl}/#organization` },
  },
];

export default function PhotoFrameMakerPage() {
  return (
    <>
      {pageJsonLd.map((schema, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      ))}
      <CreativeStudioClient />
      <section className="mx-auto max-w-5xl px-4 pb-12 sm:px-6" aria-labelledby="photo-frame-guide">
        <div className="rounded-3xl border border-emerald-100 bg-white p-6 sm:p-8">
          <h2 id="photo-frame-guide" className="text-2xl font-black text-slate-900">AGRIVA Photo Frame Maker কী?</h2>
          <p className="mt-4 text-sm leading-8 text-slate-700">AGRIVA কৃষি ফটো ফ্রেম মেকার ব্যবহার করে নিজের ছবি দিয়ে তৈরি করুন সুন্দর কৃষি পরিচয়ের ফ্রেম। কৃষক, বাগানপ্রেমী, কৃষি উদ্যোক্তা, শিক্ষার্থী এবং প্রকৃতিপ্রেমীদের জন্য রয়েছে বিভিন্ন আকর্ষণীয় ফটো ফ্রেম। বিনামূল্যে ছবি তৈরি করুন, ডাউনলোড করুন এবং সামাজিক যোগাযোগমাধ্যমে শেয়ার করুন।</p>
          <h2 className="mt-8 text-xl font-black text-slate-900">কীভাবে অনলাইনে কৃষি ফটো ফ্রেম তৈরি করবেন?</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-700">
            <li>আপনার পছন্দের কৃষক, বাগান, ফসল বা কৃষি পরিচয়ের ফ্রেম বেছে নিন।</li>
            <li>নিজের JPG, PNG বা WEBP ছবি আপলোড করুন এবং প্রিভিউতে অবস্থান ঠিক করুন।</li>
            <li>ইচ্ছা হলে নাম, জেলা, উপজেলা, পরিচয় বা ছোট বার্তা যোগ করুন।</li>
            <li>PNG অথবা JPG নির্বাচন করে তৈরি ছবিটি ডাউনলোড করুন; চাইলে ডিভাইসের Share সুবিধাও ব্যবহার করুন।</li>
          </ol>
          <h2 className="mt-8 text-xl font-black text-slate-900">আপনার কৃষি পরিচয়ের জন্য ফ্রেম বেছে নিন</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/farmer-photo-frame"><strong className="text-emerald-900">কৃষক ও কৃষি পরিচয়ের ফ্রেম</strong><p className="mt-1 text-sm text-slate-600">কৃষক, স্মার্ট কৃষক ও আগামীর কৃষিবিদের পরিচয় তুলে ধরুন।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/plant-photo-frame"><strong className="text-emerald-900">গাছ ও বাগানের ফ্রেম</strong><p className="mt-1 text-sm text-slate-600">Plant lover, সবুজ বাগান ও ছাদবাগানের ছবি সাজান।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/harvest-photo-frame"><strong className="text-emerald-900">ফসল ও Harvest ফ্রেম</strong><p className="mt-1 text-sm text-slate-600">নিজের পরিশ্রম, প্রথম ফসল ও অর্জনের গল্প শেয়ার করুন।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/agriculture-identity-card"><strong className="text-emerald-900">Agriculture Identity Card</strong><p className="mt-1 text-sm text-slate-600">কৃষি উদ্যোক্তা, শিক্ষার্থী ও কৃষি কনটেন্ট নির্মাতার পরিচয় জানান।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/gardening-photo-frame"><strong className="text-emerald-900">Gardening Photo Frame</strong><p className="mt-1 text-sm text-slate-600">বাড়ি, বারান্দা ও ছাদবাগানের ছবি সাজান।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/agriculture-student-photo-frame"><strong className="text-emerald-900">Agriculture Student Photo Frame</strong><p className="mt-1 text-sm text-slate-600">কৃষিশিক্ষা ও ভবিষ্যৎ কৃষিবিদের পরিচয় তুলে ধরুন।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/agri-entrepreneur-photo-frame"><strong className="text-emerald-900">Agri Entrepreneur Photo Frame</strong><p className="mt-1 text-sm text-slate-600">কৃষিভিত্তিক উদ্যোগ ও ব্যবসার পরিচয় জানান।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/nursery-photo-frame"><strong className="text-emerald-900">Nursery Photo Frame</strong><p className="mt-1 text-sm text-slate-600">নার্সারি ও চারা উৎপাদনের গল্প শেয়ার করুন।</p></TrackedStudioLink>
            <TrackedStudioLink className="rounded-2xl border border-emerald-100 p-4 transition hover:bg-emerald-50" href="/smart-farming-photo-frame"><strong className="text-emerald-900">Smart Farming Photo Frame</strong><p className="mt-1 text-sm text-slate-600">আধুনিক কৃষি ও প্রযুক্তির প্রতি আগ্রহ তুলে ধরুন।</p></TrackedStudioLink>
          </div>
          <h2 className="mt-8 text-xl font-black text-slate-900">AGRIVA সম্পর্কে</h2>
          <p className="mt-3 text-sm leading-8 text-slate-700">AGRIVA বাংলাদেশের কৃষক, কৃষি উদ্যোক্তা ও কৃষি-সম্পর্কিত কমিউনিটির জন্য একটি ডিজিটাল কৃষি প্ল্যাটফর্ম। AGRIVA Creative Studio সেই কমিউনিটির জন্য একটি কৃষিভিত্তিক creative tool—যেখানে ফসল, চাষাবাদ, বাগান, নার্সারি, কৃষি উদ্যোগ ও কৃষিশিক্ষার পরিচয়কে ব্যক্তিগত ছবির মাধ্যমে প্রকাশ করা যায়।</p>
          <p className="mt-2 text-sm font-semibold text-emerald-800">Growing Life. Shaping The Future.</p>
          <h2 className="mt-8 text-xl font-black text-slate-900">আরও AGRIVA কৃষি সেবা</h2>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-emerald-800">
            <TrackedStudioLink href="/sell-harvest">ফসল বিক্রি করুন</TrackedStudioLink>
            <TrackedStudioLink href="/plant-market">Plant Market</TrackedStudioLink>
            <TrackedStudioLink href="/marketplace">কৃষি Marketplace</TrackedStudioLink>
            <TrackedStudioLink href="/blog">কৃষি ব্লগ</TrackedStudioLink>
            <TrackedStudioLink href="/learn">কৃষি শিক্ষা</TrackedStudioLink>
            <TrackedStudioLink href="/tools">কৃষি টুলস</TrackedStudioLink>
            <TrackedStudioLink href="/jobs/cv-builder">Agriculture Jobs & CV Builder</TrackedStudioLink>
          </div>
          <h2 className="mt-8 text-xl font-black text-slate-900">সাধারণ প্রশ্ন</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <article><h3 className="font-bold text-emerald-900">AGRIVA Photo Frame Maker কি ফ্রি?</h3><p className="mt-1 text-sm leading-7 text-slate-600">হ্যাঁ। টুলটি বিনামূল্যে ব্যবহার করা যায় এবং ছবি তৈরি করতে অ্যাকাউন্ট খোলার প্রয়োজন নেই।</p></article>
            <article><h3 className="font-bold text-emerald-900">কীভাবে নিজের ছবি যোগ করব?</h3><p className="mt-1 text-sm leading-7 text-slate-600">ফ্রেম বেছে নিয়ে নিজের ডিভাইস থেকে JPG, PNG অথবা WEBP ছবি আপলোড করুন।</p></article>
            <article><h3 className="font-bold text-emerald-900">অ্যাকাউন্ট ছাড়া কি ডাউনলোড করা যায়?</h3><p className="mt-1 text-sm leading-7 text-slate-600">হ্যাঁ। ছবি আপলোড করে ফ্রেম সাজানোর পর PNG বা JPG হিসেবে ডাউনলোড করুন।</p></article>
            <article><h3 className="font-bold text-emerald-900">Facebook-এ শেয়ার করা যাবে?</h3><p className="mt-1 text-sm leading-7 text-slate-600">ডাউনলোড করা ছবি Facebook পোস্ট বা প্রোফাইলে ব্যবহার করতে পারবেন। সমর্থিত ডিভাইসে Share image অপশনও রয়েছে।</p></article>
            <article><h3 className="font-bold text-emerald-900">কৃষক ও বাগানপ্রেমীদের জন্য কী ফ্রেম আছে?</h3><p className="mt-1 text-sm leading-7 text-slate-600">কৃষক, Harvest, Plant Lover, Green Garden, Rooftop Garden, Nursery Owner এবং Agriculture Student-সহ ১৮টি পরিচয়ভিত্তিক ফ্রেম রয়েছে।</p></article>
            <article><h3 className="font-bold text-emerald-900">আমার ছবি কি AGRIVA সার্ভারে আপলোড হয়?</h3><p className="mt-1 text-sm leading-7 text-slate-600">এডিটর ছবিটি আপনার ব্রাউজারেই প্রসেস করে; তৈরি না করা পর্যন্ত ছবি AGRIVA সার্ভারে পাঠানো হয় না।</p></article>
          </div>
        </div>
      </section>
    </>
  );
}
