export type AuthPhoneIdentity = {
  phone?: string | null;
  phone_confirmed_at?: string | null;
};

/**
 * Normalize Bangladesh mobile numbers to E.164.
 * This is deliberately limited to the currently supported Bangladesh checkout
 * market; adding countries requires a country-aware phone input and validation.
 */
export function normalizeBangladeshE164(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const digits = input.trim()
    .replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\s().-]/g, "")
    .replace(/^\+/, "");

  let local: string;
  if (digits.startsWith("00880")) local = "0" + digits.slice(5);
  else if (digits.startsWith("880")) local = "0" + digits.slice(3);
  else if (digits.startsWith("0")) local = digits;
  else if (digits.startsWith("1")) local = "0" + digits;
  else return null;

  return /^01[3-9]\d{8}$/.test(local) ? "+88" + local : null;
}

export function getVerifiedAuthPhone(user: AuthPhoneIdentity | null | undefined): string | null {
  if (!user?.phone || !user.phone_confirmed_at) return null;
  return normalizeBangladeshE164(user.phone);
}

export function matchesVerifiedAuthPhone(
  user: AuthPhoneIdentity | null | undefined,
  candidate: unknown,
): boolean {
  const verifiedPhone = getVerifiedAuthPhone(user);
  const candidatePhone = normalizeBangladeshE164(candidate);
  return Boolean(verifiedPhone && candidatePhone && verifiedPhone === candidatePhone);
}
