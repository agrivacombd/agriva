"use client";

import { useEffect } from "react";
import { trackProductRankEvents, type ProductRankMarket } from "@/lib/marketplace/product-rank-tracking";
import { recordInterest } from "@/lib/marketplace/personalization";
import { trackAnalyticsEvent } from "@/lib/analytics";

// A product detail view is an intentional click-through, including visits
// from search or external links. Duplicates are ignored by the database.
export default function ProductClickTracker({ market, productId, productName, price, categoryName, categorySlug, subcategorySlug }: {
  market: ProductRankMarket; productId: string; productName?: string; price?: number | null; categoryName?: string | null; categorySlug?: string | null; subcategorySlug?: string | null;
}) {
  useEffect(() => {
    trackProductRankEvents(market, "click", [productId]);
    if (market !== "marketplace") return;
    recordInterest({ id: productId, category_slug: categorySlug, subcategory_slug: subcategorySlug }, "view");

    const sendViewItem = () => {
      if (!productName) return;
      trackAnalyticsEvent("view_item", {
        currency: "BDT",
        ...(typeof price === "number" && Number.isFinite(price) ? { value: price } : {}),
        items: [{
          item_id: productId,
          ...(productName ? { item_name: productName } : {}),
          ...(typeof price === "number" && Number.isFinite(price) ? { price } : {}),
          quantity: 1,
          ...(categoryName ? { item_category: categoryName } : {}),
        }],
      });
    };

    // The product page can hydrate before the consent-gated GA script is ready.
    // Wait for its ready signal so a valid first view is not silently dropped.
    if (typeof window.gtag === "function") {
      sendViewItem();
      return;
    }
    window.addEventListener("agriva:analytics-ready", sendViewItem, { once: true });
    return () => window.removeEventListener("agriva:analytics-ready", sendViewItem);
  }, [market, productId, productName, price, categoryName, categorySlug, subcategorySlug]);
  return null;
}
