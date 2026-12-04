import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import FarmerDashboard from "@/components/dashboard/FarmerDashboard";

export const metadata: Metadata = {
  title: "কৃষক ড্যাশবোর্ড | AGRIVA",
  description: "এক জায়গা থেকে আপনার খামার, পণ্য, অর্ডার ও খামারের ডায়েরি পরিচালনা করুন।",
  robots: { index: false, follow: false },
};

export default async function FarmerDashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard%2Ffarmer");
  const [{ data: profile, error: profileError }, { data: memberships, error: membershipError }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("user_role_memberships").select("role").eq("user_id", user.id),
  ]);
  if (profileError || membershipError) redirect("/dashboard?notice=role_unavailable");
  const hasFarmerRole = profile?.role === "farmer" || (memberships ?? []).some((membership) => membership.role === "farmer");
  if (!hasFarmerRole) redirect("/dashboard");

  return (
    <main className="min-h-screen bg-[#f5f7f2] text-[#17351f]">
      <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
        <p className="text-sm font-bold uppercase tracking-[.18em] text-[#b58b28]">AGRIVA · কৃষক</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">কৃষক ড্যাশবোর্ড</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[#647468] sm:text-base">আপনার খামারের তথ্য, Marketplace-এর পণ্য, অর্ডার ও খামারের ডায়েরি—সবকিছু এক জায়গা থেকে দেখুন ও পরিচালনা করুন।</p>
        <FarmerDashboard />
      </section>
    </main>
  );
}
