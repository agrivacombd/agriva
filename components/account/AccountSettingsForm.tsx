"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, FileEdit, ShieldCheck } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import MobileDashboardNav from "@/components/MobileDashboardNav";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export type AccountProfile = {
  full_name: string;
  business_name: string;
  business_address: string;
  business_district: string;
  trade_license_number: string;
  seed_registration_number: string;
  other_registration_details: string;
};

export type ProfileChangeRequest = {
  id: string;
  requested_changes: Record<string, string>;
  status: string;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const fields: { key: keyof AccountProfile; label: string; max: number; sellerOnly?: boolean; multiline?: boolean }[] = [
  { key: "full_name", label: "পূর্ণ নাম", max: 120 },
  { key: "business_name", label: "ব্যবসা / প্রতিষ্ঠানের নাম", max: 180, sellerOnly: true },
  { key: "business_address", label: "ব্যবসার পূর্ণ ঠিকানা", max: 500, sellerOnly: true, multiline: true },
  { key: "business_district", label: "ব্যবসার জেলা", max: 80, sellerOnly: true },
  { key: "trade_license_number", label: "Trade License / নিবন্ধন নম্বর", max: 100, sellerOnly: true },
  { key: "seed_registration_number", label: "Seed Registration Number", max: 100, sellerOnly: true },
  { key: "other_registration_details", label: "অন্যান্য ব্যবসায়িক তথ্য", max: 1000, sellerOnly: true, multiline: true },
];

const statusLabel: Record<string, string> = {
  pending: "পর্যালোচনার অপেক্ষায়",
  under_review: "Admin পর্যালোচনা করছেন",
  approved: "অনুমোদিত",
  rejected: "অনুমোদিত হয়নি",
  needs_info: "আরও তথ্য প্রয়োজন",
};

const keyLabel: Record<string, string> = Object.fromEntries(fields.map((field) => [field.key, field.label]));

export default function AccountSettingsForm({
  initialProfile, isSeller, phone, phoneVerified, requests,
}: {
  initialProfile: AccountProfile;
  isSeller: boolean;
  phone: string;
  phoneVerified: boolean;
  requests: ProfileChangeRequest[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<AccountProfile>(initialProfile);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const hasOpenRequest = requests.some((request) => ["pending","under_review"].includes(request.status));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || hasOpenRequest) return;
    const changes: Record<string, string> = {};
    for (const field of fields) {
      if (field.sellerOnly && !isSeller) continue;
      const next = values[field.key].trim();
      if (next !== initialProfile[field.key].trim()) changes[field.key] = next;
    }
    if (Object.keys(changes).length === 0) {
      setError(true);
      setMessage("কোনো পরিবর্তন পাওয়া যায়নি।");
      return;
    }
    if (changes.full_name !== undefined && changes.full_name.length < 2) {
      setError(true);
      setMessage("পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে।");
      return;
    }
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: submitError } = await supabase.rpc("submit_profile_change_request", { p_changes: changes });
      if (submitError) {
        if (submitError.code === "23505") throw new Error("আপনার একটি আবেদন ইতিমধ্যে অপেক্ষমাণ রয়েছে।");
        if (submitError.code === "42501") throw new Error("ব্যবসায়িক তথ্য পরিবর্তনের জন্য অনুমোদিত Seller Account প্রয়োজন।");
        throw new Error("আবেদন জমা দেওয়া যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।");
      }
      setMessage("আপনার তথ্য পরিবর্তনের আবেদন Admin-এর কাছে জমা হয়েছে। অনুমোদনের পর Profile আপডেট হবে।");
      router.refresh();
    } catch (cause) {
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "আবেদন জমা দেওয়া যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f8f2] pb-28 text-[#173b2d] md:pb-0">
      <header className="border-b border-[#e1e9df] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandLogo href="/dashboard" imageClassName="h-10 w-40 sm:w-48"/>
          <Link href="/dashboard" className="text-sm font-semibold text-emerald-800">Dashboard</Link>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#52705d]"><ArrowLeft size={16}/> ড্যাশবোর্ডে ফিরুন</Link>
        <div className="mt-6">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#a67f25]">AGRIVA · ACCOUNT</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Account Settings</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637568]">আপনার ব্যক্তিগত ও ব্যবসায়িক তথ্য দেখুন। পরিবর্তন করলে আবেদন Admin Review-এর মাধ্যমে অনুমোদিত হবে।</p>
        </div>

        <section className="mt-6 rounded-2xl border border-[#e1e9df] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-lg font-black">মোবাইল নম্বর যাচাই</h2><p className="mt-1 text-sm text-slate-600">নম্বর পরিবর্তন বা প্রথমবার Verify করতে SMS OTP ব্যবহার করুন।</p></div>
            <span className={"rounded-full px-3 py-1.5 text-xs font-bold " + (phoneVerified ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>{phoneVerified ? "Verified" : "Not verified"}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">{phone || "এখনো কোনো ফোন নম্বর যুক্ত নেই"}</p>
            <Link href="/account/phone?next=%2Faccount%2Fsettings" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#126b4f] px-4 py-2 text-sm font-bold text-white"><ShieldCheck size={16}/>{phoneVerified ? "নম্বর পরিবর্তন / Verify" : "ফোন নম্বর Verify করুন"}</Link>
          </div>
          {!phoneVerified && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Seller হলে নতুন পণ্য যোগ করা ও নতুন Seller আবেদন করার আগে ফোন নম্বর OTP দিয়ে Verify করতে হবে। আপনার বিদ্যমান Seller listing অকারণে বন্ধ করা হবে না।</p>}
        </section>

        <section className="mt-5 rounded-2xl border border-[#e1e9df] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-black">ব্যক্তিগত তথ্য</h2>
          <form onSubmit={submit} className="mt-4 space-y-4">
            {fields.filter((field) => !field.sellerOnly || isSeller).map((field) => (
              <label key={field.key} className="block text-sm font-semibold">
                {field.label}
                {field.multiline ? (
                  <textarea value={values[field.key]} maxLength={field.max} rows={3}
                    onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-emerald-700"/>
                ) : (
                  <input value={values[field.key]} maxLength={field.max}
                    onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-emerald-700"/>
                )}
              </label>
            ))}
            {!isSeller && <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">ব্যবসায়িক তথ্যের ঘর Seller Account অনুমোদিত হলে এখানে দেখাবে। Seller হতে চাইলে <Link href="/account/verification" className="font-bold text-emerald-800 underline">Seller Verification আবেদন</Link> করুন।</p>}
            <p className="text-xs leading-5 text-slate-500">পরিবর্তনের আবেদন জমা হলে Admin অনুমোদনের আগে আপনার বর্তমান Profile অপরিবর্তিত থাকবে। ফোন নম্বর আলাদাভাবে OTP দিয়ে Verify করতে হবে।</p>
            <button type="submit" disabled={busy || hasOpenRequest} className="min-h-12 w-full rounded-xl bg-[#126b4f] px-5 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">{busy ? "আবেদন জমা হচ্ছে…" : hasOpenRequest ? "একটি আবেদন পর্যালোচনায় আছে" : "তথ্য পরিবর্তনের আবেদন জমা দিন"}</button>
          </form>
          {message && <p role="status" aria-live="polite" className={"mt-4 rounded-xl p-3 text-sm " + (error ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800")}>{message}</p>}
        </section>

        <section className="mt-5 rounded-2xl border border-[#e1e9df] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-black">তথ্য পরিবর্তনের আবেদনসমূহ</h2>
          {requests.length === 0 ? <p className="mt-3 text-sm text-slate-500">এখনো কোনো আবেদন নেই।</p> : (
            <div className="mt-4 space-y-3">
              {requests.map((request) => (
                <article key={request.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-bold"><Clock3 size={15}/>{new Date(request.created_at).toLocaleString("bn-BD")}</span>
                    <span className={"rounded-full px-3 py-1 text-xs font-bold " + (request.status === "approved" ? "bg-emerald-50 text-emerald-800" : request.status === "rejected" ? "bg-rose-50 text-rose-800" : "bg-amber-50 text-amber-800")}>{statusLabel[request.status] || request.status}</span>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {Object.entries(request.requested_changes).map(([key, value]) => <p key={key} className="text-xs text-slate-600"><strong>{keyLabel[key] || key}:</strong> {value || "—"}</p>)}
                  </div>
                  {request.admin_note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-700">Admin note: {request.admin_note}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
      <MobileDashboardNav active="profile"/>
    </main>
  );
}
