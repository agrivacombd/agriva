import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkModuleAccess } from "@/lib/authz/module-access";
import PlantSellerPublicProfileForm from "@/components/plant-market/PlantSellerPublicProfileForm";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";

export const metadata: Metadata = {
  title: "Public Seller Profile Settings | AGRIVA Plant Market",
  robots: { index: false, follow: false },
};

export default async function PlantSellerPublicProfileSettingsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/plant-seller/profile");

  const [access, { data: gardener, error: gardenerError }] = await Promise.all([
    checkModuleAccess("plant_market", "update", { type: "global" }),
    supabase.from("gardener_profiles").select("user_id")
      .eq("user_id", user.id).eq("verification_status", "verified").maybeSingle(),
  ]);
  if (gardenerError) throw new Error("Seller verification could not be checked.");
  if (!access.allowed || !gardener) redirect("/account/verification?module=plant_market");

  const { data: profile, error } = await supabase.from("plant_market_seller_public_profiles")
    .select("display_name,bio").eq("seller_id", user.id).maybeSingle();
  if (error) throw new Error("Public seller profile could not be loaded.");

  return (
    <main className="min-h-screen bg-[#f5f8f1] px-4 py-8 pb-28 text-[#17351f] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/plant-seller/products" className="font-bold text-emerald-800 underline">← Seller Centre</Link>
        <header className="mt-5 rounded-3xl bg-[#123b27] p-6 text-white sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-100">AGRIVA Plant Market</p>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl">আপনার Public Seller Profile</h1>
          <p className="mt-2 text-sm leading-7 text-emerald-50">ক্রেতারা আপনার প্রকাশ্য নাম ও সংক্ষিপ্ত পরিচিতি দেখতে পারবেন। ব্যক্তিগত তথ্য প্রকাশ করা হবে না।</p>
        </header>
        <PlantSellerPublicProfileForm initialName={profile?.display_name || ""} initialBio={profile?.bio || ""} />
      </div>
      <PlantMarketMobileNav />
    </main>
  );
}
