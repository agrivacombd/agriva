"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { normalizeBangladeshE164 } from "@/lib/auth/verified-phone";

export default function PhoneVerificationForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pendingPhone, setPendingPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [currentPhone, setCurrentPhone] = useState("");
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [lastSentAt, setLastSentAt] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
          router.replace("/login?next=" + encodeURIComponent("/account/phone?next=" + encodeURIComponent(returnTo)));
          return;
        }
        if (!active) return;
        const normalized = normalizeBangladeshE164(user.phone);
        const isVerified = Boolean(normalized && user.phone_confirmed_at);
        setCurrentPhone(isVerified ? normalized! : "");
        setPhone(isVerified ? normalized! : "");
        setVerified(isVerified);
      } catch {
        if (active) {
          setError(true);
          setMessage("Account তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router, returnTo]);

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const normalized = normalizeBangladeshE164(phone);
    if (!normalized) {
      setError(true);
      setMessage("সঠিক বাংলাদেশি মোবাইল নম্বর দিন। যেমন: 017XXXXXXXX।");
      return;
    }
    if (verified && normalized === currentPhone) {
      router.replace(returnTo);
      router.refresh();
      return;
    }
    if (Date.now() - lastSentAt < 60000) {
      setError(true);
      setMessage("নিরাপত্তার জন্য ৬০ সেকেন্ড পর আবার OTP পাঠাতে পারবেন।");
      return;
    }
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({ phone: normalized });
      if (updateError) {
        setError(true);
        setMessage(/already|registered|exists/i.test(updateError.message)
          ? "এই নম্বরটি অন্য AGRIVA Account-এর সঙ্গে যুক্ত থাকতে পারে। সেই Account দিয়ে Login করুন; আমরা Account স্বয়ংক্রিয়ভাবে Merge করব না।"
          : "OTP পাঠানো যায়নি। SMS সেবা বা নম্বর যাচাই করে আবার চেষ্টা করুন।");
        return;
      }
      setPendingPhone(normalized);
      setOtp("");
      setLastSentAt(Date.now());
      setMessage("আপনার মোবাইলে পাঠানো ৬ সংখ্যার OTP লিখুন। পুরোনো Verified নম্বরটি নতুন নম্বর Verify না হওয়া পর্যন্ত কার্যকর থাকবে।");
    } catch {
      setError(true);
      setMessage("সংযোগে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!/^\d{6}$/.test(otp.trim())) {
      setError(true);
      setMessage("৬ সংখ্যার OTP লিখুন।");
      return;
    }
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone: pendingPhone,
        token: otp.trim(),
        type: "phone_change",
      });
      if (verifyError) {
        setError(true);
        setMessage("OTP সঠিক নয় বা মেয়াদ শেষ হয়েছে। আবার চেষ্টা করুন।");
        return;
      }
      const { data: { user }, error: refreshError } = await supabase.auth.getUser();
      const confirmedPhone = normalizeBangladeshE164(user?.phone);
      if (refreshError || !user?.phone_confirmed_at || confirmedPhone !== pendingPhone) {
        setError(true);
        setMessage("ফোন নম্বর Verify নিশ্চিত করা যায়নি। Account থেকে আবার চেষ্টা করুন।");
        return;
      }
      setCurrentPhone(pendingPhone);
      setPhone(pendingPhone);
      setPendingPhone("");
      setOtp("");
      setVerified(true);
      setMessage("আপনার মোবাইল নম্বর সফলভাবে Verify হয়েছে।");
      router.replace(returnTo);
      router.refresh();
    } catch {
      setError(true);
      setMessage("OTP যাচাই করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  async function resendOtp() {
    if (!pendingPhone || busy) return;
    if (Date.now() - lastSentAt < 60000) {
      setError(true);
      setMessage("নিরাপত্তার জন্য ৬০ সেকেন্ড পর আবার OTP পাঠাতে পারবেন।");
      return;
    }
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resendError } = await supabase.auth.updateUser({ phone: pendingPhone });
      if (resendError) throw resendError;
      setLastSentAt(Date.now());
      setMessage("নতুন OTP পাঠানো হয়েছে।");
    } catch {
      setError(true);
      setMessage("নতুন OTP পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm text-slate-600">Account তথ্য লোড হচ্ছে…</div>;

  return (
    <section className="mx-auto w-full max-w-xl rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-8">
      <p className="text-xs font-black uppercase tracking-[.18em] text-amber-700">AGRIVA · Account Security</p>
      <h1 className="mt-2 text-2xl font-black text-emerald-950 sm:text-3xl">মোবাইল নম্বর Verify করুন</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">Buyer Order Confirmation এবং Seller Order Notification-এর জন্য আপনার নিজের মোবাইল নম্বর Verify করুন। Google বা Facebook Login থাকলেও ফোন নম্বর আলাদাভাবে Verify করতে হবে। Anonymous Quick Checkout ব্যবহার করলে OTP Verify করে Session-টি Account-এর সঙ্গে যুক্ত করা হবে। পরে Phone + Password দিয়ে লগইন করতে চাইলে Password সেট করতে পারবেন।</p>

      {verified && currentPhone && (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-bold text-emerald-800">Verified mobile number</p>
          <p className="mt-1 text-lg font-black text-emerald-950">{currentPhone}</p>
          <p className="mt-1 text-xs text-emerald-800">নতুন নম্বর Verify না হওয়া পর্যন্ত এই নম্বরটি Account-এর Verified নম্বর থাকবে।</p>
        </div>
      )}

      {!pendingPhone ? (
        <form onSubmit={sendOtp} className="mt-6 space-y-4">
          <label className="block text-sm font-bold text-slate-700">
            {verified ? "নতুন মোবাইল নম্বর" : "মোবাইল নম্বর"}
            <input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)}
              placeholder="017XXXXXXXX" maxLength={20} required
              className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"/>
          </label>
          <button type="submit" disabled={busy} className="min-h-12 w-full rounded-xl bg-emerald-800 px-5 py-3 font-black text-white disabled:opacity-60">
            {busy ? "OTP পাঠানো হচ্ছে…" : verified ? "নতুন নম্বরে OTP পাঠান" : "OTP পাঠিয়ে Verify করুন"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-6 space-y-4">
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950">OTP পাঠানো হয়েছে: <strong>{pendingPhone}</strong></p>
          <label className="block text-sm font-bold text-slate-700">
            ৬ সংখ্যার OTP
            <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/[^0-9]/g, ""))} required
              className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-xl tracking-[.35em] outline-none focus:border-emerald-700"/>
          </label>
          <button type="submit" disabled={busy} className="min-h-12 w-full rounded-xl bg-emerald-800 px-5 py-3 font-black text-white disabled:opacity-60">
            {busy ? "যাচাই হচ্ছে…" : "OTP Verify করুন"}
          </button>
          <button type="button" onClick={() => void resendOtp()} disabled={busy}
            className="w-full py-2 text-sm font-bold text-emerald-800 underline disabled:opacity-40">OTP আবার পাঠান</button>
          <button type="button" onClick={() => { setPendingPhone(""); setOtp(""); setMessage(""); }}
            className="w-full py-2 text-sm font-semibold text-slate-600 underline">নম্বর পরিবর্তন করুন</button>
        </form>
      )}

      {message && <p role="status" aria-live="polite" className={"mt-4 rounded-xl p-3 text-sm leading-6 " + (error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900")}>{message}</p>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
        <Link href="/dashboard" className="font-semibold text-slate-600 underline">Dashboard</Link>
        <Link href="/account/verification" className="font-semibold text-emerald-800 underline">Seller Verification</Link>
      </div>
    </section>
  );
}
