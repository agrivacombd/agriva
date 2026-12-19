"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, FileUp, LoaderCircle, ShieldCheck, Sprout, Store, Trash2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import BrandLogo from "@/components/BrandLogo";
import BANGLADESH_LOCATIONS from "@/lib/data/bangladesh-administrative-divisions.json";
import {
  MARKETPLACE_SELLER_CATEGORIES,
  PLANT_MARKET_SELLER_CATEGORIES,
  PLANT_GARDENING_TYPES,
  SELLER_EVIDENCE_TYPES,
  OPERATING_MODELS,
} from "@/lib/seller-verification/catalog";

type Module = "plant_market" | "marketplace" | "employer" | "transport" | "sell_harvest";
type Application = { id: string; module: Module; status: string; review_note: string | null; created_at: string };
type EvidenceFile = { file: File; type: string };

const statusLabel: Record<string, string> = {
  pending: "পর্যালোচনার অপেক্ষায়",
  under_review: "পর্যালোচনা চলছে",
  approved: "অনুমোদিত",
  rejected: "অনুমোদিত হয়নি",
  withdrawn: "প্রত্যাহার করা হয়েছে",
};

const defaultCategory = (selectedModule: Module) =>
  selectedModule === "plant_market" ? "hobby_gardener" : "retailer";

function verificationReturnPath(): string {
  const requested = new URLSearchParams(window.location.search).get("module");
  return requested === "plant_market" || requested === "marketplace"
    ? `/account/verification?module=${requested}`
    : "/account/verification";
}

function toLatinDigits(value: string): string {
  return value.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
}

function toBangladeshE164(value: string): string | null {
  const compact = toLatinDigits(value).trim().replace(/[\s()-]/g, "");
  if (/^\+8801[3-9]\d{8}$/.test(compact)) return compact;
  if (/^8801[3-9]\d{8}$/.test(compact)) return "+" + compact;
  if (/^01[3-9]\d{8}$/.test(compact)) return "+88" + compact;
  return null;
}

