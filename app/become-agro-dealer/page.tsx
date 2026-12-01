import type { Metadata } from "next";
import SellerIntentLandingPage from "@/components/seo/SellerIntentLandingPage";
import { getSellerIntentMetadata } from "@/lib/seo/seller-intent-pages";

export const metadata: Metadata = getSellerIntentMetadata("become-agro-dealer") as Metadata;

export default function Page() {
  return <SellerIntentLandingPage slug="become-agro-dealer" />;
}
