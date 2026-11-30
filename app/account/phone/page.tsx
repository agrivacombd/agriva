import PhoneVerificationForm from "@/components/account/PhoneVerificationForm";
import { safeAuthNextPath } from "@/lib/auth/safe-next";

export default async function AccountPhonePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const requested = Array.isArray(params.next) ? params.next[0] : params.next;
  const returnTo = safeAuthNextPath(requested, "/dashboard");

  return (
    <main className="min-h-screen bg-[#f5f8f2] px-4 py-10 text-[#173b2d] sm:px-6">
      <PhoneVerificationForm returnTo={returnTo}/>
    </main>
  );
}
