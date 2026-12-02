"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, FileUp, LoaderCircle, ShieldCheck, Trash2 } from "lucide-react";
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

type Module = "plant_market" | "marketplace" | "sell_harvest" | "transport" | "farm_management" | "employer";
const ALL_SELLER_MODULES: Module[] = ["plant_market", "marketplace", "sell_harvest", "transport", "farm_management", "employer"];
const SELLER_MODULE_LABELS: Record<Module, string> = {
  plant_market: "Plant Market — গাছ, চারা ও নার্সারি", marketplace: "Marketplace — কৃষি পণ্য ও ব্যবসা",
  sell_harvest: "Sell Harvest — নিজের ফসল বিক্রি", transport: "Transport — কৃষিপণ্য পরিবহন সেবা",
  farm_management: "Farm Management — খামার পরিচালনা", employer: "Employer — কর্মী নিয়োগ ও প্রতিষ্ঠান",
};
type Application = { id: string; module: Module; status: string; review_note: string | null; applicant_data?: Record<string, unknown>; events?: { id: string; event_type: string; note: string | null; created_at: string }[]; created_at: string };
type EvidenceFile = { file: File; type: string };

const MAX_EVIDENCE_FILES = 20;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_EVIDENCE_BYTES = 50 * 1024 * 1024;

function evidenceMimeType(file: File): string | null {
  const extension = file.name.toLowerCase().split(".").pop() || "";
  const byExtension: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    heic: "image/heic",
    heif: "image/heif",
    pdf: "application/pdf",
  };
  const inferred = byExtension[extension];
  if (!inferred) return null;
  if (!file.type || file.type === "application/octet-stream") return inferred;
  if (file.type === inferred || (inferred === "image/jpeg" && file.type === "image/pjpeg")) return inferred;
  return null;
}

const statusLabel: Record<string, string> = {
  pending: "পর্যালোচনার অপেক্ষায়",
  under_review: "পর্যালোচনা চলছে",
  approved: "অনুমোদিত",
  rejected: "প্রত্যাখ্যাত",
  needs_correction: "সংশোধন প্রয়োজন",
  withdrawn: "প্রত্যাহার করা হয়েছে",
};

function toBangladeshE164(value: string): string | null {
  const compact = value.trim().replace(/[\s()-]/g, "");
  if (/^\+8801[3-9]\d{8}$/.test(compact)) return compact;
  if (/^8801[3-9]\d{8}$/.test(compact)) return "+" + compact;
  if (/^01[3-9]\d{8}$/.test(compact)) return "+88" + compact;
  return null;
}

const defaultCategory = (selectedModule: Module) =>
  selectedModule === "plant_market" ? "hobby_gardener" : "retailer";

