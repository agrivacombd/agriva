"use client";

import { useState, type FormEvent } from "react";

type Props = { initialName: string; initialBio: string };

export default function PlantSellerPublicProfileForm({ initialName, initialBio }: Props) {
  const [displayName, setDisplayName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setFailed(false);
    try {
      const response = await fetch("/api/plant-seller/public-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, bio }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "প্রোফাইল সংরক্ষণ করা যায়নি।");
      setDisplayName(result.profile.display_name);
      setBio(result.profile.bio || "");
      setMessage("আপনার public seller profile সংরক্ষিত হয়েছে।");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "সংযোগ সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <div>
        <label htmlFor="seller-public-name" className="block text-sm font-bold">প্রকাশ্য নাম</label>
        <input id="seller-public-name" value={displayName} onChange={event => setDisplayName(event.target.value)}
          minLength={2} maxLength={80} required className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3" />
        <p className="mt-1 text-xs text-slate-500">এই নামটি আপনার Plant Market public profile-এ দেখা যাবে।</p>
      </div>
      <div>
        <label htmlFor="seller-public-bio" className="block text-sm font-bold">সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)</label>
        <textarea id="seller-public-bio" value={bio} onChange={event => setBio(event.target.value)}
          maxLength={500} rows={5} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5"
          placeholder="আপনার নার্সারি, গাছের যত্ন বা বাগান করার অভিজ্ঞতা সম্পর্কে লিখুন" />
        <p className="mt-1 text-right text-xs text-slate-500">{bio.length}/৫০০</p>
      </div>
      <button type="submit" disabled={saving || displayName.trim().length < 2}
        className="min-h-11 rounded-xl bg-emerald-900 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">
        {saving ? "সংরক্ষণ হচ্ছে…" : "Public profile সংরক্ষণ করুন"}
      </button>
      {message && <p role="status" className={failed ? "text-sm text-red-700" : "text-sm text-emerald-800"}>{message}</p>}
      <p className="text-xs leading-5 text-slate-500">ফোন নম্বর, ইমেইল, বাড়ির ঠিকানা ও পরিচয় যাচাইয়ের নথি এই প্রোফাইলে প্রকাশ করা হয় না।</p>
    </form>
  );
}
