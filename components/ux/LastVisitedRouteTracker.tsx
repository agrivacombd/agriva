"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const STORAGE_KEY = "agriva:last-visited-public-route";
const TRACKABLE_PREFIXES = [
  "/marketplace", "/plant-market", "/sell-harvest", "/buyer-demands",
  "/tools", "/crop-disease", "/weather", "/crop-calendar",
  "/agriculture-calculators", "/jobs", "/learn", "/blog", "/articles",
  "/krishi-bazar", "/impact", "/green-living",
  "/green-exchange",
];
const EXCLUDED_PREFIXES = [
  "/admin", "/dashboard", "/profile", "/login", "/signup", "/auth",
  "/cart", "/checkout", "/orders", "/account", "/seller", "/plant-seller",
  "/reseller", "/api", "/services", "/start", "/farms", "/garden", "/transport",
  "/jobs/post", "/jobs/cv-builder", "/farms", "/garden", "/transport",
  "/jobs/post", "/jobs/cv-builder",
];

function isTrackablePath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("?") || path.includes("#")) return false;
  if (EXCLUDED_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix + "/"))) return false;
  return TRACKABLE_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix + "/"));
}

export default function LastVisitedRouteTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || !isTrackablePath(pathname)) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, pathname);
    } catch {
      // Storage may be disabled; navigation must continue to work normally.
    }
  }, [pathname]);

  return null;
}
