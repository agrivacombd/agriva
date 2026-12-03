"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";

type ExperienceMode = "easy" | "advanced";

const STORAGE_KEY = "agriva:experience-mode";

export default function ExperienceModeControl() {
  const pathname = usePathname() || "/";
  const english = pathname === "/en" || pathname.startsWith("/en/");
  const [mode, setMode] = useState<ExperienceMode>("easy");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let saved: ExperienceMode = "easy";
    try {
      saved = window.localStorage.getItem(STORAGE_KEY) === "advanced" ? "advanced" : "easy";
    } catch {
      // Keep the accessible Easy Experience default when storage is unavailable.
    }
    setMode(saved);
    document.documentElement.dataset.agrivaExperience = saved;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.agrivaExperience = mode;
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // The current page still receives the selected mode if storage is blocked.
    }
  }, [mode, ready]);

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;

  const currentLabel = english
    ? mode === "easy" ? "Easy mode" : "Advanced mode"
    : mode === "easy" ? "সহজ মোড" : "বিস্তারিত মোড";
  const actionLabel = english
    ? mode === "easy" ? "Switch to advanced mode" : "Switch to easy mode"
    : mode === "easy" ? "বিস্তারিত মোডে যান" : "সহজ মোডে যান";

  return (
    <button
      type="button"
      onClick={() => setMode((current) => current === "easy" ? "advanced" : "easy")}
      disabled={!ready}
      aria-label={actionLabel}
      aria-pressed={mode === "easy"}
      title={actionLabel}
      className="agriva-experience-control fixed bottom-[calc(env(safe-area-inset-bottom,0px)+5rem)] left-3 z-[55] inline-flex min-h-11 max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-emerald-200 bg-white/95 px-3.5 py-2 text-xs font-extrabold text-emerald-950 shadow-lg backdrop-blur transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 sm:bottom-4 sm:left-4 sm:min-h-12 sm:px-4 sm:text-sm"
    >
      <SlidersHorizontal size={16} aria-hidden="true" />
      <span>{currentLabel}</span>
      <span className="font-semibold text-emerald-700">{english ? "Change" : "পরিবর্তন"}</span>
    </button>
  );
}