export default function IdentityVerificationPage() {
  const router = useRouter();
  const [module, setModule] = useState<Module>("plant_market");
  const [pilotModules, setPilotModules] = useState<Module[]>(ALL_SELLER_MODULES);
  const [pilotEnabled, setPilotEnabled] = useState(false);
  const [pilotReady, setPilotReady] = useState(false);
  const [sellerCategory, setSellerCategory] = useState<string>("hobby_gardener");
  const [sellerLevel, setSellerLevel] = useState<"basic" | "verified_business">("basic");
  const [step, setStep] = useState(1);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState("");
  const [draftData, setDraftData] = useState<Record<string, unknown> | null>(null);
  const [profilePrefill, setProfilePrefill] = useState<{ name: string; phone: string } | null>(null);
  const [editingApplicationId, setEditingApplicationId] = useState<string | null>(null);
  const [existingEvidencePaths, setExistingEvidencePaths] = useState<string[]>([]);
  const [existingEvidenceTypes, setExistingEvidenceTypes] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [identityDocumentType, setIdentityDocumentType] = useState("nid");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingEvidenceId, setUploadingEvidenceId] = useState<string | null>(null);
  const [draftSaving, setDraftSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [contactPhone, setContactPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [phoneBusy, setPhoneBusy] = useState(false);

  const load = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    const { data: { user } } = await supabase.auth.getUser();
    const normalizedAuthPhone = user?.phone ? toBangladeshE164(user.phone) : null;
    if (normalizedAuthPhone) setContactPhone(normalizedAuthPhone);
    const pilotResponse = await fetch("/api/identity/pilot-access", { cache: "no-store" });
    const pilotData = await pilotResponse.json();
    if (!pilotResponse.ok) throw new Error(pilotData.error || "Pilot access could not be verified");
    const allowed = Array.isArray(pilotData.allowed_modules)
      ? pilotData.allowed_modules.filter((value: unknown): value is Module => ALL_SELLER_MODULES.includes(value as Module))
      : [];
    setPilotModules(allowed);
    setPilotEnabled(pilotData.pilot_enabled === true);
    setPilotReady(true);
    if (allowed.length && !allowed.includes(module)) {
      setModule(allowed[0]);
      setSellerCategory(defaultCategory(allowed[0]));
      setSellerLevel(allowed[0] === "marketplace" ? "verified_business" : "basic");
    }
    const confirmedPhone = user?.phone_confirmed_at && normalizedAuthPhone ? normalizedAuthPhone : null;
    setVerifiedPhone(confirmedPhone);
    setPhoneVerified(Boolean(confirmedPhone));
    const response = await fetch("/api/identity/applications", { cache: "no-store" });
    if (response.status === 401) {
      router.push("/login?next=/account/verification");
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "আবেদন লোড করা যায়নি");
    setApplications(data.applications || []);
  }, [router]);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      if (!active) return;
      setError(true);
      setMessage("আবেদন লোড হতে বেশি সময় লাগছে। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।");
      setLoading(false);
    }, 15000);
    load().catch((cause: unknown) => {
      if (!active) return;
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "আবেদন লোড করা যায়নি");
    }).finally(() => {
      window.clearTimeout(timeout);
      if (active) setLoading(false);
    });
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [load]);

  useEffect(() => {
    if (!pilotReady) return;
    const requested = new URLSearchParams(window.location.search).get("module");
    const supportedModules = pilotModules;
    if (requested && supportedModules.includes(requested as Module)) {
      const selectedModule = requested as Module;
      setModule(selectedModule);
      setSellerCategory(defaultCategory(selectedModule));
      setSellerLevel(selectedModule === "marketplace" ? "verified_business" : "basic");
    }
  }, [pilotReady, pilotModules]);

  useEffect(() => {
    let active = true;
    fetch(`/api/identity/drafts?module=${module}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Draft could not be loaded");
        if (!active) return;
        if (data.prefill) setProfilePrefill({ name: data.prefill.name || "", phone: data.prefill.phone || "" });
        const draft = data.draft?.draft_data;
        setDraftData(draft && typeof draft === "object" ? draft : null);
        setDraftSavedAt(data.draft?.updated_at || null);
      })
      .catch(() => { if (active) setDraftNotice("আগের Draft লোড করা যায়নি। আবার চেষ্টা করুন।"); });
    return () => { active = false; };
  }, [module]);

  useEffect(() => {
    const form = formRef.current;
    if (!form || !draftData || loading) return;
    for (const [name, value] of Object.entries(draftData)) {
      const field = form.elements.namedItem(name);
      if (!field) continue;
      if (name === "contactPhone" && typeof value === "string") {
        setContactPhone(value);
        setPhoneVerified(Boolean(verifiedPhone && toBangladeshE164(value) === verifiedPhone));
      }
      if (name === "district" && typeof value === "string") setDistrict(value);
      if (name === "upazila" && typeof value === "string") setUpazila(value);
      if (name === "sellerCategory" && typeof value === "string") setSellerCategory(value);
      if (name === "sellerLevel" && (value === "basic" || value === "verified_business")) setSellerLevel(value);
      if (name === "identityDocumentType" && typeof value === "string") setIdentityDocumentType(value);

      // Restore checkbox groups by querying the actual controls. FormData/DOM namedItem
      // can return a single element instead of a RadioNodeList in some browser states,
      // which previously left saved multi-select values unchecked after a reload.
      const checkboxControls = Array.from(form.elements).filter(
        (control): control is HTMLInputElement =>
          control instanceof HTMLInputElement && control.type === "checkbox" && control.name === name,
      );
      if (checkboxControls.length > 0) {
        const values = new Set(
          Array.isArray(value) ? value.map(String) : value === true ? ["on"] : [String(value ?? "")],
        );
        for (const input of checkboxControls) input.checked = values.has(input.value || "on");
        continue;
      }

      if (field instanceof RadioNodeList) {
        const values = new Set(Array.isArray(value) ? value.map(String) : [String(value)]);
        for (const control of Array.from(field)) {
          const input = control as HTMLInputElement;
          if (input.type === "radio") input.checked = values.has(input.value);
        }
      } else if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) {
        if (field.type !== "file") field.value = Array.isArray(value) ? String(value[0] || "") : String(value ?? "");
      }
    }
    setDraftNotice("আপনার আগের Draft ফিরিয়ে আনা হয়েছে। প্রয়োজন হলে তথ্য পরিবর্তন করুন।");
  }, [draftData, loading, verifiedPhone, editingApplicationId]);

  async function saveDraft() {
    const form = formRef.current;
    if (!form || draftSaving) return;
    setDraftSaving(true);
    try {
      const draft: Record<string, unknown> = { module, sellerLevel, identityDocumentType };
      const grouped = new Map<string, string[]>();
      for (const element of Array.from(form.elements)) {
        const field = element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
        if (!field.name || field.type === "file") continue;
        if (field instanceof HTMLInputElement && field.type === "checkbox") {
          if (field.checked) grouped.set(field.name, [...(grouped.get(field.name) || []), field.value || "on"]);
          else if (field.name === "policyAccepted") draft.policyAccepted = false;
        } else {
          draft[field.name] = field.value;
        }
      }
      for (const [name, values] of grouped) draft[name] = name === "policyAccepted" ? true : values;
      draft.sellerCategory = sellerCategory;
      draft.district = district;
      draft.upazila = upazila;
      const response = await fetch("/api/identity/drafts", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ module, draftData: draft }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Draft save failed");
      setDraftData(draft);
      setDraftSavedAt(result.draft.updated_at);
      setDraftNotice("আপনার ফর্মের তথ্য নিরাপদে Draft হিসেবে সংরক্ষণ হয়েছে। নির্বাচিত ছবি/PDF নিরাপত্তার কারণে Draft-এ আপলোড করা হয়নি; পরে আবেদন জমা দেওয়ার সময় আবার নির্বাচন করুন।");
      setError(false);
      setMessage("");
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "Draft সংরক্ষণ করা যায়নি";
      setDraftNotice("Draft সংরক্ষণ হয়নি। " + reason);
      setError(true);
      setMessage("Draft সংরক্ষণ করা যায়নি। তথ্য আবার চেষ্টা করুন; সমস্যা থাকলে support-এ জানান।");
    } finally {
      setDraftSaving(false);
    }
  }

  useEffect(() => {
    const form = formRef.current;
    if (!form || loading || draftData || !profilePrefill) return;
    const nameField = form.elements.namedItem("contactName") as HTMLInputElement | null;
    const phoneField = form.elements.namedItem("contactPhone") as HTMLInputElement | null;
    if (nameField && !nameField.value) nameField.value = profilePrefill.name;
    if (phoneField && !contactPhone) setContactPhone(profilePrefill.phone);
  }, [profilePrefill, loading, draftData, contactPhone]);

  async function sendPhoneOtp() {
    const phone = toBangladeshE164(contactPhone);
    if (!phone) {
      setError(true);
      setMessage("সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।");
      return;
    }
    setPhoneBusy(true);
    setError(false);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("আবার লগইন করে ফোন নম্বর যাচাই করুন।");
      if (toBangladeshE164(user.phone || "") === phone && user.phone_confirmed_at) {
        setPhoneVerified(true);
        setPhoneOtpSent(false);
        setMessage("এই ফোন নম্বরটি আগে থেকেই যাচাইকৃত।");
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
      setMessage("আপনার নম্বরে ৬ ডিজিটের OTP পাঠানো হয়েছে।");
    } catch (cause) {
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "OTP পাঠানো যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setPhoneBusy(false);
    }
  }

  async function verifyPhoneOtp() {
    const phone = toBangladeshE164(contactPhone);
    if (!phone || !/^[0-9]{6}$/.test(phoneOtp.trim())) {
      setError(true);
      setMessage("৬ ডিজিটের সঠিক OTP লিখুন।");
      return;
    }
    setPhoneBusy(true);
    setError(false);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone, token: phoneOtp.trim(), type: "phone_change",
      });
      if (verifyError) throw verifyError;
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user || toBangladeshE164(user.phone || "") !== phone || !user.phone_confirmed_at) {
        throw new Error("ফোন নম্বর যাচাই নিশ্চিত করা যায়নি। আবার চেষ্টা করুন।");
      }
      setVerifiedPhone(phone);
      setVerifiedPhone(phone);
      setPhoneVerified(true);
      setPhoneOtpSent(false);
      setPhoneOtp("");
      setMessage("ফোন নম্বর যাচাই সম্পন্ন হয়েছে।");
    } catch (cause) {
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "OTP যাচাই হয়নি। সঠিক কোড দিয়ে আবার চেষ্টা করুন।");
    } finally {
      setPhoneBusy(false);
    }
  }

  function changeModule(next: Module) {
    setModule(next);
    setSellerCategory(defaultCategory(next));
    setSellerLevel(next === "marketplace" ? "verified_business" : "basic");
    setFiles([]);
    setStep(1);
    setEditingApplicationId(null);
    setExistingEvidencePaths([]);
    setExistingEvidenceTypes([]);
    setDraftData(null);
    setDraftSavedAt(null);
    formRef.current?.reset();
    setDistrict("");
    setUpazila("");
    setIdentityDocumentType("nid");
    setMessage("");
    setError(false);
  }

  function changeIdentityFile(selected: File | null, type: "nid_front" | "nid_back" | "alternate_identity") {
    if (!selected) return;
    // Use the latest state so rapid mobile camera/gallery selections cannot overwrite
    // the previously selected side of the identity document.
    setFiles((current) => {
      const withoutPrevious = current.filter((item) => item.type !== type);
      if (existingEvidencePaths.length + withoutPrevious.length >= MAX_EVIDENCE_FILES) return current;
      return [...withoutPrevious, { file: selected, type }];
    });
    setError(false);
    setMessage("");
  }

  function changeFiles(selected: FileList | null) {
    const chosen = Array.from(selected || []);
    if (!chosen.length) return;
    if (existingEvidencePaths.length + files.length + chosen.length > MAX_EVIDENCE_FILES) {
      setError(true);
      setMessage(`সর্বোচ্চ ${MAX_EVIDENCE_FILES}টি নথি যোগ করা যাবে। ${MAX_EVIDENCE_FILES - files.length}টি পর্যন্ত আরও যোগ করতে পারবেন।`);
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

  async function addApplicationEvidence(applicationId: string, selected: FileList | null) {
    const chosen = Array.from(selected || []);
    if (!chosen.length) return;
    if (chosen.length > MAX_EVIDENCE_FILES || chosen.some((file) => !evidenceMimeType(file) || file.size <= 0 || file.size > MAX_FILE_BYTES) ||
      chosen.reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL_EVIDENCE_BYTES) {
      setError(true);
      setMessage("JPG, PNG, WebP, HEIC, HEIF বা PDF দিন; প্রতিটি ফাইল ১০ MB এবং এই আপলোড সর্বোচ্চ ৫০ MB হতে পারবে।");
      return;
    }
    setUploadingEvidenceId(applicationId);
    const supabase = createSupabaseBrowserClient();
    const auth = await supabase.auth.getUser();
    if (auth.error || !auth.data.user) {
      router.push("/login?next=/account/verification");
      setUploadingEvidenceId(null);
      return;
    }
    const paths: string[] = [];
    try {
      for (const file of chosen) {
        const extension = file.name.toLowerCase().split(".").pop() || "";
        const contentType = evidenceMimeType(file);
        if (!contentType) throw new Error("Unsupported document format");
        const path = auth.data.user.id + "/" + crypto.randomUUID() + "." + extension;
        const uploaded = await supabase.storage.from("identity-verification").upload(path, file, { upsert: false, contentType });
        if (uploaded.error) throw new Error(uploaded.error.message);
        paths.push(path);
      }
      const response = await fetch(`/api/identity/applications/${applicationId}/evidence`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ paths, types: chosen.map(() => "other") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "নথি যোগ করা যায়নি");
      setMessage(`${paths.length}টি নতুন নথি আবেদনে যুক্ত হয়েছে।`);
      setError(false);
      await load();
    } catch (cause) {
      if (paths.length) {
        const cleanup = await supabase.storage.from("identity-verification").remove(paths);
        if (cleanup.error) console.error("Additional evidence cleanup failed:", cleanup.error.message);
      }
      setError(true);
      setMessage(cause instanceof Error ? cause.message : "নথি যোগ করা যায়নি");
    } finally {
      setUploadingEvidenceId(null);
    }
  }

  function startCorrection(application: Application) {
    const data = application.applicant_data || {};
    const mapped: Record<string, unknown> = {
      sellerCategory: data.seller_category, sellerLevel: data.seller_level || "basic",
      contactName: data.contact_name, contactPhone: data.contact_phone, district: data.district,
      upazila: data.upazila, fullAddress: data.full_address,
      identityDocumentType: data.identity_document_type || "nid", sourceDeclaration: data.source_declaration,
      policyAccepted: true, gardeningTypes: data.gardening_types || [], experienceNote: data.experience_note,
      operatingModel: data.operating_model, nurseryName: data.nursery_name, nurseryAddress: data.nursery_address,
      organizationName: data.organization_name, tradeLicense: data.trade_license, website: data.website,
      businessDescription: data.business_description, farmingTypes: data.farming_types || [],
      farmDescription: data.farm_description, serviceArea: data.service_area, vehicleTypes: data.vehicle_types || [],
      farmName: data.farm_name, farmSize: data.farm_size,
    };
    setModule(application.module);
    setSellerCategory(typeof data.seller_category === "string" ? data.seller_category : defaultCategory(application.module));
    setSellerLevel(data.seller_level === "verified_business" ? "verified_business" : "basic");
    setIdentityDocumentType(typeof data.identity_document_type === "string" ? data.identity_document_type : "nid");
    setDistrict(typeof data.district === "string" ? data.district : "");
    setUpazila(typeof data.upazila === "string" ? data.upazila : "");
    setExistingEvidencePaths(Array.isArray(data.evidence_paths) ? data.evidence_paths.filter((item): item is string => typeof item === "string") : []);
    setExistingEvidenceTypes(Array.isArray(data.evidence_types) ? data.evidence_types.filter((item): item is string => typeof item === "string") : []);
    setFiles([]);
    setEditingApplicationId(application.id);
    setDraftData(mapped);
    setStep(1);
    setMessage("Admin-এর নির্দেশনা অনুযায়ী তথ্য সংশোধন করুন। আগের Private evidence সংরক্ষিত আছে; প্রয়োজন হলে নতুন নথি নির্বাচন করুন।");
    setError(false);
  }

  function nextStep() {
    const form = formRef.current;
    const invalid = form?.querySelector<HTMLElement>(`[data-onboarding-step="${step}"] :invalid`);
    if (invalid) {
      (invalid as HTMLInputElement).reportValidity?.();
      return;
    }
    if (step === 3) {
      const requiredGroup = module === "plant_market" ? "gardeningTypes" :
        module === "sell_harvest" ? "farmingTypes" : module === "employer" ? "hiringTypes" : null;
      if (requiredGroup && !form?.querySelector(`input[name="${requiredGroup}"]:checked`)) {
        setError(true);
        setMessage("অন্তত একটি ধরন নির্বাচন করুন।");
        return;
      }
    }
    if (step === 4 && sellerLevel === "verified_business" && ["plant_market","marketplace"].includes(module)) {
      const allowedProof = module === "marketplace"
        ? ["trade_license","business_registration"]
        : ["trade_license","business_registration","nursery_registration","dealer_authorization","agriculture_certificate"];
      const availableTypes = [...existingEvidenceTypes, ...files.map((item) => item.type)];
      if (!availableTypes.some((type) => allowedProof.includes(type))) {
        setError(true);
        setMessage("Verified Business Seller হওয়ার জন্য একটি ব্যবসায়িক / নিবন্ধন সহায়ক নথি যুক্ত করুন।");
        return;
      }
    }
    setStep((current) => Math.min(4, current + 1));
    setMessage("");
    setError(false);
  }

  function previousStep() {
    setStep((current) => Math.max(1, current - 1));
    setMessage("");
    setError(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (busy) return;
    const wasCorrection = Boolean(editingApplicationId);
    if (["plant_market", "marketplace"].includes(module) && !phoneVerified) {
      setStep(2);
      setError(true);
      setMessage("আবেদন জমা দেওয়ার আগে মোবাইল নম্বর SMS OTP দিয়ে যাচাই করুন।");
      return;
    }
    for (let currentStep = 1; currentStep <= 4; currentStep += 1) {
      const invalid = formElement.querySelector<HTMLElement>(`[data-onboarding-step="${currentStep}"] :invalid`);
      if (invalid) {
        setStep(currentStep);
        setError(true);
        setMessage("এই ধাপের প্রয়োজনীয় তথ্য পূরণ করুন।");
        requestAnimationFrame(() => (invalid as HTMLInputElement).reportValidity?.());
        return;
      }
    }
    if (sellerLevel === "verified_business" && ["plant_market","marketplace"].includes(module)) {
      const allowedProof = module === "marketplace"
        ? ["trade_license","business_registration"]
        : ["trade_license","business_registration","nursery_registration","dealer_authorization","agriculture_certificate"];
      const availableTypes = [...existingEvidenceTypes, ...files.map((item) => item.type)];
      if (!availableTypes.some((type) => allowedProof.includes(type))) {
        setStep(4);
        setError(true);
        setMessage("Verified Business Seller হওয়ার জন্য একটি ব্যবসায়িক / নিবন্ধন সহায়ক নথি যুক্ত করুন।");
        return;
      }
    }
    if (files.length < 1 && existingEvidencePaths.length === 0) {
      setError(true);
      setMessage(`কমপক্ষে ১টি এবং সর্বোচ্চ ${MAX_EVIDENCE_FILES}টি নথি নির্বাচন করুন।`);
      return;
    }
    if (existingEvidencePaths.length + files.length > MAX_EVIDENCE_FILES) {
      setError(true);
      setMessage(`এই আবেদনে সর্বোচ্চ ${MAX_EVIDENCE_FILES}টি নথি রাখা যাবে।`);
      return;
    }
    const totalBytes = files.reduce((sum, item) => sum + item.file.size, 0);
    if (files.some((item) => item.file.size <= 0 || item.file.size > MAX_FILE_BYTES) || totalBytes > MAX_TOTAL_EVIDENCE_BYTES) {
      setError(true);
      setMessage("প্রতি ফাইল সর্বোচ্চ ১০ MB এবং সব ফাইল মিলিয়ে সর্বোচ্চ ৫০ MB হতে পারবে।");
      return;
    }

    const requiredIdentityEvidence = identityDocumentType === "nid" ? ["nid_front", "nid_back"] : ["alternate_identity"];
    const availableEvidenceTypes = [...existingEvidenceTypes, ...files.map((item) => item.type)];
    if (!requiredIdentityEvidence.every((type) => availableEvidenceTypes.includes(type))) {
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

      const evidencePaths: string[] = [...existingEvidencePaths];
      // Limit concurrency: six simultaneous Storage uploads can stall the
      // gateway on mobile connections and isolated Supabase test instances.
      const uploadResults: PromiseSettledResult<string>[] = [];
      // Keep one upload in flight: the isolated Storage gateway intermittently
      // stalls even with two concurrent requests during authenticated E2E runs.
      const uploadBatchSize = 1;
      for (let offset = 0; offset < files.length; offset += uploadBatchSize) {
        const batch = await Promise.allSettled(files.slice(offset, offset + uploadBatchSize).map(async (item, batchIndex) => {
          const extension = item.file.name.toLowerCase().split(".").pop() || "";
          const contentType = evidenceMimeType(item.file);
          setMessage(`নথি আপলোড হচ্ছে: ${offset + batchIndex + 1}/${files.length} — ${item.file.name}`);
          if (!contentType || item.file.size <= 0 || item.file.size > MAX_FILE_BYTES) {
            throw new Error("JPG, PNG, WebP, HEIC, HEIF বা PDF ফাইল দিন। প্রতিটি ফাইল সর্বোচ্চ ১০ MB হতে পারবে।");
          }
          const path = auth.data.user.id + "/" + crypto.randomUUID() + "." + extension;
          const uploaded = await supabase.storage.from("identity-verification")
            .upload(path, item.file, { upsert: false, contentType });
          if (uploaded.error) {
            const statusValue = (uploaded.error as unknown as { statusCode?: string | number }).statusCode;
            const status = statusValue ? String(statusValue) : "unknown";
            throw new Error("Storage upload ব্যর্থ (HTTP " + status + ", " + item.file.name + "): " + uploaded.error.message);
          }
          uploadedPaths.push(path);
          return path;
        }));
        uploadResults.push(...batch);
        const failed = batch.find((result): result is PromiseRejectedResult => result.status === "rejected");
        if (failed) break;
        setMessage(`নথি আপলোড সম্পন্ন: ${Math.min(offset + uploadBatchSize, files.length)}/${files.length}`);
      }
      const uploadFailure = uploadResults.find((result): result is PromiseRejectedResult => result.status === "rejected");
      if (uploadFailure) {
        const reason = uploadFailure.reason;
        throw reason instanceof Error ? reason : new Error("এক বা একাধিক নথি আপলোড করা যায়নি।");
      }
      evidencePaths.push(...uploadResults.map((result) => (result as PromiseFulfilledResult<string>).value));

      const payload: Record<string, unknown> = {
        module,
        sellerCategory,
        contactName: form.get("contactName"),
        contactPhone: toBangladeshE164(String(form.get("contactPhone") || "")) || form.get("contactPhone"),
        district: form.get("district"),
        upazila: form.get("upazila"),
        fullAddress: form.get("fullAddress"),
        identityDocumentType,
        sourceDeclaration: form.get("sourceDeclaration"),
        policyAccepted: form.get("policyAccepted") === "on",
        evidencePaths,
        evidenceTypes: [...existingEvidenceTypes, ...files.map((item) => item.type)],
        sellerLevel,
        ...(editingApplicationId ? { resubmitApplicationId: editingApplicationId } : {}),
      };

      if (module === "plant_market") {
        payload.gardeningTypes = form.getAll("gardeningTypes");
        payload.experienceNote = form.get("experienceNote");
        payload.operatingModel = form.get("operatingModel");
        payload.nurseryName = form.get("nurseryName");
        payload.nurseryAddress = form.get("nurseryAddress");
      } else if (module === "marketplace") {
        payload.organizationName = form.get("organizationName");
        payload.businessAddress = form.get("fullAddress");
        payload.businessDescription = form.get("businessDescription");
        payload.tradeLicense = form.get("tradeLicense");
        payload.website = form.get("website");
      } else if (module === "sell_harvest") {
        payload.farmingTypes = form.getAll("farmingTypes");
        payload.farmDescription = form.get("farmDescription");
      } else if (module === "transport") {
        payload.vehicleType = form.get("vehicleType");
        payload.capacityKg = form.get("capacityKg");
        payload.vehicleRegistration = form.get("vehicleRegistration");
        payload.serviceArea = form.get("serviceArea");
      } else if (module === "farm_management") {
        payload.farmName = form.get("farmName");
        payload.farmSize = form.get("farmSize");
        payload.farmDescription = form.get("farmDescription");
      } else {
        payload.employerName = form.get("employerName");
        payload.employerAddress = form.get("employerAddress");
        payload.employerDescription = form.get("employerDescription");
        payload.hiringTypes = form.getAll("hiringTypes");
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
      setEditingApplicationId(null);
      setExistingEvidencePaths([]);
      setExistingEvidenceTypes([]);
      await fetch(`/api/identity/drafts?module=${module}`, { method: "DELETE" }).catch(() => undefined);
      setDraftData(null);
      setDraftSavedAt(null);
      setDraftNotice("");
      formElement.reset();
      setDistrict("");
      setUpazila("");
      setIdentityDocumentType("nid");
      setSellerCategory(defaultCategory(module));
      setSellerLevel(module === "marketplace" ? "verified_business" : "basic");
      setStep(1);
      const successMessage = wasCorrection
        ? "সংশোধিত আবেদন আবার জমা হয়েছে।"
        : "আপনার আবেদন জমা হয়েছে। Admin review সম্পন্ন না হওয়া পর্যন্ত সংশ্লিষ্ট module-এ অনুমতি সক্রিয় হবে না।";
      setMessage(successMessage);
      // The POST has already committed at this point. A follow-up GET must never
      // turn a successful submission into a displayed failure (or trigger cleanup).
      try {
        await load();
      } catch (refreshError) {
        console.error("Application submitted, but status refresh failed:", refreshError);
        setMessage(successMessage + " আবেদনের বর্তমান অবস্থা দেখতে পৃষ্ঠা রিফ্রেশ করুন।");
      }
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

  // A correction edit is an explicit continuation of the same application. Do not
  // let a stale/open-application guard hide the form while the applicant is editing it.
  const hasOpen = !editingApplicationId && applications.some((application) =>
    application.module === module && ["pending", "under_review", "approved"].includes(application.status)
  );
  const plantNurseryFields = module === "plant_market" && sellerCategory === "nursery_owner";

  return (
    <main className="min-h-screen bg-[#f5f8f2] text-[#173b2d]">
      <header className="border-b border-[#e1e9df] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <BrandLogo href="/dashboard" imageClassName="h-10 w-40"/>
          <Link href="/dashboard" className="text-sm font-bold text-[#126b4f]">Dashboard</Link>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#52705d]">
          <ArrowLeft size={16}/> ড্যাশবোর্ডে ফিরুন
        </Link>

        <div className="mt-6 rounded-[2rem] border border-[#e1e9df] bg-white p-5 shadow-sm sm:p-9">
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-[#eaf4eb] p-3 text-[#126b4f]"><ShieldCheck size={25}/></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#a67f25]">Seller onboarding & access</p>
              <h1 className="mt-1 text-2xl font-black sm:text-3xl">বিক্রেতা আবেদন ও যাচাই</h1>
            </div>
          </div>
          <p className="mt-4 text-sm leading-7 text-[#637568]">
            একটি account থেকে Marketplace এবং Plant Market-এর জন্য আলাদা আবেদন করা যাবে।
            পরিচয়-সহায়ক নথি, ব্যবসা বা নার্সারির তথ্য Admin review করবেন।
            আবেদন জমা দিলেই বিক্রির অনুমতি পাওয়া যায় না।
          </p>

          {loading ? (
            <div className="py-8 text-sm text-slate-500">
              <LoaderCircle className="mr-2 inline animate-spin" size={17}/>আবেদন লোড হচ্ছে…
            </div>
          ) : (
            <>
              <label className="mt-7 block text-sm font-semibold">কোন সেবার জন্য আবেদন করবেন?
                <select name="module" value={module} onChange={(event) => changeModule(event.target.value as Module)} className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 bg-white p-3" disabled={pilotEnabled && pilotModules.length === 0}>
                  {pilotModules.map((item) => <option key={item} value={item}>{SELLER_MODULE_LABELS[item]}</option>)}
                </select>
                {pilotEnabled && pilotModules.length === 0 && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">এই Seller account-এ Pilot invitation নেই। Pilot-এ যোগ দিতে AGRIVA Admin-এর সঙ্গে যোগাযোগ করুন।</p>}
                {pilotEnabled && pilotModules.length > 0 && <p className="mt-2 text-xs text-slate-500">আপনার Pilot invitation-এ অনুমোদিত module-গুলোই দেখানো হচ্ছে।</p>}
              </label>

              {applications.length > 0 && (
                <div className="mt-6 rounded-2xl border border-[#e5ece2] p-4">
                  <h2 className="font-bold">আপনার আবেদনের অবস্থা</h2>
                  <div className="mt-3 space-y-2">
                    {applications.map((application) => (
                      <div key={application.id} data-application-module={application.module} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8faf6] p-3 text-sm">
                        <span>{({plant_market:"Plant Market",marketplace:"Marketplace",sell_harvest:"Sell Harvest",transport:"Transport",farm_management:"Farm Management",employer:"Employer"})[application.module]}</span>
                        <span className="rounded-full bg-[#eaf4eb] px-3 py-1 text-xs font-bold">{statusLabel[application.status] || application.status}</span>
                        {application.review_note && <p className="w-full text-xs text-[#8b4a35]">Admin note: {application.review_note}</p>}
                        {application.events && application.events.length > 0 && <details className="w-full rounded-lg border border-[#e5ece2] p-2">
                          <summary className="cursor-pointer text-xs font-semibold text-[#496653]">আবেদনের অগ্রগতি ({application.events.length})</summary>
                          <ol className="mt-2 space-y-2">{application.events.map((event) => <li key={event.id} className="border-l-2 border-[#cbdccf] pl-3 text-xs"><b>{(({submitted:"আবেদন জমা",approved:"অনুমোদিত",rejected:"প্রত্যাখ্যাত",withdrawn:"প্রত্যাহার",correction_requested:"সংশোধন চাওয়া হয়েছে",resubmitted:"সংশোধিত আবেদন জমা",documents_added:"নতুন নথি যুক্ত"}) as Record<string,string>)[event.event_type] || event.event_type}</b><span className="ml-2 text-[#829084]">{new Date(event.created_at).toLocaleString("bn-BD")}</span>{event.note && <p className="mt-1 text-[#718174]">{event.note}</p>}</li>)}</ol>
                        </details>}
                        {application.status === "needs_correction" && <button type="button" onClick={() => startCorrection(application)} className="min-h-10 rounded-lg bg-[#126b4f] px-3 text-xs font-bold text-white">সংশোধন করে আবার জমা দিন</button>}
                        {["pending","under_review","needs_correction","approved"].includes(application.status) && <div className="w-full rounded-lg border border-dashed border-[#b8cbb7] p-2">
                          <p className="text-xs font-semibold text-[#496653]">পরে অতিরিক্ত নথি যোগ করুন</p>
                          <label className="mt-2 block text-xs text-[#126b4f]">ক্যামেরা দিয়ে ছবি তুলুন
                            <input type="file" accept="image/*" capture="environment" disabled={uploadingEvidenceId === application.id} onChange={(event) => addApplicationEvidence(application.id,event.target.files)} className="mt-1 block w-full"/>
                          </label>
                          <label className="mt-2 block text-xs text-slate-600">গ্যালারি / PDF থেকে একাধিক নথি
                            <input type="file" multiple accept="image/*,.pdf" disabled={uploadingEvidenceId === application.id} onChange={(event) => addApplicationEvidence(application.id,event.target.files)} className="mt-1 block w-full"/>
                          </label>
                          {uploadingEvidenceId === application.id && <p className="mt-1 text-xs text-[#126b4f]">নথি নিরাপদে যুক্ত হচ্ছে…</p>}
                        </div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {hasOpen ? (
                <p className="mt-6 rounded-xl bg-[#f7faf5] p-4 text-sm text-[#647568]">
                  এই module-এর জন্য আবেদন জমা আছে অথবা অনুমোদিত। Rejected হলে Admin-এর review note অনুযায়ী সংশোধন করে পুনরায় আবেদন করতে পারবেন।
                </p>
              ) : (
                <form ref={formRef} noValidate onSubmit={submit} data-correction-application={editingApplicationId || ""} className="mt-7 space-y-6">
                  <div className="grid grid-cols-4 gap-2" aria-label="Application progress">
                    {["বিক্রেতা","যোগাযোগ","ব্যবসা","পরিচয়"].map((label,index) => <button key={label} type="button" onClick={() => { if (index + 1 <= step) setStep(index + 1); }} className={`rounded-xl px-2 py-3 text-center text-xs font-bold ${step === index + 1 ? "bg-[#126b4f] text-white" : step > index + 1 ? "bg-[#eaf4eb] text-[#126b4f]" : "bg-slate-100 text-slate-500"}`}><span className="block">{index + 1}</span>{label}</button>)}
                  </div>
                  <p className="text-xs text-[#718174]">ধাপ {step} / ৪ · তথ্য সংরক্ষণ করে পরে আবার চালিয়ে যেতে পারবেন</p>
                  <section data-onboarding-step="1" hidden={step !== 1} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">01 · Seller profile</p>
                    <h2 className="mt-1 text-lg font-black">আপনি কী ধরনের বিক্রেতা?</h2>
                    {(module === "plant_market" || module === "marketplace") && <label className="mt-4 block text-sm font-semibold">
                      Seller category <span className="text-rose-600">*</span>
                      <select name="sellerCategory" value={sellerCategory} onChange={(event) => setSellerCategory(event.target.value)} required
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3">
                        {(module === "plant_market" ? PLANT_MARKET_SELLER_CATEGORIES : MARKETPLACE_SELLER_CATEGORIES).map((category) => (
                          <option key={category.value} value={category.value}>{category.label}</option>
                        ))}
                      </select>
                      <p className="mt-2 text-xs text-[#637568]">
                        {(module === "plant_market" ? PLANT_MARKET_SELLER_CATEGORIES : MARKETPLACE_SELLER_CATEGORIES).find((category) => category.value === sellerCategory)?.description}
                      </p>
                    </label>}
                    {(module === "plant_market" || module === "marketplace") && <label className="mt-4 block text-sm font-semibold">Seller account type <span className="text-rose-600">*</span>
                      <select name="sellerLevel" value={sellerLevel} onChange={(event) => setSellerLevel(event.target.value as "basic" | "verified_business")} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3">
                        <option value="basic">Basic Seller — ব্যক্তিগত / ছোট পরিসরে বিক্রি</option>
                        <option value="verified_business">Verified Business Seller — নিবন্ধিত ব্যবসা / প্রতিষ্ঠান</option>
                      </select>
                      <span className="mt-1 block text-xs font-normal text-slate-500">Basic Seller-এর জন্য Trade License বাধ্যতামূলক নয়। পরিচয় যাচাই ও Admin অনুমোদন উভয় ক্ষেত্রেই প্রয়োজন।</span>
                    </label>}
                  </section>

                  <section data-onboarding-step="2" hidden={step !== 2} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">02 · Contact & location</p>
                    <h2 className="mt-1 text-lg font-black">যোগাযোগ ও অবস্থান</h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-semibold">যোগাযোগকারীর নাম <span className="text-rose-600">*</span>
                        <input name="contactName" required maxLength={120} autoComplete="name" className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                      <label className="block text-sm font-semibold">মোবাইল নম্বর <span className="text-rose-600">*</span>
                        <input name="contactPhone" type="tel" required maxLength={30} value={contactPhone}
                          onChange={(event) => {
                            const nextPhone = event.target.value;
                            setContactPhone(nextPhone);
                            setPhoneVerified(Boolean(verifiedPhone && toBangladeshE164(nextPhone) === verifiedPhone));
                            setPhoneOtpSent(false);
                            setPhoneOtp("");
                          }}
                          placeholder="01XXXXXXXXX" autoComplete="tel" className="mt-2 w-full rounded-xl border p-3"/>
                        {["plant_market", "marketplace"].includes(module) && <div className="mt-2 flex flex-wrap items-center gap-2">
                          {phoneVerified ? (
                            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">ফোন নম্বর যাচাই সম্পন্ন</span>
                          ) : (
                            <button type="button" onClick={sendPhoneOtp} disabled={phoneBusy || !contactPhone.trim()}
                              className="rounded-lg bg-[#eaf4eb] px-3 py-2 text-xs font-bold text-[#126b4f] disabled:opacity-50">
                              {phoneBusy ? "অপেক্ষা করুন…" : phoneOtpSent ? "OTP আবার পাঠান" : "SMS OTP পাঠান"}
                            </button>
                          )}
                          {phoneOtpSent && !phoneVerified && <div className="mt-2 flex w-full gap-2">
                            <input aria-label="৬ ডিজিটের OTP" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                              value={phoneOtp} onChange={(event) => setPhoneOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                              placeholder="৬ ডিজিটের OTP" className="min-w-0 flex-1 rounded-xl border p-3 text-sm tracking-[0.25em]"/>
                            <button type="button" onClick={verifyPhoneOtp} disabled={phoneBusy || phoneOtp.length !== 6}
                              className="rounded-xl bg-[#126b4f] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Verify</button>
                          </div>}
                          <p className="w-full text-xs font-normal text-slate-500">Plant Market ও Marketplace আবেদন জমা দেওয়ার আগে এই নম্বরে SMS OTP যাচাই বাধ্যতামূলক।</p>
                        </div>}
                      </label>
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
                    <section data-onboarding-step="3" hidden={step !== 3} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">03 · Business details</p>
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
                  ) : module === "plant_market" ? (
                    <section data-onboarding-step="3" hidden={step !== 3} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">03 · Nursery & growing details</p>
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
                  ) : module === "sell_harvest" ? (
                    <section data-onboarding-step="3" hidden={step !== 3} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">03 · Harvest profile</p>
                      <h2 className="mt-1 text-lg font-black">আপনার ফসল ও খামারের তথ্য</h2>
                      <fieldset className="mt-4">
                        <legend className="text-sm font-semibold">কী কী উৎপাদন করেন? <span className="text-rose-600">*</span></legend>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {["rice","vegetables","fruits","pulses","oilseeds","spices","flowers","livestock","fishery","mixed"].map((value) => <label key={value} className="flex items-center gap-2 rounded-xl border p-3 text-sm"><input type="checkbox" name="farmingTypes" value={value}/>{(({rice:"ধান",vegetables:"শাকসবজি",fruits:"ফল",pulses:"ডাল",oilseeds:"তেলবীজ",spices:"মসলা",flowers:"ফুল",livestock:"গবাদিপশু",fishery:"মৎস্য",mixed:"মিশ্র"}) as Record<string,string>)[value]}</label>)}
                        </div>
                      </fieldset>
                      <label className="mt-4 block text-sm font-semibold">আপনার খামার / ফসল সম্পর্কে লিখুন <span className="text-rose-600">*</span>
                        <textarea name="farmDescription" required minLength={20} maxLength={2000} rows={4} className="mt-2 w-full rounded-xl border p-3" placeholder="কী উৎপাদন করেন, আনুমানিক পরিমাণ ও মৌসুম লিখুন"/>
                      </label>
                    </section>
                  ) : module === "transport" ? (
                    <section data-onboarding-step="3" hidden={step !== 3} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">03 · Transport profile</p>
                      <h2 className="mt-1 text-lg font-black">পরিবহন সেবার তথ্য</h2>
                      <label className="mt-4 block text-sm font-semibold">যানবাহনের ধরন <span className="text-rose-600">*</span>
                        <select name="vehicleType" required className="mt-2 w-full rounded-xl border bg-white p-3">
                          <option value="">নির্বাচন করুন</option><option value="van">ভ্যান</option><option value="pickup">পিকআপ</option><option value="truck">ট্রাক</option><option value="covered">কাভার্ড ভ্যান</option><option value="refrigerated">রেফ্রিজারেটেড গাড়ি</option>
                        </select>
                      </label>
                      <label className="mt-4 block text-sm font-semibold">বহনক্ষমতা (কেজি) <span className="text-rose-600">*</span>
                        <input name="capacityKg" type="number" min="1" max="1000000" required className="mt-2 w-full rounded-xl border p-3" placeholder="যেমন: ৫০০০"/>
                      </label>
                      <label className="mt-4 block text-sm font-semibold">গাড়ির নিবন্ধন নম্বর <span className="text-rose-600">*</span>
                        <input name="vehicleRegistration" required minLength={2} maxLength={40} className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                      <label className="mt-4 block text-sm font-semibold">কোন কোন এলাকায় সেবা দেন? <span className="text-rose-600">*</span>
                        <textarea name="serviceArea" required minLength={3} maxLength={500} rows={3} className="mt-2 w-full rounded-xl border p-3" placeholder="জেলা, উপজেলা বা রুট লিখুন"/>
                      </label>
                    </section>
                  ) : module === "farm_management" ? (
                    <section data-onboarding-step="3" hidden={step !== 3} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">03 · Farm management profile</p>
                      <h2 className="mt-1 text-lg font-black">খামার পরিচালনার তথ্য</h2>
                      <label className="mt-4 block text-sm font-semibold">খামার / প্রতিষ্ঠানের নাম <span className="text-rose-600">*</span>
                        <input name="farmName" required maxLength={180} className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                      <label className="mt-4 block text-sm font-semibold">খামারের আকার (ঐচ্ছিক)
                        <input name="farmSize" maxLength={80} className="mt-2 w-full rounded-xl border p-3" placeholder="যেমন: ২ একর"/>
                      </label>
                      <label className="mt-4 block text-sm font-semibold">খামারের বিবরণ <span className="text-rose-600">*</span>
                        <textarea name="farmDescription" required minLength={20} maxLength={2000} rows={4} className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                    </section>
                  ) : (
                    <section data-onboarding-step="3" hidden={step !== 3} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">03 · Employer profile</p>
                      <h2 className="mt-1 text-lg font-black">নিয়োগদাতা প্রতিষ্ঠানের তথ্য</h2>
                      <label className="mt-4 block text-sm font-semibold">প্রতিষ্ঠানের নাম <span className="text-rose-600">*</span>
                        <input name="employerName" required maxLength={180} className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                      <label className="mt-4 block text-sm font-semibold">প্রতিষ্ঠানের ঠিকানা <span className="text-rose-600">*</span>
                        <input name="employerAddress" required minLength={3} maxLength={300} className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                      <fieldset className="mt-4">
                        <legend className="text-sm font-semibold">কোন ধরনের কর্মী নিয়োগ করবেন? <span className="text-rose-600">*</span></legend>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {["full_time","part_time","seasonal","contract","farm_workers","agronomist","sales","other"].map((value) => <label key={value} className="flex items-center gap-2 rounded-xl border p-3 text-sm"><input type="checkbox" name="hiringTypes" value={value}/>{({full_time:"পূর্ণকালীন",part_time:"খণ্ডকালীন",seasonal:"মৌসুমি",contract:"চুক্তিভিত্তিক",farm_workers:"কৃষিশ্রমিক",agronomist:"কৃষিবিদ",sales:"বিক্রয়কর্মী",other:"অন্যান্য"} as Record<string,string>)[value]}</label>)}
                        </div>
                      </fieldset>
                      <label className="mt-4 block text-sm font-semibold">প্রতিষ্ঠানের কাজ ও নিয়োগের বিবরণ <span className="text-rose-600">*</span>
                        <textarea name="employerDescription" required minLength={20} maxLength={2000} rows={4} className="mt-2 w-full rounded-xl border p-3"/>
                      </label>
                    </section>
                  )}

                  <section data-onboarding-step="4" hidden={step !== 4} className="rounded-2xl border border-[#e5ece2] p-4 sm:p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#779080]">04 · Source & supporting documents</p>
                    <h2 className="mt-1 text-lg font-black">পণ্যের উৎস ও সহায়ক নথি</h2>
                    <label className="mt-4 block text-sm font-semibold">{module === "employer" ? "প্রতিষ্ঠানের কাজ ও নিয়োগের উৎস / প্রয়োজনীয়তা" : "পণ্য কোথা থেকে সংগ্রহ / উৎপাদন করেন?"} <span className="text-rose-600">*</span>
                      <textarea name="sourceDeclaration" required minLength={20} maxLength={2000} rows={3} placeholder={module === "employer" ? "প্রতিষ্ঠানের কার্যক্রম ও নিয়োগের প্রয়োজনীয়তা লিখুন..." : "নিজস্ব উৎপাদন, নার্সারি, সরবরাহকারী বা ব্র্যান্ডের তথ্য লিখুন..."} className="mt-2 w-full rounded-xl border p-3"/>
                    </label>
                    <div className="mt-4 rounded-xl border border-dashed border-[#b8cbb7] bg-[#f8faf6] p-4">
                      <label className="block text-sm font-semibold">পরিচয়পত্রের ধরন <span className="text-rose-600">*</span>
                        <select value={identityDocumentType} onChange={(event) => { setIdentityDocumentType(event.target.value); setFiles([]); }} className="mt-2 w-full rounded-xl border bg-white p-3">
                          <option value="nid">জাতীয় পরিচয়পত্র (NID)</option>
                          <option value="passport">পাসপোর্ট</option>
                          <option value="driving_license">ড্রাইভিং লাইসেন্স</option>
                          <option value="birth_registration">জন্ম নিবন্ধন সনদ</option>
                        </select>
                      </label>
                      {identityDocumentType === "nid" ? (
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold">
                            <span className="flex items-center gap-2"><FileUp size={17}/> NID — সামনের অংশ <span className="text-rose-600">*</span></span>
                            <label className="mt-3 block text-xs font-medium text-[#167453]">ক্যামেরা দিয়ে ছবি তুলুন
                              <input type="file" accept="image/*" capture="environment" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "nid_front")} className="mt-1 block w-full text-xs"/>
                            </label>
                            <label className="mt-3 block text-xs font-medium">গ্যালারি / PDF থেকে নিন
                              <input type="file" accept="image/*,.pdf" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "nid_front")} className="mt-1 block w-full text-xs"/>
                            </label>
                            <span className="mt-2 block text-xs font-normal text-slate-500">{files.some((item) => item.type === "nid_front") ? "সামনের অংশ নির্বাচন করা হয়েছে" : "সামনের অংশের পরিষ্কার ছবি দিন"}</span>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold">
                            <span className="flex items-center gap-2"><FileUp size={17}/> NID — পেছনের অংশ <span className="text-rose-600">*</span></span>
                            <label className="mt-3 block text-xs font-medium text-[#167453]">ক্যামেরা দিয়ে ছবি তুলুন
                              <input type="file" accept="image/*" capture="environment" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "nid_back")} className="mt-1 block w-full text-xs"/>
                            </label>
                            <label className="mt-3 block text-xs font-medium">গ্যালারি / PDF থেকে নিন
                              <input type="file" accept="image/*,.pdf" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "nid_back")} className="mt-1 block w-full text-xs"/>
                            </label>
                            <span className="mt-2 block text-xs font-normal text-slate-500">{files.some((item) => item.type === "nid_back") ? "পেছনের অংশ নির্বাচন করা হয়েছে" : "পেছনের অংশের পরিষ্কার ছবি দিন"}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold">
                          <span className="flex items-center gap-2"><FileUp size={17}/> বিকল্প পরিচয়পত্রের ফাইল <span className="text-rose-600">*</span></span>
                          <label className="mt-3 block text-xs font-medium text-[#167453]">ক্যামেরা দিয়ে ছবি তুলুন
                            <input type="file" accept="image/*" capture="environment" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "alternate_identity")} className="mt-1 block w-full text-xs"/>
                          </label>
                          <label className="mt-3 block text-xs font-medium">গ্যালারি / PDF থেকে নিন
                            <input type="file" accept="image/*,.pdf" onChange={(event) => changeIdentityFile(event.target.files?.[0] || null, "alternate_identity")} className="mt-1 block w-full text-xs"/>
                          </label>
                        </div>
                      )}
                      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
                        <p className="flex items-center gap-2 text-sm font-semibold"><FileUp size={18}/> সহায়ক নথি {sellerLevel === "verified_business" ? "(অন্তত ১টি আবশ্যক)" : "(ঐচ্ছিক)"}</p>
                        <label className="mt-3 block text-xs font-medium text-[#167453]">মোবাইল ক্যামেরা দিয়ে ছবি তুলুন
                          <input type="file" accept="image/*" capture="environment" onChange={(event) => changeFiles(event.target.files)} className="mt-1 block w-full text-xs"/>
                        </label>
                        <label className="mt-3 block text-xs font-medium">গ্যালারি / ফাইল ম্যানেজার থেকে একাধিক নথি নির্বাচন করুন
                          <input type="file" multiple accept="image/*,.pdf" onChange={(event) => changeFiles(event.target.files)} className="mt-1 block w-full text-xs"/>
                        </label>
                      </div>
                      <p className="mt-2 text-xs font-normal text-slate-500">JPG, PNG, WebP, HEIC, HEIF বা PDF। সর্বোচ্চ ২০টি নথি, প্রতিটি ১০ MB; সব নথি মিলিয়ে সর্বোচ্চ ৫০ MB। ছবি ক্যামেরা দিয়ে তুলতে বা গ্যালারি থেকে নিতে পারবেন। নথি private storage-এ থাকবে; public URL তৈরি হবে না।</p>
                      {existingEvidencePaths.length > 0 && <p className="mt-3 rounded-lg bg-[#eef7ef] p-3 text-xs font-semibold text-[#126b4f]">{existingEvidencePaths.length}টি নথি আগের আবেদনে Private Storage-এ সংরক্ষিত আছে।</p>}
                      {files.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {files.map((item, index) => (
                            <div key={item.file.name + item.file.size + index} className="grid gap-2 rounded-xl border border-[#e3ebe0] bg-white p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
                              <span className="min-w-0 break-all text-xs font-medium">{item.file.name}</span>
                              <select aria-label={item.file.name + " document type"} value={item.type} onChange={(event) => changeEvidenceType(index, event.target.value)} className="min-h-10 rounded-lg border p-2 text-xs">
                                {SELLER_EVIDENCE_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                              </select>
                              <button type="button" onClick={() => removeFile(index)} aria-label="Remove file" className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                                <Trash2 size={14}/> Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>

                  <div data-onboarding-step="4" hidden={step !== 4}>
                    <label className="flex items-start gap-3 rounded-xl border border-[#e5ece2] bg-[#f8faf6] p-4 text-sm leading-6">
                      <input type="checkbox" name="policyAccepted" required className="mt-1 h-4 w-4 shrink-0 accent-[#167453]"/>
                      <span>আমি নিশ্চিত করছি যে দেওয়া তথ্য সঠিক, পণ্যের উৎস সম্পর্কে সত্য তথ্য দিয়েছি এবং AGRIVA-এর seller ও marketplace policies মেনে চলব। <span className="text-rose-600">*</span></span>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={previousStep} disabled={step === 1 || busy} className="min-h-12 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 disabled:opacity-40">আগের ধাপ</button>
                    <button type="button" onClick={() => saveDraft().catch((cause: unknown) => setDraftNotice(cause instanceof Error ? cause.message : "Draft সংরক্ষণ হয়নি"))} disabled={busy || draftSaving} className="min-h-12 flex-1 rounded-xl border border-[#b8cbb7] px-4 py-3 text-sm font-bold text-[#126b4f] disabled:opacity-40">{draftSaving ? "Draft সংরক্ষণ হচ্ছে…" : "Draft সংরক্ষণ"}</button>
                    {step < 4 ? (
                      <button type="button" onClick={nextStep} className="min-h-12 flex-1 rounded-xl bg-[#126b4f] px-4 py-3 text-sm font-bold text-white">পরবর্তী ধাপ</button>
                    ) : (
                      <button type="button" onClick={() => formRef.current?.requestSubmit()} disabled={busy} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#126b4f] px-5 py-3 font-bold text-white transition hover:bg-[#0f5942] disabled:cursor-not-allowed disabled:opacity-60">
                        {busy ? <LoaderCircle className="animate-spin" size={18}/> : <ShieldCheck size={18}/>}
                        {busy ? "আবেদন জমা হচ্ছে…" : editingApplicationId ? "সংশোধিত আবেদন জমা দিন" : "আবেদন জমা দিন"}
                      </button>
                    )}
                  </div>
                  {draftSavedAt && <p className="text-center text-xs text-[#718174]">শেষ Draft: {new Date(draftSavedAt).toLocaleString("bn-BD")}</p>}
                  {draftNotice && <p role="status" className="rounded-xl bg-[#eef7ef] p-3 text-xs text-[#126b4f]">{draftNotice}</p>}
                  <p className="text-center text-xs text-[#7a897e]">Admin review শেষ না হওয়া পর্যন্ত seller access সক্রিয় হবে না।</p>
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
