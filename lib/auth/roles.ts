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

/** Kept as an export for older imports; values now cover the canonical catalogue. */
export { ROLE_HOME };
