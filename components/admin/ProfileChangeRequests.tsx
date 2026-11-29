"use client";

import { useState } from "react";
import { Check, Clock3, FileCheck2, Info, X } from "lucide-react";

export type ProfileChangeRequestItem = {
  id: string;
  user_id: string;
  requested_changes: Record<string, string>;
  status: string;
  admin_note: string | null;
  created_at: string;
  applicant_name: string;
  applicant_role: string;
};

const labels: Record<string, string> = {
  full_name: "পূর্ণ নাম",
  business_name: "ব্যবসা / প্রতিষ্ঠানের নাম",
  business_address: "ব্যবসার ঠিকানা",
  business_district: "ব্যবসার জেলা",
  trade_license_number: "Trade License",
  seed_registration_number: "Seed Registration",
  other_registration_details: "অন্যান্য ব্যবসায়িক তথ্য",
};

export default function ProfileChangeRequests({ items }: { items: ProfileChangeRequestItem[] }) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");

  async function review(id: string, decision: "approved" | "rejected" | "needs_info") {
    if (busyId) return;
    setBusyId(id);
    setMessage("");
    try {
      const response = await fetch("/api/admin/profile-change-requests/" + encodeURIComponent(id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: notes[id] || "" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Review action failed");
      window.location.reload();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Review action failed");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">{items.length}টি আবেদন দেখানো হচ্ছে। Profile পরিবর্তন শুধু Approve করার পর কার্যকর হবে।</p>
      {message && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{message}</p>}
      {items.map((item) => (
        <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900">{item.applicant_name}</h2>
              <p className="mt-1 text-xs text-slate-500">{item.applicant_role} · User ID: {item.user_id}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><Clock3 size={13}/>{new Date(item.created_at).toLocaleString("en-BD")}</p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">{item.status}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {Object.entries(item.requested_changes).map(([key, value]) => (
              <div key={key} className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-500">{labels[key] || key}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm font-semibold text-slate-900">{value || "—"}</p>
              </div>
            ))}
          </div>
          <label className="mt-4 block text-xs font-bold text-slate-600">Admin note (optional)
            <textarea value={notes[item.id] || ""} maxLength={2000} rows={2}
              onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))}
              className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal"/>
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={Boolean(busyId)} onClick={() => void review(item.id, "approved")} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><Check size={15}/>Approve</button>
            <button type="button" disabled={Boolean(busyId)} onClick={() => void review(item.id, "needs_info")} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-300 px-4 py-2 text-sm font-bold text-amber-800 disabled:opacity-50"><Info size={15}/>Needs info</button>
            <button type="button" disabled={Boolean(busyId)} onClick={() => void review(item.id, "rejected")} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-50"><X size={15}/>Reject</button>
          </div>
          {busyId === item.id && <p className="mt-2 text-xs text-slate-500">Review action processing…</p>}
        </article>
      ))}
    </div>
  );
}
