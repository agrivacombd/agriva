"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Props = { market: "marketplace" | "plant-market" };
type Application = {
  module: string;
  status: "pending" | "under_review" | "approved" | "rejected" | string;
  review_note?: string | null;
  can_create?: boolean;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "অনুমোদনের অপেক্ষায়",
  under_review: "যাচাই চলছে",
  approved: "অনুমোদিত",
  rejected: "অনুমোদিত হয়নি",
};

export default function SellerApplicationForm({ market }: Props) {
  const plant = market === "plant-market";
  const moduleKey = plant ? "plant_market" : "marketplace";
  const productHref = plant ? "/plant-seller/products/new" : "/seller/products/new";
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadStatus() {
      try {
        const response = await fetch("/api/identity/applications", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!response.ok) {
          if (!cancelled) setLoadError(response.status !== 401);
          return;
        }
        const data = await response.json();
        const matching = (Array.isArray(data.applications) ? data.applications : [])
          .filter((item: Application) => item.module === moduleKey)
          .sort((a: Application, b: Application) => {
            const order = (status: string) => status === "approved" ? 0 : status === "under_review" ? 1 : status === "pending" ? 2 : 3;
            return order(a.status) - order(b.status);
          })[0] ?? null;
        if (!cancelled) setApplication(matching);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadStatus();
    return () => { cancelled = true; };
  }, [moduleKey]);

  // Approval status controls CTA visibility; the destination route independently enforces create permission.\n  const approved = application?.status === "approved";

  return (
    <section className="rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-black">{plant ? "Plant Seller পরিচয় যাচাই" : "Marketplace Business Seller পরিচয় যাচাই"}</h2>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        {plant
          ? "Plant Market-এর জন্য Gardener পরিচয়, বাগানের অভিজ্ঞতা ও প্রমাণপত্র জমা দিন।"
          : "Marketplace-এর জন্য ব্যবসা/প্রতিষ্ঠানের তথ্য, নিবন্ধন ও প্রমাণপত্র জমা দিন।"}{" "}
        একই AGRIVA account থেকে অন্য মার্কেটের জন্যও আলাদা আবেদন করা যাবে। অনুমোদন প্রতিটি মার্কেটের জন্য স্বতন্ত্র।
      </p>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4" aria-live="polite">
        {loading ? (
          <p className="text-sm text-slate-600">আপনার আবেদনের অবস্থা দেখা হচ্ছে…</p>
        ) : loadError ? (
          <p className="text-sm text-amber-800">আবেদনের অবস্থা এখন দেখা যাচ্ছে না। লগইন করে পেজটি আবার খুলুন।</p>
        ) : approved ? (
          <>
            <p className="text-sm font-extrabold text-emerald-800">✓ {plant ? "Plant Market" : "Marketplace"} Seller Account অনুমোদিত</p>
            <p className="mt-1 text-sm text-slate-600">আপনার Seller আবেদন অনুমোদিত। এখান থেকেই নতুন পণ্য যোগ করার পেজে যেতে পারবেন।</p>
            <Link
              href={productHref}
              className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-900 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-800"
            >
              + {plant ? "Plant Market-এ পণ্য যোগ করুন" : "Marketplace-এ পণ্য যোগ করুন"}
            </Link>
          </>
        ) : application ? (
          <>
            <p className={"text-sm font-extrabold " + (application.status === "rejected" ? "text-rose-800" : "text-amber-800")}>
              {STATUS_LABELS[application.status] || "আবেদনের অবস্থা হালনাগাদ হচ্ছে"}
            </p>
            {application.review_note && <p className="mt-2 text-sm leading-6 text-slate-600">Admin-এর নোট: {application.review_note}</p>}
            <p className="mt-1 text-sm text-slate-600">{application.status === "approved" ? "আপনার Seller আবেদন অনুমোদিত, তবে পণ্য যোগের অনুমতি সক্রিয় না থাকলে গন্তব্য পেজে প্রবেশের সময় Admin-এর সঙ্গে যোগাযোগের বার্তা দেখাবে।" : "অনুমোদন না হওয়া পর্যন্ত এই মার্কেটে পণ্য যোগ করা যাবে না।"}</p>
          </>
        ) : (
          <p className="text-sm text-slate-600">এখনো কোনো আবেদন জমা দেওয়া হয়নি।</p>
        )}
      </div>

      {!approved && application?.status !== "approved" && (
        <Link
          href={`/account/verification?module=${moduleKey}`}
          className="mt-5 inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-900 px-5 py-3 text-sm font-extrabold text-emerald-900 hover:bg-emerald-50"
        >
          {application?.status === "rejected" ? "আবার আবেদন / তথ্য সংশোধন করুন" : plant ? "Plant Market আবেদন করুন" : "Marketplace Seller আবেদন করুন"}
        </Link>
      )}
    </section>
  );
}
