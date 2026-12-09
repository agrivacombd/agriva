"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { hasMarketingConsent } from "@/lib/meta-pixel";

declare global {
  interface Window {
    FB?: {
      init: (options: { appId: string; cookie: boolean; xfbml: boolean; version: string }) => void;
      AppEvents: { logPageView: () => void };
    };
  }
}

const SDK_VERSION = "v27.0";

/** Loads Meta's JavaScript SDK only after explicit marketing consent. */
export default function FacebookJavaScriptSdkClient({ appId }: { appId: string }) {
  const [allowed, setAllowed] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const syncConsent = () => setAllowed(hasMarketingConsent());
    syncConsent();
    window.addEventListener("storage", syncConsent);
    window.addEventListener("agriva:consent-changed", syncConsent);
    return () => {
      window.removeEventListener("storage", syncConsent);
      window.removeEventListener("agriva:consent-changed", syncConsent);
    };
  }, []);

  if (!allowed || initialized) return null;

  return (
    <Script
      id="agriva-facebook-jssdk"
      src="https://connect.facebook.net/en_US/sdk.js"
      strategy="afterInteractive"
      onReady={() => {
        if (initialized || !hasMarketingConsent() || !window.FB) return;
        window.FB.init({
          appId,
          cookie: true,
          xfbml: true,
          version: SDK_VERSION,
        });
        // This is the SDK's App Events page view, not a Meta Pixel PageView.
        // It is emitted once after marketing consent; Meta Pixel routing stays
        // owned by the existing privacy-gated MetaPixel component.
        window.FB.AppEvents.logPageView();
        setInitialized(true);
      }}
    />
  );
}
