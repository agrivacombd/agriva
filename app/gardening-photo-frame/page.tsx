import type { Metadata } from "next";
import FrameCategoryLanding from "@/components/creative-studio/FrameCategoryLanding";
import { gardeningConfig } from "@/components/creative-studio/extended-category-configs";
const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
export const metadata: Metadata = { title: { absolute: gardeningConfig.title }, description: gardeningConfig.description, keywords: gardeningConfig.keywords, alternates: { canonical: `${site}/${gardeningConfig.slug}` }, openGraph: { type: "website", url: `${site}/${gardeningConfig.slug}`, title: gardeningConfig.title, description: gardeningConfig.description, siteName: "AGRIVA", locale: "bn_BD", images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: gardeningConfig.title }] }, twitter: { card: "summary_large_image", title: gardeningConfig.title, description: gardeningConfig.description } };
export default function GardeningPhotoFramePage() { return <FrameCategoryLanding config={gardeningConfig} />; }
