/**
 * Canonical application-level role catalogue.
 *
 * A role describes a user's workspace intent. It is NOT proof of identity,
 * verification, ownership, or permission. Protected actions must continue to
 * use server-side RLS/module grants and resource ownership checks.
 */
export const AGRIVA_ROLES = [
  "farmer",
  "buyer",
  "seller",
  "reseller",
  "transport",
  "job_seeker",
  "worker",
  "employer",
  "student",
  "educator",
  "expert",
  "agriculturist",
  "rooftop_gardener",
  "organization",
  "admin",
] as const;

export type AgrivaRole = (typeof AGRIVA_ROLES)[number];

export const SELF_SERVICE_ROLES = [
  "farmer",
  "buyer",
  "seller",
  "transport",
  "job_seeker",
  "employer",
  "student",
  "agriculturist",
  "rooftop_gardener",
] as const satisfies readonly AgrivaRole[];

export type SelfServiceAgrivaRole = (typeof SELF_SERVICE_ROLES)[number];

/** Legacy values kept readable; aliases do not create or grant memberships. */
const ROLE_ALIASES: Readonly<Record<string, AgrivaRole>> = {
  transport_provider: "transport",
  gardener: "rooftop_gardener",
  agronomist: "agriculturist",
};

const ROLE_HOME: Record<AgrivaRole, string> = {
  farmer: "/dashboard/farmer",
  buyer: "/marketplace",
  seller: "/seller/products",
  reseller: "/dashboard/reseller",
  transport: "/transport",
  job_seeker: "/jobs",
  worker: "/jobs",
  employer: "/jobs",
  student: "/learn",
  educator: "/learn",
  expert: "/learn",
  agriculturist: "/learn",
  rooftop_gardener: "/garden",
  organization: "/seller/products",
  admin: "/admin",
};

const ROLE_LABEL_BN: Record<AgrivaRole, string> = {
  farmer: "কৃষক",
  buyer: "ক্রেতা",
  seller: "ব্যবসায়ী",
  reseller: "রিসেলার",
  transport: "পরিবহন সেবাদাতা",
  job_seeker: "চাকরিপ্রার্থী",
  worker: "কৃষিশ্রমিক",
  employer: "নিয়োগদাতা",
  student: "কৃষি শিক্ষার্থী",
  educator: "প্রশিক্ষক",
  expert: "কৃষি বিশেষজ্ঞ",
  agriculturist: "কৃষিবিদ",
  rooftop_gardener: "ছাদবাগানকারী",
  organization: "প্রতিষ্ঠান",
  admin: "অ্যাডমিন",
};


const ROLE_LABEL_EN: Record<AgrivaRole, string> = {
  farmer: "Farmer",
  buyer: "Buyer",
  seller: "Business / Company / Dealer",
  reseller: "Reseller",
  transport: "Transport provider",
  job_seeker: "Job seeker",
  worker: "Agricultural worker",
  employer: "Employer",
  student: "Agriculture student",
  educator: "Educator",
  expert: "Agriculture expert",
  agriculturist: "Agriculturist",
  rooftop_gardener: "Rooftop gardener",
  organization: "Organization",
  admin: "Administrator",
};

const ROLE_DESCRIPTION_BN: Record<AgrivaRole, string> = {
  farmer: "খামার ও ফসল পরিচালনা",
  buyer: "কৃষিপণ্য খুঁজুন ও অর্ডার করুন",
  seller: "ব্যবসার পণ্য ও অর্ডার পরিচালনা",
  reseller: "রেফারেল ও কমিশন পরিচালনা",
  transport: "কৃষিপণ্য পরিবহন",
  job_seeker: "চাকরির সুযোগ খুঁজুন",
  worker: "কৃষি খাতে কাজের সুযোগ খুঁজুন",
  employer: "চাকরি ও কর্মী ব্যবস্থাপনা",
  student: "কৃষি বিষয়ে শিখুন",
  educator: "শিক্ষা ও প্রশিক্ষণ কার্যক্রম",
  expert: "কৃষি জ্ঞান ও পরামর্শ",
  agriculturist: "কৃষি জ্ঞান ও পরামর্শ",
  rooftop_gardener: "নিজের বাগান পরিচালনা",
  organization: "প্রতিষ্ঠানের কার্যক্রম পরিচালনা",
  admin: "অনুমোদিত প্রশাসনিক কাজ",
};

const ROLE_SET: ReadonlySet<string> = new Set(AGRIVA_ROLES);

export function normalizeAgrivaRole(value: unknown): AgrivaRole | null {
  if (typeof value !== "string") return null;
  if (ROLE_SET.has(value)) return value as AgrivaRole;
  return ROLE_ALIASES[value] ?? null;
}

export function isAgrivaRole(value: unknown): value is AgrivaRole {
  return normalizeAgrivaRole(value) !== null;
}

export function isSelfServiceAgrivaRole(value: unknown): value is SelfServiceAgrivaRole {
  return typeof value === "string" && (SELF_SERVICE_ROLES as readonly string[]).includes(value);
}

export function getAgrivaRoleLabel(role: unknown): string | null {
  const canonical = normalizeAgrivaRole(role);
  return canonical ? ROLE_LABEL_BN[canonical] : null;
}

export function getRoleHome(role: unknown) {
  const canonical = normalizeAgrivaRole(role);
  return canonical ? ROLE_HOME[canonical] : "/auth";
}


export function getAgrivaRoleLabelEn(role: unknown): string | null {
  const canonical = normalizeAgrivaRole(role);
  return canonical ? ROLE_LABEL_EN[canonical] : null;
}

export function getAgrivaRoleDescription(role: unknown): string | null {
  const canonical = normalizeAgrivaRole(role);
  return canonical ? ROLE_DESCRIPTION_BN[canonical] : null;
}

/**
 * Legacy profiles historically used the primary role "reseller" as a seller
 * persona in the self-service role picker. Keep that compatibility mapping
 * local to profile migration; reseller membership itself remains distinct.
 */
export function normalizeLegacyProfileSelfServiceRole(value: unknown): SelfServiceAgrivaRole | null {
  const candidate = value === "reseller" ? "seller" : normalizeAgrivaRole(value);
  return candidate && isSelfServiceAgrivaRole(candidate) ? candidate : null;
}
