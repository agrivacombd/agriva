"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, ShoppingCart } from "lucide-react";

export default function PlantMarketMobileQuickActions() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.querySelector('[data-storefront-hero="plant"]');
    if (!hero || !("IntersectionObserver" in window)) {
      const updateVisibility = () => setVisible(window.scrollY > 360);
      updateVisibility();
      window.addEventListener("scroll", updateVisibility, { passive: true });
      return () => window.removeEventListener("scroll", updateVisibility);
    }

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;

  return (
    <div className="plant-market-mobile-action is-visible" role="region" aria-label="দ্রুত কেনাকাটা">
      <a href="#plant-catalogue" className="plant-market-mobile-action__primary">
        <Search size={16} aria-hidden="true" />
        গাছ খুঁজুন
      </a>
      <Link href="/plant-market/cart" className="plant-market-mobile-action__secondary">
        <ShoppingCart size={16} aria-hidden="true" />
        কার্ট দেখুন
      </Link>
    </div>
  );
}
