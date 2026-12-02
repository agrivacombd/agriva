import type { Metadata } from "next";
import FrameCategoryLanding from "@/components/creative-studio/FrameCategoryLanding";
import { entrepreneurConfig } from "@/components/creative-studio/extended-category-configs";
const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
export const metadata: Metadata = { title: { absolute: entrepreneurConfig.title }, description: entrepreneurConfig.description, keywords: entrepreneurConfig.keywords, alternates: { canonical: `${site}/${entrepreneurConfig.slug}` }, openGraph: { type: "website", url: `${site}/${entrepreneurConfig.slug}`, title: entrepreneurConfig.title, description: entrepreneurConfig.description, siteName: "AGRIVA", locale: "bn_BD", images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: entrepreneurConfig.title }] }, twitter: { card: "summary_large_image", title: entrepreneurConfig.title, description: entrepreneurConfig.description } };
export default function AgriEntrepreneurPhotoFramePage() { return <FrameCategoryLanding config={entrepreneurConfig} />; }
