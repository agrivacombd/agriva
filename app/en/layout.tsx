import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "AGRIVA | Digital Agriculture Platform",
    template: "%s | AGRIVA",
  },
  description:
    "Explore AGRIVA's digital agriculture tools, crop planning resources and practical services for growers, students and agricultural professionals.",
  openGraph: {
    type: "website",
    siteName: "AGRIVA",
    locale: "en_US",
    title: "AGRIVA | Digital Agriculture Platform",
    description:
      "Practical agriculture calculators, crop planning resources and digital services for growers and agricultural professionals.",
    images: [{
      url: "/branding/agriva-brand-social-share-1200x630.png",
      width: 1200,
      height: 630,
      alt: "AGRIVA — Digital Agriculture Platform",
    }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AGRIVA | Digital Agriculture Platform",
    description:
      "Explore AGRIVA's agriculture tools, crop planning resources and practical digital services for growers and agricultural professionals.",
    images: ["/branding/agriva-brand-social-share-1200x630.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export default function EnglishLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
