import type { Metadata } from "next";
import BuyerDemandBoard from "@/components/marketplace/BuyerDemandBoard";

const buyerDemandFaqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "কোন চাহিদায় আগ্রহ জানানো উপযুক্ত?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "ফসল ও জাত, পরিমাণ, জেলা, দর নির্ধারণের ধরন, সরবরাহের সময় এবং পরিবহনের শর্ত আপনার সক্ষমতার সঙ্গে মিলিয়ে নিন। আংশিক সরবরাহ গ্রহণ করা হবে কি না, সেটিও পোস্টে দেখে নিন।",
      },
    },
    {
      "@type": "Question",
      name: "কৃষক কীভাবে নিজের প্রস্তাব পাঠাবেন?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "লগইন করে একটি সক্রিয় চাহিদা বেছে নিন। আপনার কাছে থাকা পরিমাণ, একক, প্রস্তাবিত দাম, সরবরাহের তারিখ ও অবস্থান দিন। যোগাযোগের নম্বর দিতে হলে সেটি শেয়ার করার সম্মতিও দিতে হবে।",
      },
    },
    {
      "@type": "Question",
      name: "ক্রেতার ফোন নম্বর কি সবার জন্য দেখা যায়?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "না। প্রকাশ্য চাহিদার তালিকায় ক্রেতার ব্যক্তিগত ফোন নম্বর দেখানো হয় না। কৃষক নিজের নম্বর শেয়ারে সম্মতি দিয়ে আগ্রহ পাঠালে ক্রেতা সেই প্রস্তাবের মাধ্যমে যোগাযোগ করতে পারেন।",
      },
    },
    {
      "@type": "Question",
      name: "চাহিদা পূরণ হলে কী করতে হবে?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "চাহিদার মালিক নিজের পোস্ট থেকে সেটি পূরণ হয়েছে হিসেবে চিহ্নিত করতে পারেন। এতে অন্য বিক্রেতারা বুঝতে পারবেন যে ওই চাহিদায় আর প্রস্তাব পাঠানোর সুযোগ নেই।",
      },
    },
  ],
};

export const metadata: Metadata = {
  title: "ক্রেতার চাহিদা",
  description: "ক্রেতারা কী ফসল, কত পরিমাণ, কোথায় ও কবে চান তা দেখুন। আপনার কাছে ফসল থাকলে আগ্রহ জানান এবং সরাসরি যোগাযোগ করুন।",
  alternates: { canonical: "/buyer-demands" },
};

