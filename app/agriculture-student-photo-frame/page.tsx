import type { Metadata } from "next";
import FrameCategoryLanding from "@/components/creative-studio/FrameCategoryLanding";
import { studentConfig } from "@/components/creative-studio/extended-category-configs";
const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
export const metadata: Metadata = { title: { absolute: studentConfig.title }, description: studentConfig.description, keywords: studentConfig.keywords, alternates: { canonical: `${site}/${studentConfig.slug}` }, openGraph: { type: "website", url: `${site}/${studentConfig.slug}`, title: studentConfig.title, description: studentConfig.description, siteName: "AGRIVA", locale: "bn_BD", images: [{ url: `${site}/branding/agriva-brand-social-share-1200x630.png`, width: 1200, height: 630, alt: studentConfig.title }] }, twitter: { card: "summary_large_image", title: studentConfig.title, description: studentConfig.description } };
export default function AgricultureStudentPhotoFramePage() { return <FrameCategoryLanding config={studentConfig} />; }
