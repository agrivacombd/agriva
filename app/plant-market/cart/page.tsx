import Link from "next/link";
import PlantMarketCartClient from "@/components/plant-market/PlantMarketCartClient";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export const metadata={title:"Plant Market Cart | AGRIVA",robots:{index:false,follow:false}};
export default async function PlantMarketCartPage(){
 const supabase=await createSupabaseServerClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return <main className="min-h-screen bg-[#f5f8f1] px-4 py-10 text-[#17351f] sm:px-6"><div className="mx-auto max-w-4xl rounded-2xl bg-white p-6"><h1 className="text-2xl font-black">আপনার Plant Market Cart</h1><p className="mt-2 text-sm text-slate-600">কার্ট দেখতে আগে লগইন করুন।</p><div className="mt-5 flex flex-wrap gap-3"><Link href={"/login?next="+encodeURIComponent("/plant-market/cart")} className="rounded-xl bg-emerald-900 px-5 py-3 font-bold text-white">লগইন করুন</Link><Link href={"/signup?next="+encodeURIComponent("/plant-market/cart")} className="rounded-xl border border-emerald-200 px-5 py-3 font-bold text-emerald-900">অ্যাকাউন্ট তৈরি করুন</Link></div></div></main>;
 return <main className="min-h-screen bg-[#f5f8f1] px-4 py-10 text-[#17351f] sm:px-6"><div className="mx-auto max-w-4xl"><Link href="/plant-market" className="font-bold text-emerald-800 underline">← Plant Market</Link><h1 className="mt-4 text-3xl font-black">আপনার Plant Market Cart</h1><p className="mt-2 text-sm text-slate-600">এই cart সাধারণ Marketplace-এর cart থেকে সম্পূর্ণ আলাদা।</p><div className="mt-6"><PlantMarketCartClient/></div></div></main>;
}