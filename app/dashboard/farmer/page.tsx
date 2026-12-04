import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import FarmerDashboard from "@/components/dashboard/FarmerDashboard";

export const metadata: Metadata = {
  title: "Farmer Dashboard | AGRIVA",
  description: "Manage your AGRIVA farm, products, orders and farm diary from one dashboard.",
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
      <section className="mx-auto max-w-7xl px-6 py-10">
        <p className="text-sm font-bold uppercase tracking-[.18em] text-[#b58b28]">AGRIVA Farmer</p>
        <h1 className="mt-2 text-4xl font-black">Farmer Dashboard</h1>
        <p className="mt-3 max-w-3xl text-[#647468]">Manage your farm records, marketplace products, reseller commission and orders in one place.</p>
        <FarmerDashboard />
      </section>
    </main>
  );
}
