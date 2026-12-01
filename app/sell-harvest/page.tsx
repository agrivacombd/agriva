import type { Metadata } from "next";
import Link from "next/link";
import SellHarvestMarketplace from "@/components/marketplace/SellHarvestMarketplace";

export const metadata: Metadata = {
  title: "কৃষকের ফসল বিক্রির পোস্ট দিন",
  description: "ফসলের ছবি, জাত, পরিমাণ, একক দাম ও জেলা দিয়ে বিক্রির পোস্ট দিন। ফোন নম্বর প্রকাশের সম্মতি নিয়ন্ত্রণ করুন এবং ক্রেতার চাহিদা মিলিয়ে দেখুন।",
  alternates: { canonical: "/sell-harvest" },
};

export default function SellHarvestPage() {
  return (
    <>
      <SellHarvestMarketplace />
      <section aria-labelledby="sell-harvest-guide" className="mx-auto max-w-5xl space-y-6 px-4 pb-14 text-slate-800 sm:px-6">
        <article className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
          <h2 id="sell-harvest-guide" className="text-2xl font-black">AGRIVA-তে নিজের ফসল বিক্রির পোস্ট কীভাবে দেবেন</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            নিজের উৎপাদিত ধান, চাল, গম, ভুট্টা, আলু, পেঁয়াজ, ডাল, সরিষা, সবজি বা ফল বিক্রির জন্য Sell My Harvest ব্যবহার করুন।
            ফসলের বর্তমান ছবি, জাত, পরিমাণ, এককপ্রতি দাম এবং সংগ্রহের অবস্থান দিলে সম্ভাব্য ক্রেতারা আপনার প্রস্তাব বুঝতে পারবেন।
            পোস্ট দেওয়ার আগে তথ্য ও মজুত যাচাই করুন; ফসল প্রস্তুত হওয়ার সময় বদলালে পোস্টের অবস্থা হালনাগাদ রাখুন।
          </p>
          <h3 className="mt-5 text-lg font-extrabold">পোস্ট তৈরির আগে যে তথ্যগুলো প্রস্তুত রাখবেন</h3>
          <ul className="mt-3 grid gap-3 text-sm leading-7 text-slate-600 sm:grid-cols-2">
            <li className="rounded-xl bg-emerald-50/70 p-4"><strong className="text-slate-800">ফসল ও জাত:</strong> ফসলের পরিচিত নাম, জানা থাকলে জাত এবং গুণমানের বিবরণ।</li>
            <li className="rounded-xl bg-emerald-50/70 p-4"><strong className="text-slate-800">পরিমাণ ও একক:</strong> কত কেজি, মণ, টন বা বস্তা বিক্রি করবেন এবং ন্যূনতম অর্ডার আছে কি না।</li>
            <li className="rounded-xl bg-emerald-50/70 p-4"><strong className="text-slate-800">দাম ও প্রস্তুতির সময়:</strong> এককপ্রতি প্রত্যাশিত দাম, দর আলোচনা সাপেক্ষ কি না এবং ফসল কখন সংগ্রহ করা যাবে।</li>
            <li className="rounded-xl bg-emerald-50/70 p-4"><strong className="text-slate-800">অবস্থান ও পরিবহন:</strong> জেলা, উপজেলা, সংগ্রহের স্থান এবং পরিবহন দিতে পারবেন কি না।</li>
            <li className="rounded-xl bg-emerald-50/70 p-4 sm:col-span-2"><strong className="text-slate-800">বাস্তব ছবি:</strong> ফসলের পরিষ্কার, সাম্প্রতিক ছবি দিন। সর্বোচ্চ চারটি JPG, PNG বা WEBP ছবি যোগ করা যায়।</li>
          </ul>
        </article>

        <article className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
          <h2 className="text-xl font-black">পোস্ট প্রকাশের ধাপ</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-600">
            <li>AGRIVA account-এ লগইন করে Sell My Harvest ফর্ম খুলুন।</li>
            <li>ফসল, পরিমাণ, একক, দাম, জেলা এবং প্রস্তুতির সময় পূরণ করুন।</li>
            <li>ছবি ও প্রয়োজনীয় বিবরণ যোগ করে পোস্ট জমা দিন।</li>
            <li>পোস্ট প্রকাশিত হলে ক্রেতারা উপলভ্য তালিকায় সেটি দেখতে পারবেন। বিক্রি হয়ে গেলে বা সাময়িকভাবে বিক্রি বন্ধ থাকলে নিজের পোস্টের অবস্থা পরিবর্তন করুন।</li>
          </ol>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            ফোন নম্বর প্রকাশে স্পষ্ট সম্মতি দিতে হবে—সরাসরি যোগাযোগের জন্য নম্বর দিতে হবে এবং প্রকাশে সম্মতি না থাকলে পোস্ট জমা হবে না।
            সম্মতি না দিলে পোস্ট জমা হবে না; তাই নম্বর দেওয়ার আগে সেটি ক্রেতাদের সঙ্গে শেয়ার করতে চান কি না নিশ্চিত করুন।
          </p>
        </article>

        <article className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7">
          <h2 className="text-xl font-black">ক্রেতার সঙ্গে চুক্তির আগে যা যাচাই করবেন</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600">
            <li>ফসলের মান, জাত, আর্দ্রতা বা গ্রেড এবং ওজন মাপার পদ্ধতি দুই পক্ষের কাছে পরিষ্কার কি না।</li>
            <li>এককপ্রতি দাম, মোট মূল্য, বাছাই বা প্যাকেজিং খরচ এবং পরিবহন খরচ আলাদা করে বুঝে নিন।</li>
            <li>ফসল তোলার তারিখ, সংগ্রহের স্থান, লোডিং এবং পেমেন্টের সময় ও পদ্ধতি আগে ঠিক করুন।</li>
            <li>কোনো অগ্রিম বা বড় লেনদেনের আগে অপর পক্ষের পরিচয় ও শর্ত যাচাই করুন; পোস্টের তথ্যকে চূড়ান্ত চুক্তি ধরে নেবেন না।</li>
          </ul>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            আপনার ফসলের সঙ্গে মেলে এমন পাইকারি চাহিদা দেখতে <Link className="font-semibold text-emerald-800 underline" href="/buyer-demands">ক্রেতার চাহিদা বোর্ড</Link> দেখুন।
            দর যাচাইয়ের জন্য <Link className="font-semibold text-emerald-800 underline" href="/market-prices">কৃষিপণ্যের বাজারদর</Link> এবং কেনা-বেচার অন্যান্য পথের জন্য <Link className="font-semibold text-emerald-800 underline" href="/krishi-bazar">AGRIVA কৃষি বাজার গাইড</Link> ব্যবহার করতে পারেন।
          </p>
        </article>
      </section>
    </>
  );
}
