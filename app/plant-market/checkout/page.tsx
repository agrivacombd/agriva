import Link from "next/link";
import PlantMarketCheckoutClient from "@/components/plant-market/PlantMarketCheckoutClient";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import PlantMarketHeader from "@/components/plant-market/PlantMarketHeader";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Plant Market অর্ডার সম্পন্ন | AGRIVA", robots: { index: false, follow: false } };

export default async function PlantMarketCheckoutPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: settings, error: settingsError } = await supabase.rpc("get_public_site_settings");
  const codEnabled = !settingsError && (settings ?? []).some((item: { key: string; value: string }) => item.key === "cod_enabled" && item.value === "true");

  return (
    <main id="main-content" className="plant-market-theme min-h-screen bg-[#f6f8f5] pb-28 pt-0 text-[#173629]">
      <PlantMarketHeader />
      <div className="mx-auto mt-6 max-w-6xl px-4 sm:px-6 lg:px-8 sm:mt-8">
        <Link href="/plant-market/cart" className="font-semibold text-[#0b6b4f] underline underline-offset-4">← Plant Market Cart</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#173629] sm:text-4xl">অর্ডার সম্পন্ন করুন</h1>
        {!user ? (
          <section className="mt-5 rounded-2xl border border-[#e7e2d5] bg-[#fffefa] p-6">
            <p className="text-sm text-slate-600">Checkout চালিয়ে যেতে আগে লগইন করুন। আপনার Plant Market cart অ্যাকাউন্টে সংরক্ষিত থাকবে।</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={"/login?next=" + encodeURIComponent("/plant-market/checkout")} className="rounded-full bg-[#0b6b4f] px-5 py-3 font-bold text-white transition hover:bg-[#064b39]">লগইন করুন</Link>
              <Link href={"/signup?next=" + encodeURIComponent("/plant-market/checkout")} className="rounded-full border border-[#cbd8cb] px-5 py-3 font-bold text-[#315d43] transition hover:bg-[#eef3eb]">অ্যাকাউন্ট তৈরি করুন</Link>
            </div>
          </section>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-600">নিজস্ব Cash on Delivery checkout · এক checkout-এ একাধিক seller থাকলে আলাদা seller order তৈরি হবে।</p>
            <div className="mt-6"><PlantMarketCheckoutClient codEnabled={codEnabled} /></div>
          </>
        )}
      </div>
      <PlantMarketMobileNav />
    </main>
  );
}
