import type { Metadata } from "next";
import CreativeStudioClient from "@/components/creative-studio/CreativeStudioClient";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "AGRIVA Creative Studio – Free Agriculture Photo Frame Maker",
  description: "Create beautiful agriculture photo frames for Facebook using your own farming, crop, plant and gardening photos. Free AGRIVA Creative Studio. Design, download and share!",
  alternates: { canonical: "/creative-studio" },
  openGraph: {
    type: "website",
    url: `${siteUrl}/creative-studio`,
    title: "AGRIVA Creative Studio – Free Agriculture Photo Frame Maker",
    description: "Create beautiful agriculture photo frames with your own farming, crop, plant and gardening photos. Free, easy and mobile-friendly.",
    siteName: "AGRIVA",
    locale: "bn_BD",
  },
  twitter: {
    card: "summary_large_image",
    title: "AGRIVA Creative Studio – Free Agriculture Photo Frame Maker",
    description: "Create, download and share free AGRIVA-branded agriculture photo frames.",
  },
};

const softwareJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "AGRIVA Creative Studio",
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Web browser",
  isAccessibleForFree: true,
  url: `${siteUrl}/creative-studio`,
  description: "A free browser-based agriculture photo frame maker for farmers, nursery owners, gardeners and agricultural entrepreneurs.",
  publisher: { "@type": "Organization", name: "AGRIVA", url: siteUrl },
};

export default function CreativeStudioPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd).replace(/</g, "\\u003c") }} />
      <CreativeStudioClient />
    </>
  );
}
