"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SignalLow, WifiOff } from "lucide-react";

type NetworkState = "offline" | "slow" | null;
type NetworkConnection = EventTarget & { effectiveType?: string };
type NavigatorWithConnection = Navigator & { connection?: NetworkConnection };

export default function ConnectionStatusBanner() {
  const [state, setState] = useState<NetworkState>(null);

  useEffect(() => {
    const connection = (navigator as NavigatorWithConnection).connection;
    const update = () => {
      if (!navigator.onLine) {
        setState("offline");
        return;
      }
      const effectiveType = connection?.effectiveType;
      setState(effectiveType === "slow-2g" || effectiveType === "2g" ? "slow" : null);
    };

    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    connection?.addEventListener("change", update);

    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      connection?.removeEventListener("change", update);
    };
  }, []);

  if (state === "offline") {
    return (
      <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <WifiOff size={18} className="shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-6">আপনার ডিভাইস এখন অফলাইনে আছে। ইন্টারনেট সংযোগ ফিরে এলে আবার চেষ্টা করুন।</p>
        <Link href="/offline" className="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-950">অফলাইন সহায়তা</Link>
      </div>
    );
  }

  if (state === "slow") {
    return (
      <div role="status" aria-live="polite" className="flex items-center gap-3 border-b border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
        <SignalLow size={18} className="shrink-0" aria-hidden="true" />
        <p className="leading-6">ইন্টারনেট সংযোগ ধীর। পেজ ও ছবি লোড হতে একটু বেশি সময় লাগতে পারে।</p>
      </div>
    );
  }

  return null;
}
