import Link from "next/link";
import PlantMarketCartClient from "@/components/plant-market/PlantMarketCartClient";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import PlantMarketHeader from "@/components/plant-market/PlantMarketHeader";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Plant Market কার্ট | AGRIVA", robots: { index: false, follow: false } };

export default async function PlantMarketCartPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main id="main-content" className="plant-market-theme min-h-screen bg-[#f6f8f5] pb-28 pt-0 text-[#173629]">
      <PlantMarketHeader />
      <div className="mx-auto mt-6 max-w-5xl sm:mt-8 px-4 sm:px-6 lg:px-8">
        <Link href="/plant-market" className="font-semibold text-[#0b6b4f] underline underline-offset-4">← Plant Market</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#173629] sm:text-4xl">আপনার Plant Market কার্ট</h1>
        {!user ? (
          <section className="mt-5 rounded-2xl border border-[#e7e2d5] bg-[#fffefa] p-6">
            <p className="text-sm text-slate-600">কার্ট দেখতে আগে লগইন করুন। আপনার সংরক্ষিত পণ্য অ্যাকাউন্টে থাকবে।</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={"/login?next=" + encodeURIComponent("/plant-market/cart")} className="rounded-full bg-[#0b6b4f] px-5 py-3 font-bold text-white transition hover:bg-[#064b39]">লগইন করুন</Link>
              <Link href={"/signup?next=" + encodeURIComponent("/plant-market/cart")} className="rounded-full border border-[#cbd8cb] px-5 py-3 font-bold text-[#315d43] transition hover:bg-[#eef3eb]">অ্যাকাউন্ট তৈরি করুন</Link>
            </div>
          </section>
        ) : (
          <>
            <p className="mt-2 text-sm leading-6 text-slate-600">এখানে শুধু গাছ, চারা ও বাগানের পণ্যের কার্ট দেখানো হয়। সাধারণ কৃষিপণ্যের জন্য <Link href="/cart" className="font-bold text-[#315d43] underline">Marketplace Cart</Link> ব্যবহার করুন। দুই কার্টের পণ্য ও অর্ডার আলাদা থাকে।</p>
            <div className="mt-6"><PlantMarketCartClient /></div>
          </>
        )}
      </div>
      <PlantMarketMobileNav />
    </main>
  );
}
