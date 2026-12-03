import type { Metadata } from "next";
import FrameCategoryLanding, { type FrameLandingConfig } from "@/components/creative-studio/FrameCategoryLanding";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const config: FrameLandingConfig = {
  slug: "harvest-photo-frame",
  title: "Free Harvest Photo Frame Maker | AGRIVA",
  description: "My First Harvest, My Harvest Story ও Proud Harvest ফ্রেমে ফসলের ছবি সাজান। AGRIVA Harvest Photo Frame Maker বিনামূল্যে ব্যবহার করুন।",
  h1: "Harvest Photo Frame – ফসলের ছবি ও অর্জন শেয়ার করুন",
  intro: "বীজ বোনা থেকে ফসল ঘরে তোলা—প্রতিটি মৌসুমে থাকে পরিশ্রম, অপেক্ষা ও অর্জনের গল্প। AGRIVA Harvest Photo Frame দিয়ে নিজের প্রথম ফসল, ভালো ফলন বা জমির স্মরণীয় মুহূর্তকে ছবিতে ধরে রাখুন।",
  audience: "ফসল উৎপাদনকারী ও Harvest story শেয়ারকারীদের জন্য ফ্রেম",
  useCases: [],
  templates: [{"name":"My First Harvest","bangla":"আমার পরিশ্রমের ফসল","note":"প্রথম ফসল বা প্রথম সফল মৌসুমের আনন্দ তুলে ধরুন।","detailSlug":"my-first-harvest-frame"},{"name":"My Harvest Story","bangla":"আমার জমি, আমার অর্জন","note":"নিজের জমি, উৎপাদন ও কৃষিকাজের গল্প শেয়ার করুন।"},{"name":"Proud Harvest","bangla":"ফসলের হাসি, কৃষকের গর্ব","note":"ফসল ঘরে তোলার মুহূর্ত ও কৃষকের গর্ব প্রকাশ করুন।"}],
  faqs: [{"q":"কোন ফসলের ছবি ব্যবহার করা যাবে?","a":"ধান, সবজি, ফল, শস্য বা আপনার উৎপাদিত অন্য ফসলের নিজের তোলা ছবি ব্যবহার করতে পারবেন।"},{"q":"Harvest Photo Frame কি Facebook পোস্টে ব্যবহার করা যাবে?","a":"হ্যাঁ। তৈরি ছবি ডাউনলোড করে Facebook পোস্ট, প্রোফাইল বা অন্যান্য সমর্থিত প্ল্যাটফর্মে নিজে শেয়ার করুন।"},{"q":"ছবি কি AGRIVA-তে জমা হয়?","a":"এডিটর ছবিটি ব্রাউজারেই প্রসেস করে; ব্যবহারকারী নিজে কোথাও শেয়ার বা জমা না দিলে এটি প্রকাশিত হয় না।"}],
  keywords: ["Free Harvest Photo Frame Maker | AGRIVA","free photo frame maker","AGRIVA","কৃষি ফটো ফ্রেম"],
  featuredFrameId: "first-harvest",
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
