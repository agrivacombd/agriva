"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Props = { orderItemId: string };

export default function PlantMarketVerifiedReviewForm({ orderItemId }: Props) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/plant-market/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderItemId, rating, review }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(result.error || "রিভিউ জমা দেওয়া যায়নি।");
        return;
      }
      setMessage("আপনার verified purchase review প্রকাশ করা হয়েছে।");
      setReview("");
      router.refresh();
    } catch {
      setMessage("নেটওয়ার্ক সমস্যার কারণে রিভিউ জমা হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
      <h3 className="font-extrabold text-emerald-950">কেনা পণ্য সম্পর্কে আপনার অভিজ্ঞতা লিখুন</h3>
      <p className="mt-1 text-xs leading-5 text-slate-600">শুধু ডেলিভারি হওয়া বা সম্পন্ন অর্ডারের ক্রেতারাই verified review দিতে পারবেন।</p>
      <fieldset className="mt-4">
        <legend className="text-sm font-bold text-slate-800">আপনার রেটিং</legend>
        <div className="mt-2 flex gap-2" role="group" aria-label="১ থেকে ৫ তারকা রেটিং">
          {[1, 2, 3, 4, 5].map(value => (
            <button
              key={value}
              type="button"
              aria-pressed={rating === value}
              aria-label={`${value} তারকা`}
              onClick={() => setRating(value)}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border text-lg ${rating >= value ? "border-amber-300 bg-amber-100 text-amber-700" : "border-slate-300 bg-white text-slate-400"}`}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>
      <label className="mt-4 grid gap-1 text-sm font-semibold text-slate-800">
        আপনার রিভিউ
        <textarea
          required
          minLength={10}
          maxLength={1500}
          rows={4}
          value={review}
          onChange={event => setReview(event.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal"
          placeholder="পণ্যের মান, প্যাকেজিং বা গাছের অবস্থা সম্পর্কে লিখুন"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button disabled={saving} className="min-h-10 rounded-xl bg-emerald-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
          {saving ? "জমা হচ্ছে…" : "Verified review প্রকাশ করুন"}
        </button>
        <span className="text-xs text-slate-500">{review.length}/১৫০০</span>
      </div>
      {message && <p role="status" className="mt-3 text-sm leading-6 text-emerald-900">{message}</p>}
    </form>
  );
}
