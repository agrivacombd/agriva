import type { Metadata } from "next";
import SellerIntentLandingPage from "@/components/seo/SellerIntentLandingPage";
import { getSellerIntentMetadata } from "@/lib/seo/seller-intent-pages";

export const metadata: Metadata = getSellerIntentMetadata("sell-agricultural-products") as Metadata;

export default function Page() {
  return <SellerIntentLandingPage slug="sell-agricultural-products" />;
}
