import Link from "next/link";
import PlantMarketCartClient from "@/components/plant-market/PlantMarketCartClient";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Plant Market Cart | AGRIVA", robots: { index: false, follow: false } };

export default async function PlantMarketCartPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen bg-[#f7f5ed] px-4 pb-28 py-10 text-[#263b2e] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link href="/plant-market" className="font-bold text-[#315d43] underline">← Plant Market</Link>
        <h1 className="mt-4 text-3xl font-black">আপনার Plant Market Cart</h1>
        {!user ? (
          <section className="mt-5 rounded-2xl border border-[#e7e2d5] bg-[#fffefa] p-6">
            <p className="text-sm text-slate-600">কার্ট দেখতে আগে লগইন করুন। আপনার সংরক্ষিত পণ্য অ্যাকাউন্টে থাকবে।</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={"/login?next=" + encodeURIComponent("/plant-market/cart")} className="rounded-xl bg-[#315d43] px-5 py-3 font-bold text-white">লগইন করুন</Link>
              <Link href={"/signup?next=" + encodeURIComponent("/plant-market/cart")} className="rounded-xl border border-[#d9e2d5] px-5 py-3 font-bold text-[#315d43]">অ্যাকাউন্ট তৈরি করুন</Link>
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
