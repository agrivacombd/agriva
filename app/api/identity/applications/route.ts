import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSellerPilotAccess } from "@/lib/seller-verification/pilot-access";
import BANGLADESH_LOCATIONS from "@/lib/data/bangladesh-administrative-divisions.json";
import {
  isMarketplaceSellerCategory,
  isPlantMarketSellerCategory,
  isSellerEvidenceType,
  marketplaceOrganizationType,
  PLANT_GARDENING_TYPES,
  OPERATING_MODELS,
} from "@/lib/seller-verification/catalog";

export const runtime = "nodejs";
const MODULES = ["plant_market", "marketplace", "sell_harvest", "transport", "farm_management", "employer"] as const;
const SUBMIT_MODULES = MODULES;
type NewApplicationModule = (typeof SUBMIT_MODULES)[number];

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const MAX_EVIDENCE_FILES = 20;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_EVIDENCE_BYTES = 50 * 1024 * 1024;

function evidencePaths(value: unknown, userId: string): string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_EVIDENCE_FILES) return null;
  const paths = value.map((item) => typeof item === "string" ? item : "");
  return paths.every((item) =>
    item.startsWith(userId + "/") &&
    /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|heic|heif|pdf)$/i.test(item)
  ) ? paths : null;
}

function normalizeBangladeshPhone(value: string): string | null {
  const normalized = value.replace(/[\s()-]/g, "");
  if (/^\+8801[3-9]\d{8}$/.test(normalized)) return normalized;
  if (/^8801[3-9]\d{8}$/.test(normalized)) return "+" + normalized;
  if (/^01[3-9]\d{8}$/.test(normalized)) return "+88" + normalized;
  return null;
}


