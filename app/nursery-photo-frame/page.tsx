import type { Metadata } from "next";
import FrameCategoryLanding from "@/components/creative-studio/FrameCategoryLanding";
import { nurseryConfig } from "@/components/creative-studio/extended-category-configs";
const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
export const metadata: Metadata = { title: { absolute: nurseryConfig.title }, description: nurseryConfig.description, keywords: nurseryConfig.keywords, alternates: { canonical: `${site}/${nurseryConfig.slug}` }, openGraph: { type: "website", url: `${site}/${nurseryConfig.slug}`, title: nurseryConfig.title, description: nurseryConfig.description, siteName: "AGRIVA", locale: "bn_BD", images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: nurseryConfig.title }] }, twitter: { card: "summary_large_image", title: nurseryConfig.title, description: nurseryConfig.description } };
export default function NurseryPhotoFramePage() { return <FrameCategoryLanding config={nurseryConfig} />; }
