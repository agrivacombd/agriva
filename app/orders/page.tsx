import type { Metadata } from "next";
import OrderTracking from "@/components/orders/OrderTracking";
export const metadata: Metadata={title:"আমার অর্ডার",description:"আপনার AGRIVA অর্ডার ও ডেলিভারির অবস্থা দেখুন।",robots:{index:false,follow:false}};
export default function OrdersPage(){return <main className="min-h-screen bg-[#f5f7f2] text-[#17351f]"><section className="mx-auto max-w-5xl px-6 py-12"><p className="text-sm font-bold tracking-wide text-[#b58b28]">আপনার কেনাকাটার হিসাব</p><h1 className="mt-3 text-3xl font-black sm:text-4xl">আমার অর্ডার</h1><p className="mt-3 text-[#647468]">অর্ডার কোথায় আছে, পেমেন্টের অবস্থা কী—সব তথ্য এখানে দেখুন।</p><OrderTracking/></section></main>}