export default function IdentityVerificationPage() {
  const router = useRouter();
  const [module, setModule] = useState<Module>("plant_market");
  const [sellerCategory, setSellerCategory] = useState<string>("hobby_gardener");
  const [applications, setApplications] = useState<Application[]>([]);
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [identityDocumentType, setIdentityDocumentType] = useState("nid");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [applicationLoadError, setApplicationLoadError] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [contactPhone, setContactPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneMessage, setPhoneMessage] = useState("");
  const [phoneError, setPhoneError] = useState(false);

  const load = useCallback(async () => {
    setApplicationLoadError(false);
    const supabase = createSupabaseBrowserClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.phone) setContactPhone(user.phone);
    if (user?.phone_confirmed_at && user.phone && toBangladeshE164(user.phone) === user.phone) {
      setPhoneVerified(true);
    }
    const response = await fetch("/api/identity/applications", { cache: "no-store" });
    if (response.status === 401) {
      router.push("/login?next=" + encodeURIComponent(verificationReturnPath()));
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "আবেদন লোড করা যায়নি");
    setApplications(data.applications || []);
  }, [router]);

  useEffect(() => {
    load().catch((cause: unknown) => {
      setApplicationLoadError(true);
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "আবেদন লোড করা যায়নি");
    }).finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("module");
    if (requested === "marketplace" || requested === "plant_market") {
      setModule(requested);
      setSellerCategory(defaultCategory(requested));
    }
  }, []);

  async function sendPhoneOtp() {
    const phone = toBangladeshE164(contactPhone);
    if (!phone) {
      setPhoneError(true);
      setPhoneMessage("সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।");
      return;
    }
    setPhoneBusy(true);
    setPhoneError(false);
    setPhoneMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("আবার লগইন করে ফোন নম্বর যাচাই করুন।");
      if (user.phone === phone && user.phone_confirmed_at) {
        setPhoneVerified(true);
        setPhoneOtpSent(false);
        setPhoneMessage("এই ফোন নম্বরটি আগে থেকেই যাচাইকৃত।");
        return;
      }
      if (phoneOtpSent) {
        const { error: resendError } = await supabase.auth.resend({ type: "phone_change", phone });
        if (resendError) throw resendError;
      } else {
        const { error: updateError } = await supabase.auth.updateUser({ phone });
        if (updateError) throw updateError;
      }
      setPhoneOtpSent(true);
      setPhoneVerified(false);
      setPhoneOtp("");
      setPhoneMessage("আপনার নম্বরে ৬ ডিজিটের OTP পাঠানো হয়েছে।");
    } catch (cause) {
      const authError = cause as { code?: string; message?: string };
      const detail = authError?.code === "phone_exists" || /already been registered|phone.*exists/i.test(authError?.message || "")
        ? "এই মোবাইল নম্বরটি অন্য একটি AGRIVA account-এ যুক্ত আছে। সেই account-এ লগইন করুন, অথবা অন্য নম্বর ব্যবহার করুন। নিরাপত্তার কারণে একই নম্বর দ্বিতীয় account-এ যুক্ত করা যাবে না।"
        : authError?.code === "over_sms_send_rate_limit" || /rate limit/i.test(authError?.message || "")
          ? "অল্প সময়ের মধ্যে বেশি OTP চাওয়া হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।"
          : (cause instanceof Error ? cause.message : "OTP পাঠানো যায়নি। আবার চেষ্টা করুন।");
      setPhoneError(true);
      setPhoneMessage(detail);
    } finally {
      setPhoneBusy(false);
    }
  }

  async function verifyPhoneOtp() {
    const phone = toBangladeshE164(contactPhone);
    if (!phone || !/^[0-9]{6}$/.test(phoneOtp.trim())) {
      setPhoneError(true);
      setPhoneMessage("৬ ডিজিটের সঠিক OTP লিখুন।");
      return;
    }
    setPhoneBusy(true);
    setPhoneError(false);
    setPhoneMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone,
        token: toLatinDigits(phoneOtp).trim(),
        type: "phone_change",
      });
      if (verifyError) {
        const authError = verifyError as { code?: string; message?: string };
        if (authError.code === "otp_expired" || /expired|not found/i.test(authError.message || "")) {
          throw new Error("এই OTP-এর মেয়াদ শেষ হয়েছে বা এটি এই নম্বরের সর্বশেষ phone-change OTP নয়। নতুন OTP পাঠিয়ে ৬০ সেকেন্ডের মধ্যে Verify করুন।");
        }
        if (authError.code === "otp_disabled" || /invalid.*otp|token.*invalid/i.test(authError.message || "")) {
          throw new Error("OTP সঠিক নয়। SMS-এ পাওয়া সর্বশেষ ৬ ডিজিটের কোডটি আবার লিখুন।");
        }
        throw verifyError;
      }
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user || user.phone !== phone || !user.phone_confirmed_at) {
        throw new Error("ফোন নম্বর যাচাই নিশ্চিত করা যায়নি। আবার চেষ্টা করুন।");
      }
      setPhoneVerified(true);
      setPhoneOtpSent(false);
      setPhoneOtp("");
      setPhoneMessage("ফোন নম্বর যাচাই সম্পন্ন হয়েছে।");
    } catch (cause) {
      setPhoneError(true);
      setPhoneMessage(cause instanceof Error ? cause.message : "OTP যাচাই হয়নি। সঠিক কোড দিয়ে আবার চেষ্টা করুন।");
    } finally {
      setPhoneBusy(false);
    }
  }

  function changeModule(next: "marketplace" | "plant_market") {
    setModule(next);
    setSellerCategory(defaultCategory(next));
    setFiles([]);
    setMessage("");
    setError(false);
  }

  function changeIdentityFile(selected: File | null, type: "nid_front" | "nid_back" | "alternate_identity") {
    setFiles((current) => {
      const withoutPrevious = current.filter((item) => item.type !== type);
      if (!selected) return withoutPrevious;
      if (withoutPrevious.length >= 5) {
        setError(true);
        setMessage("সর্বোচ্চ ৫টি নথি আপলোড করতে পারবেন।");
        return current;
      }
      setError(false);
      setMessage("");
      return [...withoutPrevious, { file: selected, type }];
    });
  }

  function changeFiles(selected: FileList | null) {
    const chosen = Array.from(selected || []);
    if (files.length + chosen.length > 5) {
      setError(true);
      setMessage("পরিচয়পত্রসহ সর্বোচ্চ ৫টি নথি আপলোড করতে পারবেন।");
      return;
    }
    setFiles((current) => [...current, ...chosen.map((file) => ({ file, type: "other" }))]);
    setError(false);
    setMessage("");
  }

  function changeEvidenceType(index: number, type: string) {
    setFiles((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, type } : item));
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (busy) return;
    if (!phoneVerified) {
      setError(true);
      setMessage("আবেদন জমা দেওয়ার আগে মোবাইল নম্বর OTP দিয়ে যাচাই করুন।");
      return;
    }
    if (files.length < 1 || files.length > 5) {
      setError(true);
      setMessage("কমপক্ষে ১টি এবং সর্বোচ্চ ৫টি সহায়ক নথি নির্বাচন করুন।");
      return;
    }

    if (module === "plant_market") {
      const selectedGardeningTypes = formElement.querySelectorAll('input[name="gardeningTypes"]:checked');
      if (!selectedGardeningTypes.length) {
        setError(true);
        setMessage("কমপক্ষে একটি গাছ বা পণ্যের ধরন নির্বাচন করুন।");
        return;
      }
      if (!new FormData(formElement).get("operatingModel")) {
        setError(true);
        setMessage("আপনার উৎপাদন / সংগ্রহ / বিক্রির ধরন নির্বাচন করুন।");
        return;
      }
    }

    const requiredIdentityEvidence = identityDocumentType === "nid" ? ["nid_front", "nid_back"] : ["alternate_identity"];
    if (!requiredIdentityEvidence.every((type) => files.some((item) => item.type === type))) {
      setError(true);
      setMessage(identityDocumentType === "nid" ? "NID-এর সামনের ও পেছনের অংশ আলাদা করে নির্বাচন করুন।" : "বিকল্প পরিচয়পত্রের অন্তত একটি পরিষ্কার ছবি বা PDF নির্বাচন করুন।");
      return;
    }
    setBusy(true);
    setError(false);
    setMessage("");
    const form = new FormData(formElement);
    let supabaseClient: ReturnType<typeof createSupabaseBrowserClient> | undefined;
    const uploadedPaths: string[] = [];

    try {
      const supabase = supabaseClient = createSupabaseBrowserClient();
      const auth = await supabase.auth.getUser();
      if (auth.error || !auth.data.user) {
        router.push("/login?next=/account/verification");
        return;
      }

      const evidencePaths: string[] = [];
      for (const item of files) {
        const extension = item.file.name.toLowerCase().split(".").pop() || "";
        const allowedMime = (extension === "pdf" && item.file.type === "application/pdf") ||
          (["jpg", "jpeg"].includes(extension) && item.file.type === "image/jpeg") ||
          (extension === "png" && item.file.type === "image/png");
        if (!allowedMime || item.file.size > 5 * 1024 * 1024) {
          throw new Error("প্রতি ফাইল JPG, PNG বা PDF হতে হবে এবং ৫ MB-এর মধ্যে হতে হবে।");
        }

        const path = auth.data.user.id + "/" + crypto.randomUUID() + "." + extension;
        const uploaded = await supabase.storage.from("identity-verification")
          .upload(path, item.file, { upsert: false, contentType: item.file.type });
        if (uploaded.error) {
          const statusValue = (uploaded.error as unknown as { statusCode?: string | number }).statusCode;
          const status = statusValue ? String(statusValue) : "unknown";
          throw new Error("Storage upload ব্যর্থ (HTTP " + status + "): " + uploaded.error.message);
        }
        uploadedPaths.push(path);
        evidencePaths.push(path);
      }

      const payload: Record<string, unknown> = {
        module,
        sellerCategory,
        contactName: form.get("contactName"),
        contactPhone: form.get("contactPhone"),
        district: form.get("district"),
        upazila: form.get("upazila"),
        fullAddress: form.get("fullAddress"),
        identityDocumentType,
        sourceDeclaration: form.get("sourceDeclaration"),
        policyAccepted: form.get("policyAccepted") === "on",
        evidencePaths,
        evidenceTypes: files.map((item) => item.type),
      };

      if (module === "plant_market") {
        payload.gardeningTypes = form.getAll("gardeningTypes");
        payload.experienceNote = form.get("experienceNote");
        payload.operatingModel = form.get("operatingModel");
        payload.nurseryName = form.get("nurseryName");
        payload.nurseryAddress = form.get("nurseryAddress");
      } else {
        payload.organizationName = form.get("organizationName");
        payload.businessAddress = form.get("fullAddress");
        payload.businessDescription = form.get("businessDescription");
        payload.tradeLicense = form.get("tradeLicense");
        payload.website = form.get("website");
      }

      const response = await fetch("/api/identity/applications", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "আবেদন জমা হয়নি");

      uploadedPaths.length = 0;
      setFiles([]);
      formElement.reset();
      setDistrict("");
      setUpazila("");
      setIdentityDocumentType("nid");
      setSellerCategory(defaultCategory(module));
      setMessage("আপনার আবেদন জমা হয়েছে। Admin review সম্পন্ন না হওয়া পর্যন্ত সংশ্লিষ্ট মার্কেটে বিক্রির অনুমতি সক্রিয় হবে না।");
      await load();
    } catch (cause) {
      if (supabaseClient && uploadedPaths.length) {
        const cleanup = await supabaseClient.storage.from("identity-verification").remove(uploadedPaths);
        if (cleanup.error) console.error("Seller evidence cleanup failed:", cleanup.error.message);
      }
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "আবেদন জমা হয়নি");
    } finally {
      setBusy(false);
    }
  }

  const hasOpen = applications.some((application) =>
    application.module === module && ["pending", "under_review", "approved"].includes(application.status)
  );
  const plantNurseryFields = module === "plant_market" && sellerCategory === "nursery_owner";

  return (
    <main className="min-h-screen min-w-0 max-w-full overflow-x-clip bg-[#f5f8f2] text-[#173b2d]">
      <header className="border-b border-[#e1e9df] bg-white">
        <div className="mx-auto flex w-full max-w-5xl min-w-0 items-center justify-between gap-3 px-4 py-3 sm:py-4">
          <BrandLogo href="/dashboard" imageClassName="h-10 w-40"/>
          <Link href="/dashboard" className="text-sm font-bold text-[#126b4f]">ড্যাশবোর্ড</Link>
        </div>
      </header>

      <section className="mx-auto w-full min-w-0 max-w-4xl overflow-x-clip px-4 py-8 sm:py-12">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#52705d]">
          <ArrowLeft size={16}/> ড্যাশবোর্ডে ফিরুন
        </Link>

        <div className="mt-6 w-full min-w-0 max-w-full rounded-[2rem] border border-[#e1e9df] bg-white p-4 shadow-sm sm:p-9">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-[#eaf4eb] p-3 text-[#126b4f]"><ShieldCheck size={25}/></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#a67f25]">বিক্রেতা হওয়ার ধাপ</p>
              <h1 className="mt-1 text-xl font-black leading-tight sm:text-3xl">বিক্রেতা আবেদন ও যাচাই</h1>
            </div>
          </div>
          <p className="mt-4 text-sm leading-7 text-[#637568]">
            একটি account থেকে Marketplace এবং Plant Market-এর জন্য আলাদা আবেদন করা যাবে।
            পরিচয়-সহায়ক নথি, ব্যবসা বা নার্সারির তথ্য AGRIVA যাচাই টিম পর্যালোচনা করবে।
            আবেদন জমা দিলেই বিক্রির অনুমতি পাওয়া যায় না।
          </p>

          <section aria-labelledby="seller-application-steps-title" className="mt-5 rounded-2xl border border-emerald-100 bg-[#f7faf6] p-4 sm:p-5">
            <h2 id="seller-application-steps-title" className="text-base font-black text-[#173b2d]">আবেদন করতে ৪টি সহজ ধাপ</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              <li className="flex gap-3 rounded-xl bg-white p-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-black text-emerald-900">১</span><span><b className="block text-sm">বিক্রির ধরন বাছুন</b><span className="mt-1 block text-xs leading-5 text-slate-600">গাছ ও চারা হলে Plant Market, অন্য কৃষিপণ্য হলে Marketplace বেছে নিন।</span></span></li>
              <li className="flex gap-3 rounded-xl bg-white p-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-black text-emerald-900">২</span><span><b className="block text-sm">যোগাযোগ ও ঠিকানা দিন</b><span className="mt-1 block text-xs leading-5 text-slate-600">মোবাইল নম্বর OTP দিয়ে যাচাই করুন এবং জেলা-উপজেলা নির্বাচন করুন।</span></span></li>
              <li className="flex gap-3 rounded-xl bg-white p-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-black text-emerald-900">৩</span><span><b className="block text-sm">ব্যবসা বা নার্সারির তথ্য দিন</b><span className="mt-1 block text-xs leading-5 text-slate-600">আপনার কাজ, পণ্যের উৎস এবং প্রযোজ্য ব্যবসার তথ্য লিখুন।</span></span></li>
              <li className="flex gap-3 rounded-xl bg-white p-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-black text-emerald-900">৪</span><span><b className="block text-sm">পরিচয় ও সহায়ক নথি দিন</b><span className="mt-1 block text-xs leading-5 text-slate-600">পরিচয়পত্রের প্রয়োজনীয় অংশ এবং প্রযোজ্য সহায়ক নথি আপলোড করুন।</span></span></li>
            </ol>
            <p className="mt-3 text-xs leading-6 text-slate-600">নথি JPG, PNG বা PDF হতে হবে। প্রতিটি ফাইলের সীমা ৫ MB। মোবাইল OTP যাচাই ছাড়া আবেদন জমা দেওয়া যাবে না। আবেদন পর্যালোচনা ও অনুমোদনের পরই সংশ্লিষ্ট মার্কেটে বিক্রির সুবিধা চালু হবে।</p>
          </section>

          {loading ? (
            <div className="py-8 text-sm text-slate-500">
              <LoaderCircle className="mr-2 inline animate-spin" size={17}/>আবেদন লোড হচ্ছে…
            </div>
          ) : (
            <>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => changeModule("plant_market")}
                  aria-pressed={module === "plant_market"}
                  className={"flex items-center gap-3 rounded-2xl border p-4 text-left transition " + (module === "plant_market" ? "border-[#167453] bg-[#eef7ef] ring-1 ring-[#167453]" : "border-slate-200 hover:border-[#9bb8a3]")}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e4f2e6] text-[#167453]"><Sprout size={25}/></span>
                  <span><b className="block">Plant Market</b><span className="mt-1 block text-xs text-slate-500">নার্সারি, উৎপাদক, চারা ও গাছ</span></span>
                </button>
                <button type="button" onClick={() => changeModule("marketplace")}
                  aria-pressed={module === "marketplace"}
                  className={"flex items-center gap-3 rounded-2xl border p-4 text-left transition " + (module === "marketplace" ? "border-[#167453] bg-[#eef7ef] ring-1 ring-[#167453]" : "border-slate-200 hover:border-[#9bb8a3]")}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e4f2e6] text-[#167453]"><Store size={25}/></span>
                  <span><b className="block">Marketplace</b><span className="mt-1 block text-xs text-slate-500">দোকান, পাইকার, ডিলার ও প্রতিষ্ঠান</span></span>
                </button>
              </div>

              <section className="mt-6 rounded-2xl border border-[#e5ece2] p-4" aria-labelledby="application-status-heading">
                <h2 id="application-status-heading" className="font-bold">আপনার আবেদনের অবস্থা</h2>
                {applicationLoadError ? (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4" role="alert">
                    <p className="text-sm font-semibold text-amber-950">আবেদনের তথ্য এখন পাওয়া যাচ্ছে না।</p>
                    <p className="mt-1 text-xs leading-5 text-amber-900">এটি আপনার আবেদন না থাকার প্রমাণ নয়। সংযোগ ঠিক হলে আবার চেষ্টা করুন।</p>
                    <button type="button" onClick={() => {
                      setLoading(true);
                      setMessage("");
                      load().catch((cause: unknown) => {
                        setApplicationLoadError(true);
                        setError(true);
                        setMessage(cause instanceof Error ? cause.message : "আবেদন লোড করা যায়নি");
                      }).finally(() => setLoading(false));
                    }} className="mt-3 min-h-11 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white">আবার চেষ্টা করুন</button>
                  </div>
                ) : applications.length > 0 ? (
                  <div className="mt-3 min-w-0 max-w-full space-y-3">
                    {applications.map((application) => (
                      <article key={application.id} className="rounded-xl border border-[#e8eee5] bg-[#f8faf6] p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold">{application.module === "plant_market" ? "Plant Market" : application.module === "marketplace" ? "Marketplace" : application.module === "employer" ? "নিয়োগদাতা (পুরোনো আবেদন)" : application.module === "transport" ? "পরিবহন সেবাদাতা (পুরোনো আবেদন)" : "Sell Harvest"}</span>
                          <span className="rounded-full bg-[#eaf4eb] px-3 py-1.5 text-xs font-bold">{statusLabel[application.status] || "অবস্থা যাচাই করুন"}</span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600">জমা দেওয়ার তারিখ: {new Date(application.created_at).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" })}</p>
                        {application.status === "pending" && <p className="mt-2 text-xs leading-5 text-slate-600">আপনার আবেদন জমা হয়েছে। যাচাই টিম পর্যালোচনা করলে এখানে নতুন অবস্থা দেখাবে।</p>}
                        {application.status === "under_review" && <p className="mt-2 text-xs leading-5 text-slate-600">আপনার আবেদন যাচাই করা হচ্ছে। আপাতত অপেক্ষা করুন; প্রয়োজন হলে যাচাই টিমের মন্তব্য দেখুন।</p>}
                        {application.status === "approved" && <p className="mt-2 text-xs leading-5 text-emerald-800">আবেদন অনুমোদিত। সংশ্লিষ্ট সেবায় প্রবেশের জন্য আপনার অ্যাকাউন্টে অনুমোদিত সুবিধা কার্যকর আছে কি না, সেবার পেজে যাচাই করুন।</p>}
                        {application.status === "rejected" && <p className="mt-2 text-xs leading-5 text-amber-800">আবেদনটি অনুমোদিত হয়নি। যাচাই টিমের মন্তব্য দেখে কারণ বুঝে নিন; পরবর্তী পদক্ষেপ নিশ্চিত না হলে সহায়তা নিন।</p>}
                        {application.status === "withdrawn" && <p className="mt-2 text-xs leading-5 text-slate-600">এই আবেদন প্রত্যাহার করা হয়েছে। নতুন আবেদন করার আগে সহায়তা নিন।</p>}
                        {application.review_note && <p className="mt-3 w-full rounded-lg bg-white p-3 text-xs leading-5 text-[#8b4a35]">যাচাই টিমের মন্তব্য: {application.review_note}</p>}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl bg-[#f8faf6] p-4">
                    <p className="text-sm font-semibold text-slate-800">এখনো কোনো আবেদন জমা হয়নি।</p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">Plant Market বা Marketplace বেছে প্রয়োজনীয় তথ্য দিয়ে আবেদন শুরু করতে পারেন। আবেদন জমা হলে তার অবস্থা এখানে দেখা যাবে।</p>
                  </div>
                )}
              </section>

              {hasOpen ? (
                <p className="mt-6 rounded-xl bg-[#f7faf5] p-4 text-sm text-[#647568]">
                  এই module-এর জন্য আবেদন জমা আছে অথবা অনুমোদিত। Rejected হলে Admin-এর review note অনুযায়ী সংশোধন করে পুনরায় আবেদন করতে পারবেন।
                </p>
              ) : (
                <form onSubmit={submit} onInvalidCapture={(event) => {
                  const field = event.target as HTMLInputElement;
                  const fieldLabel = field.labels?.[0]?.innerText?.replace(/\*/g, "").trim() || field.name || "একটি বাধ্যতামূলক তথ্য";
                  setError(true);
                  setMessage(field.validity.valueMissing
                    ? fieldLabel + " পূরণ করা হয়নি। এই তথ্যটি পূরণ করে আবার চেষ্টা করুন।"
                    : fieldLabel + " তথ্যটি সঠিক নয়। ইনপুটটি ঠিক করে আবার চেষ্টা করুন।");
                }} className="mt-7 space-y-6">
                  <section className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">ধাপ ১ · বিক্রির ধরন</p>
                    <h2 className="mt-1 text-lg font-black">আপনি কী ধরনের বিক্রেতা?</h2>
                    <label className="mt-4 block text-sm font-semibold">
                      বিক্রেতার ধরন <span className="text-rose-600">*</span>
                      <select name="sellerCategory" value={sellerCategory} onChange={(event) => setSellerCategory(event.target.value)} required
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3">
                        {(module === "plant_market" ? PLANT_MARKET_SELLER_CATEGORIES : MARKETPLACE_SELLER_CATEGORIES).map((category) => (
                          <option key={category.value} value={category.value}>{category.label}</option>
                        ))}
                      </select>
                    </label>
                    <p className="mt-2 text-xs text-[#637568]">
                      {(module === "plant_market" ? PLANT_MARKET_SELLER_CATEGORIES : MARKETPLACE_SELLER_CATEGORIES).find((category) => category.value === sellerCategory)?.description}
                    </p>
                  </section>

                  <section className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">ধাপ ২ · যোগাযোগ ও ঠিকানা</p>
                    <h2 className="mt-1 text-lg font-black">যোগাযোগ ও অবস্থান</h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-semibold">যোগাযোগকারীর নাম <span className="text-rose-600">*</span>
                        <input name="contactName" required maxLength={120} autoComplete="name" className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                      <div className="block min-w-0 text-sm font-semibold">
                        <label htmlFor="seller-contact-phone">মোবাইল নম্বর <span className="text-rose-600">*</span></label>
                        <input id="seller-contact-phone" name="contactPhone" type="tel" required maxLength={30} value={contactPhone}
                          onChange={(event) => {
                            setContactPhone(event.target.value);
                            setPhoneVerified(false);
                            setPhoneOtpSent(false);
                            setPhoneOtp("");
                            setPhoneMessage("");
                            setPhoneError(false);
                          }}
                          placeholder="01XXXXXXXXX" autoComplete="tel" className="mt-2 w-full rounded-xl border p-3"/>
                        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
                          {phoneVerified ? (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><ShieldCheck size={15}/> ফোন নম্বর যাচাই সম্পন্ন</span>
                          ) : (
                            <button type="button" onClick={sendPhoneOtp} disabled={phoneBusy || !contactPhone.trim()}
                              className="rounded-lg bg-[#eaf4eb] px-3 py-2 text-xs font-bold text-[#126b4f] disabled:opacity-50">
                              {phoneBusy ? "অপেক্ষা করুন…" : phoneOtpSent ? "OTP আবার পাঠান" : "SMS OTP পাঠান"}
                            </button>
                          )}
                        </div>
                        {phoneOtpSent && !phoneVerified && (
                          <div className="mt-3 w-full min-w-0 rounded-xl border border-[#b8cbb7] bg-[#f8faf6] p-3">
                            <label htmlFor="seller-phone-otp" className="mb-2 block text-xs font-bold text-[#126b4f]">SMS-এ পাওয়া ৬ ডিজিটের OTP লিখুন</label>
                            <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row">
                            <input id="seller-phone-otp" aria-label="৬ ডিজিটের OTP" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9০-৯]{6}"
                              maxLength={6} value={phoneOtp} onChange={(event) => setPhoneOtp(toLatinDigits(event.target.value).replace(/\D/g, "").slice(0, 6))}
                              placeholder="৬ ডিজিটের OTP" className="w-full min-w-0 flex-1 rounded-xl border bg-white p-3 text-base tracking-[0.25em]"/>
                            <button type="button" onClick={verifyPhoneOtp} disabled={phoneBusy || phoneOtp.length !== 6}
                              className="min-h-11 w-full rounded-xl bg-[#126b4f] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
                              {phoneBusy ? "যাচাই হচ্ছে…" : "কোড যাচাই করুন"}
                            </button>
                            </div>
                            <p className="mt-2 text-xs font-normal text-slate-500">সর্বশেষ SMS-এর কোড ব্যবহার করুন। OTP-এর মেয়াদ শেষ হলে আবার পাঠান।</p>
                          </div>
                        )}
                        <p className="mt-2 text-xs font-normal text-slate-500">আবেদন জমা দেওয়ার আগে এই নম্বরে SMS OTP যাচাই বাধ্যতামূলক।</p>
                        {phoneMessage && <p role="status" aria-live="polite" className={"mt-3 rounded-xl border p-3 text-sm leading-6 " + (phoneError ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800")}>{phoneMessage}</p>}
                      </div>
                      <label className="block text-sm font-semibold">জেলা <span className="text-rose-600">*</span>
                        <select name="district" required value={district} onChange={(event) => { setDistrict(event.target.value); setUpazila(""); }} className="mt-2 w-full rounded-xl border bg-white p-3">
                          <option value="">জেলা নির্বাচন করুন</option>
                          {BANGLADESH_LOCATIONS.divisions.flatMap((division) => division.districts).map((item) => (
                            <option key={item.nameEn} value={item.name}>{item.name} ({item.nameEn})</option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm font-semibold">থানা / উপজেলা <span className="text-rose-600">*</span>
                        <select name="upazila" required value={upazila} onChange={(event) => setUpazila(event.target.value)} disabled={!district} className="mt-2 w-full rounded-xl border bg-white p-3 disabled:bg-slate-100">
                          <option value="">{district ? "থানা / উপজেলা নির্বাচন করুন" : "আগে জেলা নির্বাচন করুন"}</option>
                          {BANGLADESH_LOCATIONS.divisions.flatMap((division) => division.districts).find((item) => item.name === district)?.upazilas.map((item) => (
                            <option key={item.nameEn} value={item.name}>{item.name} ({item.type === "thana" ? "থানা" : "উপজেলা"} · {item.nameEn})</option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm font-semibold sm:col-span-2">
                        {module === "marketplace" ? "ব্যবসা / দোকানের পূর্ণ ঠিকানা" : "বাড়ি / নার্সারি / কার্যক্রমের পূর্ণ ঠিকানা"} <span className="text-rose-600">*</span>
                        <textarea name="fullAddress" required minLength={5} maxLength={500} rows={2} placeholder="গ্রাম / মহল্লা, ইউনিয়ন / ওয়ার্ড, রোড ও বাড়ির নম্বর লিখুন" className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                    </div>
                  </section>

                  {module === "marketplace" ? (
                    <section className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">ধাপ ৩ · ব্যবসা ও পণ্যের তথ্য</p>
                      <h2 className="mt-1 text-lg font-black">প্রতিষ্ঠান ও পণ্যের তথ্য</h2>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-semibold sm:col-span-2">প্রতিষ্ঠান / দোকানের নাম <span className="text-rose-600">*</span>
                          <input name="organizationName" required maxLength={180} className="mt-2 w-full rounded-xl border p-3"/>
                        </label>
                        <label className="block text-sm font-semibold">Trade License / নিবন্ধন নম্বর (যদি প্রযোজ্য হয়)
                          <input name="tradeLicense" maxLength={100} className="mt-2 w-full rounded-xl border p-3"/>
                        </label>
                        <label className="block text-sm font-semibold">Website / ব্যবসায়িক পেজ (ঐচ্ছিক)
                          <input name="website" type="url" maxLength={300} placeholder="https://example.com" className="mt-2 w-full rounded-xl border p-3"/>
                        </label>
                        <label className="block text-sm font-semibold sm:col-span-2">আপনার ব্যবসা সম্পর্কে সংক্ষেপে লিখুন <span className="text-xs font-normal text-slate-500">(ঐচ্ছিক)</span>
                          <textarea name="businessDescription" maxLength={2000} rows={3} placeholder="আপনার পণ্য, সেবা বা ব্যবসার ধরন সম্পর্কে লিখতে পারেন" className="mt-2 w-full rounded-xl border p-3"/>
                        </label>
                      </div>
                    </section>
                  ) : (
                    <section className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">ধাপ ৩ · নার্সারি ও উৎপাদনের তথ্য</p>
                      <h2 className="mt-1 text-lg font-black">গাছ, নার্সারি ও উৎপাদনের তথ্য</h2>
                      {plantNurseryFields && (
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <label className="block text-sm font-semibold">নার্সারির নাম <span className="text-rose-600">*</span>
                            <input name="nurseryName" required maxLength={180} className="mt-2 w-full rounded-xl border p-3"/>
                          </label>
                          <label className="block text-sm font-semibold">নার্সারির ঠিকানা / অবস্থান <span className="text-rose-600">*</span>
                            <input name="nurseryAddress" required maxLength={300} className="mt-2 w-full rounded-xl border p-3"/>
                          </label>
                        </div>
                      )}
                      <fieldset className="mt-4">
                        <legend className="text-sm font-semibold">কী ধরনের গাছ বা পণ্য নিয়ে কাজ করেন? <span className="text-rose-600">*</span></legend>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {PLANT_GARDENING_TYPES.map((type) => (
                            <label key={type.value} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm">
                              <input type="checkbox" name="gardeningTypes" value={type.value} className="h-4 w-4 accent-[#167453]"/>
                              {type.label}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <label className="mt-4 block text-sm font-semibold">আপনার উৎপাদন / সংগ্রহ / বিক্রির ধরন <span className="text-rose-600">*</span>
                        <select name="operatingModel" required className="mt-2 w-full rounded-xl border bg-white p-3">
                          <option value="">নির্বাচন করুন</option>
                          {OPERATING_MODELS.map((model) => <option key={model.value} value={model.value}>{model.label}</option>)}
                        </select>
                      </label>
                      <label className="mt-4 block text-sm font-semibold">আপনার অভিজ্ঞতা ও কাজের বিবরণ <span className="text-xs font-normal text-slate-500">(ঐচ্ছিক)</span>
                        <textarea name="experienceNote" maxLength={2000} rows={3} placeholder="কতদিন ধরে কাজ করছেন বা কীভাবে গাছ উৎপাদন/সংগ্রহ করেন—ইচ্ছা হলে লিখুন" className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                    </section>
                  )}

                  <section className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">ধাপ ৪ · পণ্যের উৎস ও সহায়ক নথি</p>
                    <h2 className="mt-1 text-lg font-black">পণ্যের উৎস ও সহায়ক নথি</h2>
                    <label className="mt-4 block text-sm font-semibold">পণ্য কোথা থেকে সংগ্রহ / উৎপাদন করেন? <span className="text-rose-600">*</span>
                      <textarea name="sourceDeclaration" required minLength={20} maxLength={2000} rows={3} placeholder="নিজস্ব উৎপাদন, নার্সারি, সরবরাহকারী বা ব্র্যান্ডের তথ্য লিখুন..." className="mt-2 w-full rounded-xl border p-3"/>
                    </label>
                    <div className="mt-4 w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-dashed border-[#b8cbb7] bg-[#f8faf6] p-3 sm:p-4">
                      <label className="block text-sm font-semibold">পরিচয়পত্রের ধরন <span className="text-rose-600">*</span>
                        <select value={identityDocumentType} onChange={(event) => { setIdentityDocumentType(event.target.value); setFiles([]); }} className="mt-2 w-full rounded-xl border bg-white p-3">
                          <option value="nid">জাতীয় পরিচয়পত্র (NID)</option>
                          <option value="passport">পাসপোর্ট</option>
                          <option value="driving_license">ড্রাইভিং লাইসেন্স</option>
                          <option value="birth_registration">জন্ম নিবন্ধন সনদ</option>
                        </select>
                      </label>
                      {identityDocumentType === "nid" ? (
                        <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="block min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold">
                            <span className="flex items-center gap-2"><FileUp size={17}/> NID — সামনের অংশ <span className="text-rose-600">*</span></span>
                            <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "nid_front")} className="mt-3 block w-full max-w-full min-w-0 text-xs"/>
                            <span className="mt-2 block text-xs font-normal text-slate-500">{files.some((item) => item.type === "nid_front") ? "ফাইল নির্বাচন করা হয়েছে" : "সামনের অংশের ছবি/PDF নির্বাচন করুন"}</span>
                          </label>
                          <label className="block min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold">
                            <span className="flex items-center gap-2"><FileUp size={17}/> NID — পেছনের অংশ <span className="text-rose-600">*</span></span>
                            <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "nid_back")} className="mt-3 block w-full max-w-full min-w-0 text-xs"/>
                            <span className="mt-2 block text-xs font-normal text-slate-500">{files.some((item) => item.type === "nid_back") ? "ফাইল নির্বাচন করা হয়েছে" : "পেছনের অংশের ছবি/PDF নির্বাচন করুন"}</span>
                          </label>
                        </div>
                      ) : (
                        <label className="mt-4 block rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold">
                          <span className="flex items-center gap-2"><FileUp size={17}/> বিকল্প পরিচয়পত্রের ফাইল <span className="text-rose-600">*</span></span>
                          <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "alternate_identity")} className="mt-3 block w-full text-xs"/>
                        </label>
                      )}
                      <label className="mt-4 block text-sm font-semibold">
                        <span className="flex items-center gap-2"><FileUp size={18}/> ঐচ্ছিক সহায়ক নথি (সর্বোচ্চ ৫টি মোট, প্রতিটি ৫ MB)</span>
                        <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={(event) => changeFiles(event.target.files)} className="mt-3 block w-full text-xs"/>
                      </label>
                      <p className="mt-2 text-xs font-normal text-slate-500">JPG, PNG বা PDF। NID-এর দুই অংশ বা বিকল্প পরিচয়পত্র আলাদা ইনপুটে দিন। পাশাপাশি ট্রেড লাইসেন্স, কৃষক কার্ড, কৃষি অফিসের প্রত্যয়নপত্র বা নার্সারির প্রমাণ ঐচ্ছিকভাবে যুক্ত করতে পারেন। নথি private storage-এ থাকবে; public URL তৈরি হবে না।</p>
                      {files.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {files.map((item, index) => (
                            <div key={item.file.name + item.file.size + index} className="grid w-full min-w-0 max-w-full grid-cols-1 gap-2 overflow-hidden rounded-xl border border-[#e3ebe0] bg-white p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center">
                              <span title={item.file.name} className="w-full min-w-0 max-w-full break-all text-xs font-medium [overflow-wrap:anywhere]">{item.file.name}</span>
                              <select aria-label={item.file.name + " document type"} value={item.type} onChange={(event) => changeEvidenceType(index, event.target.value)} className="min-h-10 w-full min-w-0 max-w-full rounded-lg border p-2 text-xs">
                                {SELLER_EVIDENCE_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                              </select>
                              <button type="button" onClick={() => removeFile(index)} aria-label="Remove file" className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                                <Trash2 size={14}/> মুছে ফেলুন
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>

                  <label className="flex items-start gap-3 rounded-xl border border-[#e5ece2] bg-[#f8faf6] p-4 text-sm leading-6">
                    <input type="checkbox" name="policyAccepted" required className="mt-1 h-4 w-4 shrink-0 accent-[#167453]"/>
                    <span>আমি নিশ্চিত করছি যে দেওয়া তথ্য সঠিক, পণ্যের উৎস সম্পর্কে সত্য তথ্য দিয়েছি এবং AGRIVA-এর seller ও marketplace policies মেনে চলব। <span className="text-rose-600">*</span></span>
                  </label>

                  {(!phoneVerified || files.length === 0 || (identityDocumentType === "nid" && (!files.some((item) => item.type === "nid_front") || !files.some((item) => item.type === "nid_back"))) || (identityDocumentType !== "nid" && !files.some((item) => item.type === "alternate_identity"))) && (
                    <section id="seller-phone-verification-required" aria-live="polite" className="w-full min-w-0 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                      <p className="font-bold">আবেদন জমা হচ্ছে না কেন?</p>
                      <p className="mt-1 text-xs text-amber-900">আবেদন জমা দেওয়ার আগে নিচের বিষয়গুলো সম্পন্ন করুন:</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {!phoneVerified && <li><b>মোবাইল নম্বর যাচাই হয়নি:</b> SMS OTP পাঠিয়ে ৬ ডিজিটের কোড Verify করুন।</li>}
                        {files.length === 0 && <li><b>কোনো পরিচয়/সহায়ক নথি আপলোড হয়নি:</b> প্রয়োজনীয় ডকুমেন্ট নির্বাচন করুন।</li>}
                        {identityDocumentType === "nid" && !files.some((item) => item.type === "nid_front") && <li><b>NID-এর সামনের অংশ নেই:</b> সামনের পাশের ছবি আলাদাভাবে আপলোড করুন।</li>}
                        {identityDocumentType === "nid" && !files.some((item) => item.type === "nid_back") && <li><b>NID-এর পেছনের অংশ নেই:</b> পেছনের পাশের ছবি আলাদাভাবে আপলোড করুন।</li>}
                        {identityDocumentType !== "nid" && !files.some((item) => item.type === "alternate_identity") && <li><b>বিকল্প পরিচয়পত্র নেই:</b> পরিচয়পত্রের পরিষ্কার ছবি বা PDF আপলোড করুন।</li>}
                      </ul>
                    </section>
                  )}
                  <button type="submit" disabled={busy || !phoneVerified} aria-describedby={!phoneVerified ? "seller-phone-verification-required" : undefined}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#126b4f] px-5 py-3 font-bold text-white transition hover:bg-[#0f5942] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600">
                    {busy ? <LoaderCircle className="animate-spin" size={18}/> : <ShieldCheck size={18}/>}
                    {busy ? "আবেদন জমা হচ্ছে…" : "আবেদন জমা দিন"}
                  </button>
                  <p className="text-center text-xs leading-5 text-[#7a897e]">{phoneVerified ? "আবেদন জমা দেওয়ার পর প্রশাসনিক পর্যালোচনা সম্পন্ন হলে বিক্রেতা সুবিধা চালু হবে।" : "আবেদন জমা দেওয়ার আগে মোবাইল নম্বরের OTP যাচাই সম্পন্ন করুন।"}</p>
                </form>
              )}
            </>
          )}

          {message && <p role="status" aria-live="polite" className={"mt-4 rounded-xl p-3 text-sm " + (error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800")}>{message}</p>}
        </div>
      </section>
    </main>
  );
}
