"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flower2, Home, Leaf, ShoppingBag, UserRound } from "lucide-react";

const items = [
  { href: "/plant-market", label: "হোম", Icon: Home, active: (path: string) => path === "/plant-market" },
  { href: "/plant-market#plant-catalogue", label: "গাছ খুঁজুন", Icon: Flower2, active: (path: string) => path.startsWith("/plant-market/") && !["/plant-market/cart", "/plant-market/checkout", "/plant-market/orders"].includes(path) },
  { href: "/green-exchange/board", label: "বিনিময়", Icon: Leaf, active: (path: string) => path.startsWith("/green-exchange") },
  { href: "/plant-market/cart", label: "কার্ট", Icon: ShoppingBag, active: (path: string) => ["/plant-market/cart", "/plant-market/checkout"].includes(path) },
  { href: "/dashboard", label: "আমার", Icon: UserRound, active: (path: string) => path.startsWith("/dashboard") || path.startsWith("/account") || path.startsWith("/plant-market/orders") },
];

export default function PlantMarketMobileNav() {
  const pathname = usePathname() || "/plant-market";
  return (
    <nav aria-label="Plant Market মোবাইল নেভিগেশন" className="plant-market-mobile-nav md:hidden">
      {items.map(({ href, label, Icon, active }) => {
        const isActive = active(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={isActive ? "plant-market-mobile-nav__item is-active" : "plant-market-mobile-nav__item"}
          >
            <Icon size={19} strokeWidth={isActive ? 2.3 : 1.8} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