export default function BuyerDemandsPage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buyerDemandFaqJsonLd).replace(/</g, "\\u003c") }} />
    <BuyerDemandBoard />
    <section className="mx-auto max-w-5xl space-y-6 px-4 pb-12 text-slate-800 sm:px-6">
      <article className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-extrabold">ক্রেতার চাহিদা দেখে ফসল বিক্রির সুযোগ খুঁজুন</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">এই বোর্ডে ক্রেতারা ফসলের নাম, জাত, পরিমাণ, সম্ভাব্য দাম, জেলা, সরবরাহের সময় ও পরিবহনের শর্ত দিয়ে চাহিদা পোস্ট করতে পারেন। কৃষকরা তালিকা দেখে নিজের মজুদ বা আসন্ন সংগ্রহের সঙ্গে মেলে এমন চাহিদায় আগ্রহ জানাতে পারেন। চাহিদা সক্রিয় কি না এবং আংশিক সরবরাহ গ্রহণ করা হবে কি না, পোস্টের তথ্য পড়ে নিন।</p>
        <h2 className="mt-5 text-lg font-bold">আগ্রহ জানানোর আগে কী যাচাই করবেন?</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600">
          <li>ফসলের ধরন, জাত, গুণমান ও পরিমাণ আপনার সরবরাহের সঙ্গে মেলে কি না।</li>
          <li>দর নির্দিষ্ট, বাজারদরভিত্তিক নাকি আলোচনা সাপেক্ষ—এবং এককটি কেজি, মণ, টন বা বস্তা কি না।</li>
          <li>সরবরাহের তারিখ, সংগ্রহের স্থান, পরিবহন ও আংশিক সরবরাহের শর্ত পরিষ্কার কি না।</li>
          <li>লেনদেনের আগে ক্রেতার সঙ্গে মূল্য, ওজন, পেমেন্ট এবং পণ্য হস্তান্তরের বিষয় নিশ্চিত করুন।</li>
        </ul>
      </article>
      <article className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-extrabold">কীভাবে চাহিদা পোস্ট করবেন?</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">লগইন করে চাহিদা যোগ করার ফর্মে ফসল, পরিমাণ ও একক, জেলা/উপজেলা, দাম ও সরবরাহের সময় বেছে নিন। বিস্তারিত নোট দিলে বিক্রেতারা পণ্যের মান, সংগ্রহ বা ডেলিভারি সম্পর্কে আগেই বুঝতে পারবেন। আগ্রহের উত্তর এলে নিজের পোস্টের তালিকা থেকে যোগাযোগ ও প্রস্তাব পর্যালোচনা করুন।</p>
        <p className="mt-3 text-sm leading-7 text-slate-600">ফসলের বিকল্প বাজার খুঁজতে <a className="font-semibold text-emerald-800 underline" href="/krishi-bazar">AGRIVA কৃষি বাজার</a> এবং কৃষিপণ্যের তালিকা দেখতে <a className="font-semibold text-emerald-800 underline" href="/marketplace">মার্কেটপ্লেস</a> ব্যবহার করতে পারেন।</p>
      </article>
      <article aria-labelledby="buyer-demand-faq" className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
        <h2 id="buyer-demand-faq" className="text-xl font-extrabold">ক্রেতার চাহিদা বোর্ড সম্পর্কে সাধারণ প্রশ্ন</h2>
        <div className="mt-4 space-y-4 text-sm leading-7 text-slate-600">
          <div>
            <h3 className="font-bold text-slate-800">কোন চাহিদায় আগ্রহ জানানো উপযুক্ত?</h3>
            <p>ফসল ও জাত, পরিমাণ, জেলা, দর নির্ধারণের ধরন, সরবরাহের সময় এবং পরিবহনের শর্ত আপনার সক্ষমতার সঙ্গে মিলিয়ে নিন। আংশিক সরবরাহ গ্রহণ করা হবে কি না, সেটিও পোস্টে দেখে নিন।</p>
          </div>
          <div>
            <h3 className="font-bold text-slate-800">কৃষক কীভাবে নিজের প্রস্তাব পাঠাবেন?</h3>
            <p>লগইন করে একটি সক্রিয় চাহিদা বেছে নিন। আপনার কাছে থাকা পরিমাণ, একক, প্রস্তাবিত দাম, সরবরাহের তারিখ ও অবস্থান দিন। যোগাযোগের নম্বর দিতে হলে সেটি শেয়ার করার সম্মতিও দিতে হবে।</p>
          </div>
          <div>
            <h3 className="font-bold text-slate-800">ক্রেতার ফোন নম্বর কি সবার জন্য দেখা যায়?</h3>
            <p>না। প্রকাশ্য চাহিদার তালিকায় ক্রেতার ব্যক্তিগত ফোন নম্বর দেখানো হয় না। কৃষক নিজের নম্বর শেয়ারে সম্মতি দিয়ে আগ্রহ পাঠালে ক্রেতা সেই প্রস্তাবের মাধ্যমে যোগাযোগ করতে পারেন।</p>
          </div>
          <div>
            <h3 className="font-bold text-slate-800">চাহিদা পূরণ হলে কী করতে হবে?</h3>
            <p>চাহিদার মালিক নিজের পোস্ট থেকে সেটি পূরণ হয়েছে হিসেবে চিহ্নিত করতে পারেন। এতে অন্য বিক্রেতারা বুঝতে পারবেন যে ওই চাহিদায় আর প্রস্তাব পাঠানোর সুযোগ নেই।</p>
          </div>
        </div>
      </article>
    </section>
  </>;
}
