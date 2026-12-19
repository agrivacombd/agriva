import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import FarmerOrders from "@/components/dashboard/FarmerOrders";

export const metadata: Metadata = {
  title: "কৃষকের অর্ডার | AGRIVA",
  description: "আপনার খামারের জন্য আসা মার্কেটপ্লেস অর্ডার দেখুন ও পরিচালনা করুন।",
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
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="text-sm font-bold tracking-wide text-[#b58b28]">AGRIVA · কৃষক ড্যাশবোর্ড</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">আমার অর্ডার পরিচালনা</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#647468] sm:text-base">আপনার খামারের জন্য আসা অর্ডার দেখুন। পণ্য পাঠানো বা ডেলিভারি সম্পন্ন হলে সংশ্লিষ্ট অবস্থা আপডেট করুন।</p>
        <FarmerOrders />
      </section>
    </main>
  );
}
