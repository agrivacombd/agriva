import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ResellerDashboard from "@/components/dashboard/ResellerDashboard";

export const metadata: Metadata = {
  title: "রিসেলার ড্যাশবোর্ড | AGRIVA",
  description: "কৃষকের পণ্য, রেফারেল লিংক ও কমিশনের হিসাব পরিচালনা করুন।",
  robots: { index: false, follow: false },
};

export default async function ResellerDashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard%2Freseller");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "reseller") redirect("/dashboard");

  return (
    <main className="min-h-screen bg-[#f5f7f2] text-[#17351f]">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-sm font-bold tracking-wide text-[#b58b28]">AGRIVA • রিসেলার সেবা</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">রিসেলার ড্যাশবোর্ড</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[#647468]">কৃষকের পণ্য খুঁজুন, রেফারেল লিংক তৈরি করুন এবং আপনার কমিশনের হিসাব দেখুন।</p>
        <ResellerDashboard />
      </section>
    </main>
  );
}
