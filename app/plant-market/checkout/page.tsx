import Link from "next/link";
import PlantMarketCheckoutClient from "@/components/plant-market/PlantMarketCheckoutClient";
import PlantMarketMobileNav from "@/components/plant-market/PlantMarketMobileNav";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Plant Market Checkout | AGRIVA", robots: { index: false, follow: false } };

export default async function PlantMarketCheckoutPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen bg-[#f7f5ed] px-4 pb-28 py-10 text-[#263b2e] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link href="/plant-market/cart" className="font-bold text-[#315d43] underline">← Plant Market Cart</Link>
        <h1 className="mt-4 text-3xl font-black">Plant Market Checkout</h1>
        {!user ? (
          <section className="mt-5 rounded-2xl border border-[#e7e2d5] bg-[#fffefa] p-6">
            <p className="text-sm text-slate-600">Checkout চালিয়ে যেতে আগে লগইন করুন। আপনার Plant Market cart অ্যাকাউন্টে সংরক্ষিত থাকবে।</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={"/login?next=" + encodeURIComponent("/plant-market/checkout")} className="rounded-xl bg-[#315d43] px-5 py-3 font-bold text-white">লগইন করুন</Link>
              <Link href={"/signup?next=" + encodeURIComponent("/plant-market/checkout")} className="rounded-xl border border-[#d9e2d5] px-5 py-3 font-bold text-[#315d43]">অ্যাকাউন্ট তৈরি করুন</Link>
            </div>
          </section>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-600">নিজস্ব Cash on Delivery checkout · এক checkout-এ একাধিক seller থাকলে আলাদা seller order তৈরি হবে।</p>
            <div className="mt-6"><PlantMarketCheckoutClient /></div>
          </>
        )}
      </div>
      <PlantMarketMobileNav />
    </main>
  );
}
