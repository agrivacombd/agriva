import Link from "next/link";
import PlantMarketCheckoutClient from "@/components/plant-market/PlantMarketCheckoutClient";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export const metadata={title:"Plant Market Checkout | AGRIVA",robots:{index:false,follow:false}};
export default async function PlantMarketCheckoutPage(){
 const supabase=await createSupabaseServerClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return <main className="min-h-screen bg-[#f5f8f1] px-4 py-10 text-[#17351f] sm:px-6"><div className="mx-auto max-w-5xl rounded-2xl bg-white p-6"><h1 className="text-2xl font-black">Plant Market Checkout</h1><p className="mt-2 text-sm text-slate-600">Checkout চালিয়ে যেতে আগে লগইন করুন। আপনার Plant Market cart অ্যাকাউন্টে সংরক্ষিত থাকবে।</p><div className="mt-5 flex flex-wrap gap-3"><Link href={"/login?next="+encodeURIComponent("/plant-market/checkout")} className="rounded-xl bg-emerald-900 px-5 py-3 font-bold text-white">লগইন করুন</Link><Link href={"/signup?next="+encodeURIComponent("/plant-market/checkout")} className="rounded-xl border border-emerald-200 px-5 py-3 font-bold text-emerald-900">অ্যাকাউন্ট তৈরি করুন</Link></div></div></main>;
 return <main className="min-h-screen bg-[#f5f8f1] px-4 py-10 text-[#17351f] sm:px-6"><div className="mx-auto max-w-5xl"><Link href="/plant-market/cart" className="font-bold text-emerald-800 underline">← Plant Market Cart</Link><h1 className="mt-4 text-3xl font-black">Plant Market Checkout</h1><p className="mt-2 text-sm text-slate-600">নিজস্ব COD checkout · এক checkout-এ একাধিক seller থাকলে আলাদা seller order তৈরি হবে।</p><div className="mt-6"><PlantMarketCheckoutClient/></div></div></main>;
}