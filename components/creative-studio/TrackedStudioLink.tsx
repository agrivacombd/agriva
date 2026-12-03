"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export default function TrackedStudioLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        const analyticsWindow = window as Window & { gtag?: (...args: unknown[]) => void };
        analyticsWindow.gtag?.("event", "agriva_internal_navigation", {
          event_category: "photo_frame_maker",
          destination: href,
        });
      }}
    >
      {children}
    </Link>
  );
}
