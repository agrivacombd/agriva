"use client";

import { useEffect } from "react";
import { hasMarketingConsent, trackMetaEvent } from "@/lib/meta-pixel";

type Props = {
  productId: string;
  price: number;
};

/**
 * Reports product detail views only after marketing consent and Pixel readiness.
 * The listener also handles consent granted after the product page has mounted.
 */
export default function MetaProductView({ productId, price }: Props) {
  useEffect(() => {
    let sent = false;
    const sendView = () => {
      if (sent || !hasMarketingConsent() || typeof window.fbq !== "function") return;
      trackMetaEvent(
        "ViewContent",
        {
          currency: "BDT",
          ...(Number.isFinite(price) && price >= 0 ? { value: price } : {}),
          content_type: "product",
          content_ids: [productId],
        },
      );
      sent = true;
    };

    sendView();
    window.addEventListener("agriva:consent-changed", sendView);
    window.addEventListener("agriva:meta-pixel-ready", sendView);
    window.addEventListener("storage", sendView);
    return () => {
      window.removeEventListener("agriva:consent-changed", sendView);
      window.removeEventListener("agriva:meta-pixel-ready", sendView);
      window.removeEventListener("storage", sendView);
    };
  }, [productId, price]);

  return null;
}
