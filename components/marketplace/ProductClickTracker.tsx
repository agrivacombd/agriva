"use client";

import { useEffect } from "react";
import { trackProductRankEvents, type ProductRankMarket } from "@/lib/marketplace/product-rank-tracking";
import { recordInterest } from "@/lib/marketplace/personalization";
import { trackAnalyticsEvent } from "@/lib/analytics";

// A product detail view is an intentional click-through, including visits
// from search or external links. Duplicates are ignored by the database.
export default function ProductClickTracker({ market, productId, productName, price, categoryName, categorySlug, subcategorySlug }: {
  market: ProductRankMarket; productId: string; productName: string; price?: number | null; categoryName?: string | null; categorySlug?: string | null; subcategorySlug?: string | null;
}) {
  useEffect(() => {
    trackProductRankEvents(market, "click", [productId]);
    if (market === "marketplace") {
      recordInterest({ id: productId, category_slug: categorySlug, subcategory_slug: subcategorySlug }, "view");
      trackAnalyticsEvent("view_item", {
        currency: "BDT",
        ...(typeof price === "number" && Number.isFinite(price) ? { value: price } : {}),
        items: [{
          item_id: productId,
          item_name: productName,
          ...(typeof price === "number" && Number.isFinite(price) ? { price } : {}),
          quantity: 1,
          ...(categoryName ? { item_category: categoryName } : {}),
        }],
      });
    }
  }, [market, productId, productName, price, categoryName, categorySlug, subcategorySlug]);
  return null;
}
