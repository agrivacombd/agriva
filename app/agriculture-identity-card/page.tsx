import type { Metadata } from "next";
import FrameCategoryLanding, { type FrameLandingConfig } from "@/components/creative-studio/FrameCategoryLanding";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const config: FrameLandingConfig = {
  slug: "agriculture-identity-card",
  title: "Agriculture Identity Card Maker | AGRIVA",
  description: "কৃষি উদ্যোক্তা, নার্সারি মালিক, কৃষি শিক্ষার্থী ও Agri Creator পরিচয়ে AGRIVA Agriculture Identity Card ও photo frame তৈরি করুন।",
  h1: "Agriculture Identity Card – নিজের কৃষি পরিচয় তুলে ধরুন",
  intro: "কৃষি উদ্যোক্তা, নার্সারি মালিক, কৃষি শিক্ষার্থী বা কৃষি বিষয়ক কনটেন্ট নির্মাতা—আপনার পরিচয় ও কাজের গল্প নিজের ছবির সঙ্গে তুলে ধরুন। AGRIVA Creative Studio-তে পরিচয়ভিত্তিক ফ্রেম বেছে নিয়ে ঐচ্ছিক নাম, জেলা, উপজেলা ও পেশা যোগ করতে পারবেন।",
  audience: "কৃষি উদ্যোক্তা, শিক্ষার্থী ও কৃষি কমিউনিটির পরিচয়ভিত্তিক ফ্রেম",
  useCases: [],
  templates: [{"name":"Agri Entrepreneur","bangla":"কৃষিই আমার উদ্যোগ","note":"কৃষিভিত্তিক ব্যবসা ও উদ্যোগের পরিচয় দিন।"},{"name":"My Agriculture Business","bangla":"কৃষিতে গড়ি ভবিষ্যৎ","note":"নিজের কৃষি ব্যবসা ও সেবার গল্প তুলে ধরুন।"},{"name":"Nursery Owner","bangla":"সবুজের স্বপ্ন বিক্রি করি","note":"নার্সারি ও চারা উৎপাদনের পরিচয় শেয়ার করুন।"},{"name":"Future Agriculturist","bangla":"আমি আগামীর কৃষিবিদ","note":"কৃষিশিক্ষা ও ভবিষ্যৎ পেশাগত পরিচয় প্রকাশ করুন।"},{"name":"Agriculture Student","bangla":"শিখছি, জানছি, এগিয়ে যাচ্ছি","note":"কৃষি বিষয়ে পড়াশোনা ও শেখার যাত্রা তুলে ধরুন।"},{"name":"Agri Creator","bangla":"কৃষির গল্প ছড়িয়ে দিই","note":"কৃষি বিষয়ক ছবি ও গল্পের নির্মাতা হিসেবে পরিচয় দিন।"},{"name":"Smart Agriculture","bangla":"প্রযুক্তির ছোঁয়ায় আধুনিক কৃষি","note":"কৃষিতে প্রযুক্তি ও উদ্ভাবনের আগ্রহ তুলে ধরুন।"}],
  faqs: [{"q":"Agriculture Identity Card কি সরকারি বা পেশাগত সনদ?","a":"না। এটি ব্যক্তিগত ছবি ও পরিচয় সাজানোর একটি creative frame; কোনো সরকারি পরিচয়পত্র, লাইসেন্স বা পেশাগত সনদ নয়।"},{"q":"কোন কোন পরিচয়ের ফ্রেম আছে?","a":"Agri Entrepreneur, My Agriculture Business, Nursery Owner, Future Agriculturist, Agriculture Student, Agri Creator ও Smart Agriculture ফ্রেম রয়েছে।"},{"q":"নিজের তথ্য যোগ করা বাধ্যতামূলক?","a":"না। নাম, জেলা, উপজেলা, পেশা বা ছোট বার্তা সবই ঐচ্ছিক।"}],
  keywords: ["Agriculture Identity Card Maker | AGRIVA","free photo frame maker","AGRIVA","কৃষি ফটো ফ্রেম"],
  featuredFrameId: "agri-entrepreneur",
};

export const metadata: Metadata = {
  title: { absolute: config.title },
  description: config.description,
  keywords: config.keywords,
  alternates: { canonical: `${site}/${config.slug}` },
  openGraph: {
    type: "website",
    url: `${site}/${config.slug}`,
    title: config.title,
    description: config.description,
    siteName: "AGRIVA",
    locale: "bn_BD",
    images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: config.title }],
  },
  twitter: { card: "summary_large_image", title: config.title, description: config.description, images: [`${site}/branding/agriva-brand-social-share-1200x630.png`] },
};

export default function CategoryPage() {
  return <FrameCategoryLanding config={config} />;
}