function isHttpsUrl(value: string): boolean {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function evidenceTypes(value: unknown, count: number): string[] | null {
  if (value === undefined) return Array.from({ length: count }, () => "other");
  if (!Array.isArray(value) || value.length !== count) return null;
  return value.every(isSellerEvidenceType) ? value : null;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const { data, error } = await supabase.from("module_access_applications")
    .select("id,module,applicant_type,status,review_note,applicant_data,created_at,updated_at")
    .eq("user_id", user.id).in("module", [...MODULES]).order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Application status unavailable" }, { status: 503 });
  const ids = (data || []).map((item) => item.id);
  const { data: events, error: eventsError } = ids.length
    ? await supabase.from("module_access_application_events").select("id,application_id,event_type,note,created_at")
        .in("application_id", ids).order("created_at", { ascending: true }).limit(500)
    : { data: [], error: null };
  if (eventsError) return NextResponse.json({ error: "Application history unavailable" }, { status: 503 });
  const eventsByApplication = new Map<string, typeof events>();
  for (const event of events || []) {
    const current = eventsByApplication.get(event.application_id) || [];
    current.push(event);
    eventsByApplication.set(event.application_id, current);
  }
  return NextResponse.json({ applications: (data || []).map((item) => ({ ...item, events: eventsByApplication.get(item.id) || [] })) });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid application payload" }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  if (!(SUBMIT_MODULES as readonly string[]).includes(String(input.module))) {
    return NextResponse.json({ error: "Select a supported verification module." }, { status: 400 });
  }

  const selectedModule = input.module as NewApplicationModule;
  const pilot = await getSellerPilotAccess(supabase, selectedModule);
  if (pilot.error) return NextResponse.json({ error: "Seller Pilot access could not be verified" }, { status: 503 });
  if (!pilot.data?.allowed) return NextResponse.json({ error: "এই Seller module-এ Pilot invitation প্রয়োজন।" }, { status: 403 });
  const { data: openApplication, error: openError } = await supabase.from("module_access_applications")
    .select("id,status").eq("user_id", user.id).eq("module", selectedModule)
    .in("status",["pending","under_review","approved"]).limit(1).maybeSingle();

  if (openError) return NextResponse.json({ error: "Application status unavailable" }, { status: 503 });
  if (openApplication?.status === "approved") {
    return NextResponse.json({ error: "You already have approved access for this module" }, { status: 409 });
  }
  if (openApplication) return NextResponse.json({ error: "An application is already under review" }, { status: 409 });

  const resubmitApplicationId = typeof input.resubmitApplicationId === "string" ? input.resubmitApplicationId : "";
  if (resubmitApplicationId) {
    const { data: correctionApplication, error: correctionLookupError } = await supabase
      .from("module_access_applications").select("id,module,status")
      .eq("id", resubmitApplicationId).eq("user_id", user.id).maybeSingle();
    if (correctionLookupError || !correctionApplication || correctionApplication.module !== selectedModule || correctionApplication.status !== "needs_correction") {
      return NextResponse.json({ error: "This application is not awaiting your correction." }, { status: 409 });
    }
  }

  const paths = evidencePaths(input.evidencePaths, user.id);
  if (!paths || paths.length === 0) {
    return NextResponse.json({ error: "At least one supporting evidence file is required" }, { status: 400 });
  }
  const types = evidenceTypes(input.evidenceTypes, paths.length);
  if (!types) return NextResponse.json({ error: "Evidence document types do not match uploaded files" }, { status: 400 });

  const { data: stored, error: storageError } = await supabase.storage.from("identity-verification").list(user.id, { limit: 1000 });
  if (storageError) return NextResponse.json({ error: "Evidence could not be verified" }, { status: 503 });
  const storedByPath = new Map((stored || []).map((item) => [user.id + "/" + item.name, item]));
  if (!paths.every((path) => storedByPath.has(path))) {
    return NextResponse.json({ error: "Evidence file missing or not owned by this account" }, { status: 400 });
  }
  const selectedEvidence = paths.map((path) => storedByPath.get(path));
  const selectedBytes = selectedEvidence.reduce((sum, item) => {
    const metadata = item?.metadata as { size?: number | string } | null | undefined;
    const size = Number(metadata?.size ?? 0);
    return sum + (Number.isFinite(size) && size > 0 ? size : 0);
  }, 0);
  if (selectedEvidence.some((item) => {
    const metadata = item?.metadata as { size?: number | string } | null | undefined;
    const size = Number(metadata?.size ?? 0);
    return !Number.isFinite(size) || size <= 0 || size > MAX_FILE_BYTES;
  }) || selectedBytes > MAX_TOTAL_EVIDENCE_BYTES) {
    return NextResponse.json({ error: "Evidence exceeds the 10 MB per-file or 50 MB total upload quota." }, { status: 413 });
  }

  const contactName = clean(input.contactName, 120);
  const contactPhone = clean(input.contactPhone, 30);
  const normalizedContactPhone = normalizeBangladeshPhone(contactPhone);
  const district = clean(input.district, 80);
  const upazila = clean(input.upazila, 80);
  const fullAddress = clean(input.fullAddress, 500);
  const districtRecord = BANGLADESH_LOCATIONS.divisions.flatMap((division) => division.districts).find((item) => item.name === district);
  const validUpazila = districtRecord?.upazilas.some((item) => item.name === upazila) === true;
  const sourceDeclaration = clean(input.sourceDeclaration, 2000);
  const identityDocumentType = clean(input.identityDocumentType, 40);
  if (!contactName || !normalizedContactPhone || !districtRecord || !validUpazila || fullAddress.length < 5 || sourceDeclaration.length < 20) {
    return NextResponse.json({ error: "Contact name, valid Bangladesh phone, district, upazila, detailed address and a source declaration (at least 20 characters) are required." }, { status: 400 });
  }
  if (["plant_market", "marketplace"].includes(selectedModule) &&
    (!user.phone_confirmed_at || normalizeBangladeshPhone(user.phone || "") !== normalizedContactPhone)) {
    return NextResponse.json({ error: "Verify this exact mobile number with SMS OTP before submitting the seller application." }, { status: 403 });
  }
  const validIdentityTypes = ["nid", "passport", "driving_license", "birth_registration"];
  if (!validIdentityTypes.includes(identityDocumentType)) return NextResponse.json({ error: "Select a valid identity document type." }, { status: 400 });
  if (identityDocumentType === "nid" && (!types.includes("nid_front") || !types.includes("nid_back"))) {
    return NextResponse.json({ error: "Both front and back images of the NID are required." }, { status: 400 });
  }
  if (identityDocumentType !== "nid" && !types.includes("alternate_identity")) {
    return NextResponse.json({ error: "An alternative identity document is required." }, { status: 400 });
  }
  if (input.policyAccepted !== true) {
    return NextResponse.json({ error: "Please accept the seller declaration and marketplace policies before submitting." }, { status: 400 });
  }

  let applicantType: string;
  let applicantData: Record<string, unknown>;
  let organizationId: string | null = null;

  const sellerLevel = input.sellerLevel === "verified_business" ? "verified_business" : "basic";
  if (sellerLevel === "verified_business" && selectedModule !== "marketplace"
    && !types.some((type) => ["trade_license","business_registration","nursery_registration","dealer_authorization","agriculture_certificate"].includes(type))) {
    return NextResponse.json({ error: "Verified Business Seller-এর জন্য ব্যবসা / নার্সারি / কৃষি-সংক্রান্ত একটি সহায়ক নথি দিন।" }, { status: 400 });
  }

  if (selectedModule === "plant_market") {
    const category = input.sellerCategory;
    if (!isPlantMarketSellerCategory(category)) {
      return NextResponse.json({ error: "Select a valid Plant Market seller category." }, { status: 400 });
    }

    const experience = clean(input.experienceNote, 2000);
    const gardeningTypes = Array.isArray(input.gardeningTypes)
      ? input.gardeningTypes.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 8)
      : [];
    const allowedGardeningTypes = new Set<string>(PLANT_GARDENING_TYPES.map((item) => item.value));
    if (!gardeningTypes.length || gardeningTypes.some((item) => !allowedGardeningTypes.has(item))) {
      return NextResponse.json({ error: "Select at least one valid plant or product type." }, { status: 400 });
    }

    const operatingModel = clean(input.operatingModel, 40);
    if (!OPERATING_MODELS.some((item) => item.value === operatingModel)) {
      return NextResponse.json({ error: "Select how you grow, source or sell your products." }, { status: 400 });
    }

    const nurseryName = clean(input.nurseryName, 180);
    const nurseryAddress = clean(input.nurseryAddress, 300);
    if (category === "nursery_owner" && (!nurseryName || !nurseryAddress)) {
      return NextResponse.json({ error: "Nursery name and nursery location are required for nursery owners." }, { status: 400 });
    }

    applicantType = "gardener";
    applicantData = {
            seller_category: category,
      contact_name: contactName,
      contact_phone: normalizedContactPhone,
      district,
      upazila,
      full_address: fullAddress,
      identity_document_type: identityDocumentType,
      gardening_types: gardeningTypes,
      experience_note: experience || null,
      operating_model: operatingModel,
      nursery_name: nurseryName || null,
      seller_level: sellerLevel,
      schema_version: 2,
      nursery_address: nurseryAddress || null,
      source_declaration: sourceDeclaration,
      policy_accepted: true,
      policy_version: "seller-v1",
      policy_accepted_at: new Date().toISOString(),
      evidence_paths: paths,
      evidence_types: types,
    };
  } else if (selectedModule === "marketplace") {
    const category = input.sellerCategory;
    if (!isMarketplaceSellerCategory(category)) {
      return NextResponse.json({ error: "Select a valid Marketplace seller category." }, { status: 400 });
    }

    const name = clean(input.organizationName, 180);
    const address = clean(input.businessAddress || input.fullAddress, 300);
    const businessDescription = clean(input.businessDescription, 2000);
    const tradeLicense = clean(input.tradeLicense, 100);
    const website = clean(input.website, 300);
    if (sellerLevel === "verified_business" && !types.some((type) => ["trade_license", "business_registration"].includes(type))) {
      return NextResponse.json({ error: "Verified Business Seller-এর জন্য Trade License অথবা business registration document দিন।" }, { status: 400 });
    }
    if (!name || !address || !isHttpsUrl(website)) {
      return NextResponse.json({ error: "Business name and address are required; website must be a valid HTTPS URL when provided." }, { status: 400 });
    }

    const organizationType = marketplaceOrganizationType(category);
    const { data: verifiedOrganization, error: verifiedError } = await supabase.from("organizations")
      .select("id").eq("owner_id", user.id).eq("status", "verified").limit(1).maybeSingle();
    if (verifiedError) return NextResponse.json({ error: "Verified business profile could not be checked" }, { status: 503 });

    if (verifiedOrganization) {
      organizationId = verifiedOrganization.id;
    } else {
      const { data: existingOrganization, error: existingError } = await supabase.from("organizations")
        .select("id").eq("owner_id", user.id).eq("status", "pending").limit(1).maybeSingle();
      if (existingError) return NextResponse.json({ error: "Business profile could not be checked" }, { status: 503 });

      if (existingOrganization) {
        const { error: updateError } = await supabase.from("organizations")
          .update({ name, organization_type: organizationType, registration_number: tradeLicense || null })
          .eq("id", existingOrganization.id);
        if (updateError) return NextResponse.json({ error: "Business profile could not be updated" }, { status: 409 });
        organizationId = existingOrganization.id;
      } else {
        const { data: organization, error } = await supabase.from("organizations")
          .insert({ owner_id: user.id, name, organization_type: organizationType, registration_number: tradeLicense || null, status: "pending" })
          .select("id").single();
        if (error || !organization) return NextResponse.json({ error: "Business profile could not be created" }, { status: 409 });
        organizationId = organization.id;
      }
    }

    if (category === "authorized_dealer" && !types.includes("dealer_authorization")) {
      return NextResponse.json({ error: "Authorized dealer applicants must attach and label an authorization document." }, { status: 400 });
    }

    applicantType = "business";
    applicantData = {
            seller_category: category,
      organization_name: name,
      seller_level: sellerLevel,
      schema_version: 2,
      organization_type: organizationType,
      trade_license: tradeLicense,
      business_address: address,
      business_description: businessDescription,
      website,
      contact_name: contactName,
      contact_phone: normalizedContactPhone,
      district,
      upazila,
      full_address: fullAddress,
      identity_document_type: identityDocumentType,
      source_declaration: sourceDeclaration,
      policy_accepted: true,
      policy_version: "seller-v1",
      policy_accepted_at: new Date().toISOString(),
      evidence_paths: paths,
      evidence_types: types,
    };
  } else if (selectedModule === "sell_harvest") {
    const farmingTypes = Array.isArray(input.farmingTypes) ? input.farmingTypes.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 10) : [];
    const allowed = new Set(["rice","vegetables","fruits","pulses","oilseeds","spices","flowers","livestock","fishery","mixed"]);
    const farmDescription = clean(input.farmDescription, 2000);
    if (!farmingTypes.length || farmingTypes.some((item) => !allowed.has(item)) || farmDescription.length < 20) {
      return NextResponse.json({ error: "কমপক্ষে একটি চাষের ধরন এবং খামার/ফসলের ২০ অক্ষরের বিবরণ দিন।" }, { status: 400 });
    }
    applicantType = "farmer";
    applicantData = { schema_version: 2, seller_level: sellerLevel, contact_name: contactName,
      contact_phone: normalizedContactPhone, district, upazila, full_address: fullAddress,
      identity_document_type: identityDocumentType, farming_types: farmingTypes, farm_description: farmDescription,
      source_declaration: sourceDeclaration, policy_accepted: true, policy_version: "seller-v1",
      policy_accepted_at: new Date().toISOString(), evidence_paths: paths, evidence_types: types };
  } else if (selectedModule === "transport") {
    const serviceArea = clean(input.serviceArea, 500);
    const vehicleType = clean(input.vehicleType, 30);
    const capacityKg = Number(input.capacityKg);
    const vehicleRegistration = clean(input.vehicleRegistration, 40);
    const allowedVehicles = new Set(["van","pickup","truck","covered","refrigerated"]);
    if (!serviceArea || !allowedVehicles.has(vehicleType) || !Number.isFinite(capacityKg) || capacityKg <= 0 ||
      vehicleRegistration.length < 2) {
      return NextResponse.json({ error: "যানবাহনের ধরন, বহনক্ষমতা, নিবন্ধন নম্বর ও সেবার এলাকা সঠিকভাবে দিন।" }, { status: 400 });
    }
    if (!resubmitApplicationId) {
      const { error: transportProfileError } = await supabase.rpc("upsert_transport_partner_identity", {
        p_full_name: contactName, p_phone: contactPhone.replace(/[\s()-]/g, ""),
        p_district: district, p_vehicle_type: vehicleType, p_capacity_kg: capacityKg,
        p_vehicle_registration: vehicleRegistration, p_notes: serviceArea,
      });
      if (transportProfileError) return NextResponse.json({ error: "Transport partner details could not be saved" }, { status: 409 });
    }
    applicantType = "transport_partner";
    applicantData = { schema_version: 2, seller_level: sellerLevel, contact_name: contactName,
      contact_phone: normalizedContactPhone, district, upazila, full_address: fullAddress,
      identity_document_type: identityDocumentType, service_area: serviceArea, vehicle_type: vehicleType,
      capacity_kg: capacityKg, vehicle_registration: vehicleRegistration,
      source_declaration: sourceDeclaration, policy_accepted: true, policy_version: "seller-v1",
      policy_accepted_at: new Date().toISOString(), evidence_paths: paths, evidence_types: types };
  } else if (selectedModule === "farm_management") {
    const farmName = clean(input.farmName, 180);
    const farmDescription = clean(input.farmDescription, 2000);
    const farmSize = clean(input.farmSize, 80);
    if (!farmName || farmDescription.length < 20) {
      return NextResponse.json({ error: "খামার/প্রতিষ্ঠানের নাম এবং অন্তত ২০ অক্ষরের বিবরণ দিন।" }, { status: 400 });
    }
    applicantType = "farm_operator";
    applicantData = { schema_version: 2, seller_level: sellerLevel, farm_name: farmName, farm_size: farmSize || null,
      farm_description: farmDescription, contact_name: contactName, contact_phone: normalizedContactPhone,
      district, upazila, full_address: fullAddress, identity_document_type: identityDocumentType,
      source_declaration: sourceDeclaration, policy_accepted: true, policy_version: "seller-v1",
      policy_accepted_at: new Date().toISOString(), evidence_paths: paths, evidence_types: types };
  } else {
    const employerName = clean(input.employerName, 180);
    const employerAddress = clean(input.employerAddress, 300);
    const employerDescription = clean(input.employerDescription, 2000);
    const hiringTypes = Array.isArray(input.hiringTypes) ? input.hiringTypes.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
    const allowedHiringTypes = new Set(["full_time","part_time","seasonal","contract","farm_workers","agronomist","sales","other"]);
    if (!employerName || !employerAddress || employerDescription.length < 20 ||
      !hiringTypes.length || hiringTypes.some((item) => !allowedHiringTypes.has(item))) {
      return NextResponse.json({ error: "প্রতিষ্ঠানের নাম, ঠিকানা, বিবরণ এবং নিয়োগের ধরন নির্বাচন করুন।" }, { status: 400 });
    }
    applicantType = "employer";
    applicantData = { schema_version: 2, seller_level: sellerLevel, employer_name: employerName,
      employer_address: employerAddress, employer_description: employerDescription, hiring_types: hiringTypes,
      contact_name: contactName, contact_phone: normalizedContactPhone,
      district, upazila, full_address: fullAddress, identity_document_type: identityDocumentType,
      source_declaration: sourceDeclaration, policy_accepted: true, policy_version: "seller-v1",
      policy_accepted_at: new Date().toISOString(), evidence_paths: paths, evidence_types: types };
  }

  if (JSON.stringify(applicantData).length > 32000) {
    return NextResponse.json({ error: "Application details are too large. Please shorten the text and try again." }, { status: 413 });
  }

  if (resubmitApplicationId) {
    const { error: resubmitError } = await supabase.rpc("resubmit_module_access_application", {
      p_application_id: resubmitApplicationId,
      p_applicant_data: applicantData,
    });
    if (resubmitError) {
      return NextResponse.json({ error: "Corrected application could not be resubmitted" }, { status: 409 });
    }
    return NextResponse.json({ application: { id: resubmitApplicationId, module: selectedModule, status: "pending" }, resubmitted: true }, { status: 200 });
  }

  const { data: application, error } = await supabase.from("module_access_applications").insert({
    user_id: user.id,
    module: selectedModule,
    applicant_type: applicantType,
    organization_id: organizationId,
    applicant_data: applicantData,
    status:"pending",
  }).select("id,module,status,created_at").single();

  if (error || !application) {
    return NextResponse.json({ error: error?.code === "23505" ? "An application is already open" : "Application could not be submitted" }, { status: 409 });
  }
  return NextResponse.json({ application }, { status: 201 });
}
