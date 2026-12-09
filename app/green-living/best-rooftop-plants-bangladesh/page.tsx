import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const pageUrl = `${siteUrl}/green-living/best-rooftop-plants-bangladesh`;
export const metadata: Metadata = {
  title: "বাংলাদেশে ছাদবাগানের জন্য সেরা গাছ | AGRIVA",
  description: "বাংলাদেশের রোদ, বৃষ্টি, বাতাস ও টবের পরিবেশ বুঝে ছাদবাগানের জন্য সবজি, ফল, ফুল ও ভেষজ গাছ বাছাইয়ের ব্যবহারিক বাংলা গাইড।",
  alternates: { canonical: "/green-living/best-rooftop-plants-bangladesh" },
  openGraph: { type: "article", locale: "bn_BD", url: pageUrl, title: "বাংলাদেশে ছাদবাগানের জন্য সেরা গাছ", description: "ছাদের রোদ, বাতাস ও পাত্র অনুযায়ী সবজি, ফল, ফুল ও ভেষজ গাছ বেছে নিন।", siteName: "AGRIVA" },
};
const groups = [
 {title:"সহজে শুরু করা যায় এমন সবজি", plants:[
  ["মরিচ","উজ্জ্বল রোদ ও পানি বের হয় এমন মাঝারি টব পছন্দ করে। নিয়মিত ফল তুললে নতুন ফুল-ফল আসতে সহায়তা করে।"],
  ["বেগুন","পর্যাপ্ত রোদ, শক্ত সাপোর্ট ও তুলনামূলক বড় টব দিন। ফল ধরলে ডাল ভারী হতে পারে।"],
  ["ঢেঁড়স","উষ্ণ আবহাওয়ায় ভালো বাড়ে; গভীর পাত্র ও রোদযুক্ত জায়গা দরকার। গাছ বড় হলে বাতাসে হেলে পড়ছে কি না দেখুন।"],
  ["টমেটো","রোদ, নিয়মিত কিন্তু নিয়ন্ত্রিত পানি এবং variety অনুযায়ী stake বা cage দরকার। বর্ষায় পাতায় দীর্ঘক্ষণ পানি জমে থাকলে রোগের ঝুঁকি বাড়ে।"],
  ["লালশাক / পালংজাতীয় শাক","অগভীর চওড়া planter-এ বপন করা যায়; গরম ও মৌসুম অনুযায়ী উপযুক্ত জাত বাছুন এবং মাটি সমান আর্দ্র রাখুন।"]
 ]},
 {title:"ফল ও দীর্ঘমেয়াদি গাছ",plants:[
  ["লেবু","রোদ, drainage ও বাতাস চলাচল দরকার। ফলের ভার ও গাছের আকার অনুযায়ী স্থিতিশীল বড় পাত্র বেছে নিন।"],
  ["পেয়ারা (বামন/উপযোগী জাত)","ছাদে রাখার আগে পরিণত গাছের আকার, শিকড়ের জায়গা ও টবের ওজন বিবেচনা করুন। নিয়মিত pruning প্রয়োজন হতে পারে।"],
  ["ডালিম","রোদ পেলে পাত্রে পালন করা যায়; পানি জমতে দেবেন না এবং ডালকে বাতাসে ভেঙে যাওয়া থেকে রক্ষা করুন।"]
 ]},
 {title:"ফুল ও পরাগবাহীবান্ধব গাছ",plants:[
  ["গাঁদা","রোদযুক্ত জায়গায় টবে সহজে মানিয়ে নেয়; অতিরিক্ত ভেজা মাটি এড়িয়ে চলুন।"],
  ["জবা","রোদ ও নিয়মিত পরিচর্যায় ফুল দেয়; বড় পাত্র এবং ছাঁটাইয়ের জায়গা রাখুন।"],
  ["বোগেনভিলিয়া","প্রচুর রোদ ও ভালো drainage চায়; কাঁটা ও বিস্তৃত বৃদ্ধির জন্য নিরাপদ জায়গা বেছে নিন।"]
 ]},
 {title:"ভেষজ ও রান্নাঘরের গাছ",plants:[
  ["তুলসী","রোদ ও পানি নিষ্কাশন ভালো এমন টব দিন; ডগা ছাঁটলে ঝোপালো বৃদ্ধি উৎসাহিত হয়।"],
  ["পুদিনা","সকালের রোদ/উজ্জ্বল আলো ও আর্দ্র মাটি পছন্দ করে; আলাদা পাত্রে রাখুন, কারণ দ্রুত ছড়িয়ে পড়ে।"],
  ["ধনেপাতা","তুলনামূলক ঠান্ডা মৌসুমে ভালো; গরম ছাদে দুপুরের কড়া রোদ থেকে আংশিক সুরক্ষা দিন।"]
 ]}
];
const faqs=[
 {q:"ছাদে কোন গাছ সবচেয়ে সহজে হয়?",a:"মরিচ, গাঁদা, তুলসী ও মৌসুম উপযোগী শাক দিয়ে শুরু করা যায়। তবে আপনার ছাদের রোদ, বাতাস, পাত্র ও পরিচর্যার সময়ের সঙ্গে মিলিয়ে গাছ বাছুন।"},
 {q:"ছাদবাগানের সব গাছ কি সারাদিন রোদ চায়?",a:"না। টমেটো, মরিচ ও অনেক ফুলে বেশি আলো লাগে; পুদিনা বা কিছু শাক গরমের দুপুরে আংশিক ছায়া পেলে ভালো থাকতে পারে। প্রতিটি প্রজাতি ও জাতের আলোচাহিদা আলাদা।"},
 {q:"ছাদে ফলের গাছ লাগাতে কী ধরনের টব দরকার?",a:"গাছের পরিণত আকার ও শিকড় অনুযায়ী স্থিতিশীল, drainage-যুক্ত পাত্র দরকার। ভেজা মাটি-সহ পাত্রের ওজন অনেক বাড়ে; ছাদের load capacity যাচাই ছাড়া বড় planter বসাবেন না।"},
 {q:"বর্ষায় কোন গাছ ছাদে রাখা ভালো?",a:"শুধু গাছের নাম নয়, drainage, বৃষ্টির সরাসরি চাপ ও বাতাস থেকে সুরক্ষা জরুরি। বর্ষায় টমেটোসহ সংবেদনশীল গাছকে বৃষ্টির ছিটা কম লাগে এমন বাতাস চলাচলযুক্ত স্থানে রাখুন।"},
 {q:"একই টবে কি কয়েক ধরনের গাছ লাগানো যায়?",a:"শুধু তখনই, যখন তাদের আলো, পানি, শিকড়ের জায়গা ও বৃদ্ধির গতি কাছাকাছি। দ্রুত ছড়ায় এমন পুদিনার মতো গাছ আলাদা টবে রাখা সুবিধাজনক।"}
];
const articleJsonLd={"@context":"https://schema.org","@type":"Article","headline":"বাংলাদেশে ছাদবাগানের জন্য সেরা গাছ","description":"বাংলাদেশের ছাদে সবজি, ফল, ফুল ও ভেষজ গাছ বেছে নেওয়ার ব্যবহারিক নির্দেশিকা।","mainEntityOfPage":pageUrl,"inLanguage":"bn-BD","author":{"@type":"Organization","name":"AGRIVA"},"publisher":{"@type":"Organization","name":"AGRIVA","url":siteUrl}};
const faqJsonLd={"@context":"https://schema.org","@type":"FAQPage","mainEntity":faqs.map(f=>({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))};

export default function BestRooftopPlantsGuide(){
 return <main className="min-h-screen bg-[#f6faf7] text-slate-900"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify([articleJsonLd,faqJsonLd]).replace(/</g,"\\u003c")}}/>
 <article className="mx-auto max-w-4xl px-4 pb-14 pt-5 sm:px-6">
 <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-sm text-slate-600"><Link href="/" className="font-semibold">AGRIVA</Link><span>/</span><Link href="/green-living" className="font-semibold">Green Living</Link><span>/</span><span aria-current="page">ছাদবাগানের গাছ</span></nav>
 <header className="mt-5 rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-700 px-5 py-9 text-white sm:px-9 sm:py-12"><p className="text-xs font-black tracking-widest text-emerald-200">AGRIVA GREEN LIVING · ROOFTOP GARDENING</p><h1 className="mt-4 text-3xl font-black leading-tight sm:text-5xl">বাংলাদেশে ছাদবাগানের জন্য সেরা গাছ</h1><p className="mt-4 max-w-2xl leading-8 text-emerald-50">ছাদে কোন গাছ ভালো হবে তা শুধু জনপ্রিয়তার ওপর নির্ভর করে না। প্রতিদিনের রোদ, বাতাস, বৃষ্টির exposure, পাত্রের জায়গা এবং আপনি কতটা সময় দিতে পারবেন—এসব মিলিয়ে সবজি, ফল, ফুল ও ভেষজ গাছ বেছে নিন।</p></header>
 <section className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-7"><p className="text-xs font-black tracking-wider text-emerald-800">QUICK ANSWER</p><h2 className="mt-2 text-xl font-black text-emerald-950">শুরুতে কোন গাছ নেবেন?</h2><p className="mt-2 text-sm leading-7 text-slate-700">নতুনদের জন্য মরিচ, গাঁদা, তুলসী ও মৌসুম উপযোগী শাক ভালো starter choice হতে পারে। বেশি রোদ পাওয়া জায়গায় টমেটো, বেগুন বা ঢেঁড়স; আর বড়, নিরাপদ ও উপযুক্ত পাত্র থাকলে লেবু বা বামন পেয়ারা বিবেচনা করুন। এগুলো সার্বজনীন নিশ্চয়তা নয়—স্থানীয় জাত, মৌসুম ও microclimate অনুযায়ী ফল বদলায়।</p></section>
 <section className="mt-8"><h2 className="text-2xl font-black text-emerald-950 sm:text-3xl">ক্যাটাগরি অনুযায়ী গাছ বাছাই</h2><div className="mt-4 space-y-5">{groups.map(g=><section key={g.title} className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7"><h3 className="text-xl font-extrabold text-emerald-950">{g.title}</h3><div className="mt-3 divide-y divide-emerald-100">{g.plants.map(p=><div key={p[0]} className="py-3"><h4 className="font-bold text-slate-900">{p[0]}</h4><p className="mt-1 text-sm leading-7 text-slate-600">{p[1]}</p></div>)}</div></section>)}</div></section>
 <section className="mt-8 rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7"><h2 className="text-2xl font-black text-emerald-950">গাছ কেনার আগে ৭-পয়েন্ট checklist</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-700"><li>দিনের বিভিন্ন সময়ে ছাদের রোদ কতক্ষণ ও কোন দিক থেকে আসে নোট করুন।</li><li>ছাদে বাতাসের গতি ও ঝড়ের সময় গাছের নিরাপদ অবস্থান ভাবুন।</li><li>প্রজাতির mature size ও শিকড়ের জায়গা বুঝে পাত্র নির্বাচন করুন।</li><li>প্রতিটি টবে drainage hole এবং পানি বের হওয়ার পথ রাখুন।</li><li>একই রকম পানি ও আলো চায় এমন গাছ একসঙ্গে রাখুন।</li><li>স্থানীয় মৌসুমের সঙ্গে মানানসই seed বা healthy seedling নিন।</li><li>শুরুতে অল্প কয়েকটি গাছ নিন; যত্নের অভ্যাস হলে সংখ্যা বাড়ান।</li></ol></section>
 <section className="mt-8 rounded-2xl border border-sky-200 bg-sky-50 p-5"><h2 className="text-xl font-black text-sky-950">বাংলাদেশের মৌসুমে বিশেষ খেয়াল</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-sky-950"><li><strong>গরম ও শুষ্ক সময়:</strong> ছোট টব দ্রুত শুকাতে পারে; সকালে মাটির আর্দ্রতা দেখুন, প্রয়োজনে দুপুরের তীব্র রোদ থেকে সংবেদনশীল গাছ সরান।</li><li><strong>বর্ষা:</strong> টবের নিচে পানি জমতে দেবেন না; ঝড়ো হাওয়া ও অতিরিক্ত বৃষ্টির ছিটা থেকে গাছকে নিরাপদ রাখুন।</li><li><strong>শীত:</strong> ধনেপাতা ও কিছু শাকের মতো cool-season crop চেষ্টা করতে পারেন; বীজের packet বা স্থানীয় নার্সারির মৌসুমি পরামর্শ দেখুন।</li></ul></section>
 <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="text-xl font-black text-amber-950">ছাদের নিরাপত্তা আগে</h2><p className="mt-2 text-sm leading-7 text-amber-950">ভেজা মাটি, পানি ও গাছসহ planter-এর ওজন অনেক বেড়ে যায়। ছাদের load capacity, waterproofing বা স্থায়ী drainage নিয়ে অনুমান করবেন না। বড় টব, raised bed বা পানির tank বসানোর আগে building management এবং qualified structural professional-এর পরামর্শ নিন। parapet-এর কিনারায় টব রাখবেন না; ঝড়ে পড়ে যেতে পারে এমন পাত্র secure করুন।</p></section>
 <section className="mt-8 rounded-2xl border border-emerald-100 bg-white p-5 sm:p-7"><h2 className="text-2xl font-black text-emerald-950">সাধারণ প্রশ্ন (FAQ)</h2><div className="mt-4 divide-y divide-emerald-100">{faqs.map(f=><details key={f.q} className="py-4"><summary className="min-h-11 cursor-pointer font-bold">{f.q}</summary><p className="pt-3 text-sm leading-7 text-slate-600">{f.a}</p></details>)}</div></section>
 <section className="mt-8 rounded-2xl bg-emerald-950 p-5 text-white sm:p-7"><h2 className="text-2xl font-black">পরের ধাপ</h2><div className="mt-4 flex flex-wrap gap-3"><Link href="/green-living/rooftop-gardening-during-monsoon" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold">বর্ষায় ছাদবাগানের যত্ন</Link><Link href="/green-living/rooftop-gardening-bangladesh" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold">ছাদবাগান শুরু করার গাইড</Link><Link href="/green-living/how-often-to-water-plants-bangladesh" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold">পানি দেওয়ার নিয়ম</Link><Link href="/green-living" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-emerald-950">Green Living hub</Link><Link href="/plant-market" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold">Plant Market</Link></div></section>
 <footer className="mt-8 border-t border-emerald-100 pt-5 text-sm text-slate-600"><Link href="/green-living" className="font-bold text-emerald-800 hover:underline">← Green Living-এ ফিরে যান</Link></footer>
 </article></main>;
}
