import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import FarmerOrders from "@/components/dashboard/FarmerOrders";

export const metadata: Metadata = {
  title: "Farmer Orders | AGRIVA",
  description: "Review and manage AGRIVA marketplace orders assigned to your farm.",
  robots: { index: false, follow: false },
};

export default async function FarmerOrdersPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard%2Ffarmer%2Forders");

  const [{ data: profile, error: profileError }, { data: memberships, error: membershipError }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("user_role_memberships").select("role").eq("user_id", user.id),
  ]);
  if (profileError || membershipError) redirect("/dashboard?notice=role_unavailable");
  const hasFarmerRole = profile?.role === "farmer" || (memberships ?? []).some((membership) => membership.role === "farmer");
  if (!hasFarmerRole) redirect("/dashboard");

  return (
    <main className="min-h-screen bg-[#f5f7f2] text-[#17351f]">
      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm font-bold uppercase tracking-[.18em] text-[#b58b28]">AGRIVA Farmer</p>
        <h1 className="mt-3 text-4xl font-black">Order Management</h1>
        <p className="mt-3 text-[#647468]">Review incoming orders assigned to your farmer account and move them through the fulfillment workflow.</p>
        <FarmerOrders />
      </section>
    </main>
  );
}
