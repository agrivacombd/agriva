import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "OAI-SearchBot",
        allow: ["/"],
        disallow: [
          "/admin/",
          "/dashboard/",
          "/seller/",
          "/plant-seller/",
          "/garden",
          "/api/",
          "/auth/",
          "/orders",
          "/farms",
        ],
      },
      {
        userAgent: "*",
        allow: [
          "/",
          "/blog",
          "/marketplace",
          "/sell-on-marketplace",
          "/sell-on-plant-market",
          "/krishi-bazar",
          "/plant-market",
          "/photo-frame-maker",
          "/farmer-photo-frame",
          "/plant-photo-frame",
          "/harvest-photo-frame",
          "/agriculture-identity-card",
          "/agriculture-calculators",
          "/fertilizer-calculator",
          "/seed-rate-calculator",
          "/farming-cost-profit-calculator",
          "/en",
          "/en/agriculture-calculators",
          "/en/fertilizer-calculator",
          "/en/seed-rate-calculator",
          "/en/farming-cost-profit-calculator",
          "/en/crop-calendar",
          "/en/soil-fertilizer",
          "/en/crop-choice",
          "/jobs",
          "/jobs/cv-builder",
          "/learn",
          "/learn/plant-science",
          "/articles",
          "/green-living",
          "/green-exchange",
          "/impact",
          "/weather",
          "/market-prices",
          "/crop-calendar",
          "/crop-choice",
          "/soil-fertilizer",
          "/sell-harvest",
          "/buyer-demands",
          "/transport",
          "/crop-disease",
        ],
        // Do not block Google from crawling routes that carry a noindex meta tag.
        // A blocked URL can remain indexed because Google cannot read its noindex directive.
        disallow: [
          "/admin/",
          "/seller/",
          "/plant-seller/",
          "/garden",
          "/api/",
          "/auth/",
          "/orders",
          "/farms",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
