import type { Metadata } from "next";
import FrameCategoryLanding, { type FrameLandingConfig } from "@/components/creative-studio/FrameCategoryLanding";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const config: FrameLandingConfig = {
  slug: "farmer-photo-frame",
  title: "Free Farmer Photo Frame Maker | AGRIVA",
  description: "কৃষকের ছবি দিয়ে তৈরি করুন AGRIVA Farmer Photo Frame। Proud Farmer, Smart Farmer ও কৃষি পরিচয়ের ফ্রেম বেছে নিয়ে বিনামূল্যে ডাউনলোড করুন।",
  h1: "Farmer Photo Frame – কৃষি পরিচয়ের ফ্রেম তৈরি করুন",
  intro: "কৃষক পরিচয় শুধু একটি পেশা নয়—এটি পরিশ্রম, খাদ্য উৎপাদন ও মাটির সঙ্গে সম্পর্কের গল্প। AGRIVA Farmer Photo Frame দিয়ে নিজের ছবি, খেতের ছবি বা কৃষিকাজের মুহূর্তকে গর্বের সঙ্গে তুলে ধরুন।",
  audience: "কৃষক, আধুনিক কৃষক ও কৃষি পরিবারের জন্য ফ্রেম",
  useCases: [],
  templates: [{"name":"Proud Farmer","bangla":"আমি গর্বিত, আমি কৃষক","note":"নিজের কৃষক পরিচয় ও কৃষির প্রতি গর্ব প্রকাশ করুন।","detailSlug":"proud-farmer-frame"},{"name":"My Agriculture Identity","bangla":"কৃষিই আমার পরিচয়","note":"কৃষির সঙ্গে আপনার সম্পর্ককে ছবিতে তুলে ধরুন।"},{"name":"Smart Farmer","bangla":"আধুনিক কৃষক, সমৃদ্ধ বাংলাদেশ","note":"আধুনিক চাষাবাদ ও প্রযুক্তিনির্ভর কৃষির পরিচয় দিন।"},{"name":"Farmer of the Future","bangla":"আগামীর কৃষি, আগামীর সম্ভাবনা","note":"নতুন প্রজন্মের কৃষি ভাবনা ও স্বপ্ন প্রকাশ করুন।"}],
  faqs: [{"q":"AGRIVA Farmer Photo Frame কি ফ্রি?","a":"হ্যাঁ। অনলাইনে ফ্রেম বেছে নিয়ে নিজের ছবি সাজিয়ে PNG বা JPG হিসেবে ডাউনলোড করা যায়।"},{"q":"কৃষক প্রোফাইল ছবির জন্য কোন ফ্রেম আছে?","a":"Proud Farmer, My Agriculture Identity, Smart Farmer ও Farmer of the Future ফ্রেম রয়েছে।"},{"q":"নিজের নাম ও এলাকার নাম যোগ করা যাবে?","a":"হ্যাঁ। নাম, জেলা, উপজেলা, পেশা বা পরিচয় এবং ছোট বার্তা ঐচ্ছিকভাবে যোগ করতে পারবেন।"}],
  keywords: ["Free Farmer Photo Frame Maker | AGRIVA","free photo frame maker","AGRIVA","কৃষি ফটো ফ্রেম"],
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
  featuredFrameId: "proud-farmer",
};

export default function CategoryPage() {
  return <FrameCategoryLanding config={config} />;
}
