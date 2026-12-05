import Link from "next/link";
import { ShoppingBag } from "lucide-react";

type Props = { price: number; unit: string; inStock: boolean };

export default function PlantMarketStickyBuyBar({ price, unit, inStock }: Props) {
  return (
    <div className="plant-market-sticky-buy md:hidden" aria-label="দ্রুত অর্ডার">
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-[#657365]">বর্তমান মূল্য</p>
        <p className="truncate text-lg font-black text-[#244b35]">
          ৳{Number(price).toLocaleString("bn-BD")}
          <span className="ml-1 text-[10px] font-semibold text-[#657365]">/ {unit}</span>
        </p>
      </div>
      <Link
        href="#buy-plant"
        aria-disabled={!inStock}
        tabIndex={inStock ? 0 : -1}
        className={inStock ? "plant-market-sticky-buy__button" : "plant-market-sticky-buy__button is-disabled"}
      >
        <ShoppingBag size={17} aria-hidden="true" />
        {inStock ? "অর্ডার করুন" : "স্টক শেষ"}
      </Link>
    </div>
  );
}
