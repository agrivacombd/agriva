import Link from "next/link";
import { Flower2, Home, Leaf, ShoppingBag, UserRound } from "lucide-react";

const items = [
  { href: "/plant-market", label: "হোম", Icon: Home },
  { href: "/plant-market#plant-catalogue", label: "গাছ খুঁজুন", Icon: Flower2 },
  { href: "/green-exchange/board", label: "বিনিময়", Icon: Leaf },
  { href: "/plant-market/cart", label: "কার্ট", Icon: ShoppingBag },
  { href: "/account", label: "আমার", Icon: UserRound },
];

export default function PlantMarketMobileNav() {
  return (
    <nav aria-label="Plant Market mobile navigation" className="plant-market-mobile-nav md:hidden">
      {items.map(({ href, label, Icon }, index) => (
        <Link
          key={href}
          href={href}
          aria-current={index === 0 ? "page" : undefined}
          className={index === 0 ? "plant-market-mobile-nav__item is-active" : "plant-market-mobile-nav__item"}
        >
          <Icon size={19} strokeWidth={index === 0 ? 2.3 : 1.8} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
