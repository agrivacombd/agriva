import type { Metadata } from "next";
import FrameCategoryLanding, { type FrameLandingConfig } from "@/components/creative-studio/FrameCategoryLanding";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const config: FrameLandingConfig = {
  slug: "plant-photo-frame",
  title: "Free Plant & Gardening Photo Frame Maker | AGRIVA",
  description: "Plant Photo Frame ও Gardening Photo Frame দিয়ে নিজের গাছ, বাগান ও ছাদবাগানের ছবি সাজান। AGRIVA-তে বিনামূল্যে তৈরি ও ডাউনলোড করুন।",
  h1: "Plant & Gardening Photo Frame – বাগানের ছবিতে সবুজ পরিচয়",
  intro: "গাছের যত্ন, ছাদবাগান, নার্সারি কিংবা ছোট্ট সবুজ কোণ—প্রতিটি বাগানের পেছনে থাকে ভালোবাসা ও সময়। AGRIVA Plant Photo Frame দিয়ে আপনার গাছ ও বাগানের মুহূর্তকে সুন্দরভাবে সাজিয়ে শেয়ার করুন।",
  audience: "Plant lover, বাগানপ্রেমী ও নার্সারি মালিকদের জন্য ফ্রেম",
  useCases: [],
  templates: [{"name":"Plant Lover","bangla":"গাছ আমার ভালোবাসা","note":"প্রিয় গাছ বা নতুন চারার ছবি দিয়ে ভালোবাসা প্রকাশ করুন।","detailSlug":"plant-lover-frame"},{"name":"My Green Garden","bangla":"সবুজে সাজাই জীবন","note":"বাড়ির বাগান ও সবুজ পরিবেশের ছবি সাজান।","detailSlug":"my-green-garden-frame"},{"name":"My Rooftop Garden","bangla":"ছাদবাগানে সবুজের ছোঁয়া","note":"ছাদে ফল, সবজি ও শোভাবর্ধক গাছের ছবি তুলে ধরুন।"},{"name":"Nature Lover","bangla":"প্রকৃতির সঙ্গে আমার বন্ধন","note":"প্রকৃতি ও গাছের প্রতি আপনার টান প্রকাশ করুন।"}],
  faqs: [{"q":"Plant Photo Frame-এ কী ধরনের ছবি ব্যবহার করা যায়?","a":"নিজের গাছ, চারা, ফুল, সবজি, ছাদবাগান বা নার্সারির JPG, PNG অথবা WEBP ছবি ব্যবহার করতে পারবেন।"},{"q":"ছাদবাগানের জন্য আলাদা ফ্রেম আছে?","a":"হ্যাঁ। My Rooftop Garden ফ্রেমটি ছাদবাগানের ছবি ও পরিচয়ের জন্য তৈরি।"},{"q":"নার্সারি মালিকরা কোন ফ্রেম ব্যবহার করবেন?","a":"Plant Lover, My Green Garden বা Nursery Owner পরিচয়ভিত্তিক ফ্রেম ব্যবহার করতে পারেন।"}],
  keywords: ["Free Plant & Gardening Photo Frame Maker | AGRIVA","free photo frame maker","AGRIVA","কৃষি ফটো ফ্রেম"],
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
  featuredFrameId: "plant-lover",
};

export default function CategoryPage() {
  return <FrameCategoryLanding config={config} />;
}
