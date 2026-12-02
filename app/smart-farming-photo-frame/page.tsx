import type { Metadata } from "next";
import FrameCategoryLanding from "@/components/creative-studio/FrameCategoryLanding";
import { smartFarmingConfig } from "@/components/creative-studio/extended-category-configs";
const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
export const metadata: Metadata = { title: { absolute: smartFarmingConfig.title }, description: smartFarmingConfig.description, keywords: smartFarmingConfig.keywords, alternates: { canonical: `${site}/${smartFarmingConfig.slug}` }, openGraph: { type: "website", url: `${site}/${smartFarmingConfig.slug}`, title: smartFarmingConfig.title, description: smartFarmingConfig.description, siteName: "AGRIVA", locale: "bn_BD", images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: smartFarmingConfig.title }] }, twitter: { card: "summary_large_image", title: smartFarmingConfig.title, description: smartFarmingConfig.description } };
export default function SmartFarmingPhotoFramePage() { return <FrameCategoryLanding config={smartFarmingConfig} />; }
