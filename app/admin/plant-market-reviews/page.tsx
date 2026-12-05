import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin/authz";
import { AdminPage as AdminPageLayout } from "@/components/admin/ui/AdminPrimitives";
import PlantMarketReviewModeration from "@/components/admin/PlantMarketReviewModeration";

export const metadata: Metadata = {
  title: "Plant Market Review Moderation | AGRIVA Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPlantMarketReviewsPage() {
  await requireAdminPage("reviews.moderate");
  return <AdminPageLayout className="min-h-screen bg-[#f5f8f1] px-4 py-8 text-[#17351f] sm:px-6">
    <div className="mx-auto max-w-7xl">
      <p className="text-xs font-black uppercase tracking-widest text-emerald-700">AGRIVA ADMIN · PLANT MARKET</p>
      <h1 className="mt-2 text-3xl font-black">Verified Buyer Review Moderation</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">ক্রেতাদের রিপোর্ট পর্যালোচনা করুন, প্রয়োজন হলে review hide বা restore করুন এবং প্রতিটি সিদ্ধান্তের audit history সংরক্ষণ করুন।</p>
      <PlantMarketReviewModeration />
    </div>
  </AdminPageLayout>;
}
