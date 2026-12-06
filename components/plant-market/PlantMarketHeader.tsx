"use client";

import Image from "next/image";
import Link from "next/link";
import { Search, ShoppingBag, UserRound, Sprout, Heart } from "lucide-react";

export default function PlantMarketHeader() {
  return (
    <header className="plant-market-header sticky top-0 z-[65] border-b border-[#e1e9e2] bg-[#fffefa]/95 backdrop-blur">
      <a href="#main-content" className="sr-only fixed left-3 top-3 z-[100] rounded-xl bg-[#064b39] px-4 py-3 text-sm font-bold text-white shadow-lg focus:not-sr-only focus:outline-none focus:ring-4 focus:ring-[#c99a3e]">মূল কনটেন্টে যান</a>
      <div className="mx-auto flex min-h-[64px] max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/plant-market" aria-label="AGRIVA গাছের বাজারের হোম" className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b4f] focus-visible:ring-offset-2">
          <Image src="/branding/agriva-agriculture-brand-logo.svg" alt="AGRIVA" width={640} height={158} priority className="h-8 w-[108px] object-contain object-left sm:h-10 sm:w-[136px]" />
          <span className="hidden border-l border-[#dfe7df] pl-2.5 text-[11px] font-extrabold leading-4 text-[#315d43] min-[390px]:block">গাছের বাজার</span>
        </Link>

        <nav aria-label="গাছের বাজারের প্রধান নেভিগেশন" className="ml-5 hidden items-center gap-1 lg:flex">
          <a href="/plant-market#plant-catalogue" className="rounded-full px-3 py-2 text-sm font-bold text-[#315d43] transition hover:bg-[#eef3eb]">গাছ কিনুন</a>
          <a href="/plant-market#plant-categories" className="rounded-full px-3 py-2 text-sm font-semibold text-[#53685a] transition hover:bg-[#eef3eb]">ক্যাটাগরি</a>
          <Link href="/garden" className="rounded-full px-3 py-2 text-sm font-semibold text-[#53685a] transition hover:bg-[#eef3eb]">গাছের যত্ন</Link>
          <Link href="/green-exchange" className="rounded-full px-3 py-2 text-sm font-semibold text-[#53685a] transition hover:bg-[#eef3eb]">গাছ বিনিময়</Link>
          <Link href="/plant-market?wishlist=1#plant-catalogue" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[#53685a] transition hover:bg-[#eef3eb]"><Heart size={15}/>Wishlist</Link>
          <Link href="/sell-on-plant-market#seller-application" className="rounded-full bg-[#0b6b4f] px-3.5 py-2 text-sm font-bold text-white transition hover:bg-[#064b39]">গাছ বিক্রি করুন</Link>
        </nav>

        <form action="/plant-market#plant-catalogue" method="get" role="search" className="ml-auto hidden min-w-0 max-w-[230px] flex-1 items-center gap-2 rounded-full border border-[#dfe7df] bg-[#f7f8f3] px-3 xl:flex">
          <Search size={16} className="shrink-0 text-[#71865c]" aria-hidden="true"/>
          <input type="search" name="q" placeholder="গাছ খুঁজুন..." aria-label="গাছের বাজারে গাছ খুঁজুন" className="h-10 min-w-0 flex-1 bg-transparent text-xs text-[#173629] outline-none placeholder:text-[#8a988d]"/>
        </form>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 xl:ml-0">
          <a href="/plant-market#plant-catalogue" aria-label="গাছ খুঁজুন" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#dfe7df] px-3 text-sm font-semibold text-[#315d43] transition hover:bg-[#f2f5ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b4f] xl:hidden">
            <Search size={17} aria-hidden="true"/><span className="hidden sm:inline">গাছ খুঁজুন</span>
          </a>
          <Link href="/dashboard" aria-label="আমার অ্যাকাউন্ট" className="grid h-10 w-10 place-items-center rounded-full text-[#53685a] transition hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b4f]"><UserRound size={19}/></Link>
          <Link href="/plant-market/cart" aria-label="গাছের বাজারের কার্ট" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0b6b4f] px-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#064b39] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6b4f] focus-visible:ring-offset-2">
            <ShoppingBag size={17}/><span className="hidden sm:inline">কার্ট</span>
          </Link>
          <Link href="/marketplace" className="hidden rounded-full px-3 py-2 text-xs font-bold text-[#66776b] underline-offset-4 hover:text-[#0b6b4f] hover:underline xl:inline-flex">কৃষি মার্কেটপ্লেস</Link>
        </div>
      </div>
      <div className="flex items-center justify-center gap-4 border-t border-[#edf0e9] bg-[#f7f8f3] px-2 py-2 text-[10px] font-semibold text-[#607166] sm:gap-5 sm:text-[11px] lg:hidden">
        <Link href="/sell-on-plant-market#seller-application" className="inline-flex min-h-7 items-center gap-1.5 text-[#0b6b4f] underline underline-offset-2"><Sprout size={13}/> গাছ বিক্রি করুন</Link>
        <Link href="/plant-market?wishlist=1#plant-catalogue" className="inline-flex min-h-7 items-center gap-1 text-[#315d43] underline underline-offset-2"><Heart size={13}/> Wishlist</Link>
        <span aria-hidden="true" className="h-4 w-px bg-[#d8e1d6]"/>
        <Link href="/marketplace" className="inline-flex min-h-7 items-center gap-1.5 underline underline-offset-2"><Sprout size={13}/> কৃষি মার্কেটপ্লেস</Link>
      </div>
    </header>
  );
}
