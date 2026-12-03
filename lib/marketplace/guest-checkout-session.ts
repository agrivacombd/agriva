import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type BuyerSession = Awaited<ReturnType<typeof getVerifiedBuyer>>;

// One in-flight initializer is shared by product CTA and checkout navigation.
// This prevents parallel guest Auth calls from creating multiple cart owners.
let pendingBuyer: Promise<BuyerSession> | null = null;

async function getVerifiedBuyer() {
  const supabase = createSupabaseBrowserClient();
  const { data: session, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  if (!session.session?.user) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      throw new Error("অতিথি হিসেবে অর্ডার চালু করা যাচ্ছে না। পরে চেষ্টা করুন অথবা লগইন করুন।");
    }
  }

  // Never trust a browser-cached session alone before cart or checkout access.
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error("ক্রেতার সেশন যাচাই করা যায়নি। আবার চেষ্টা করুন অথবা লগইন করুন।");
  }

  return { supabase, user };
}

/**
 * Anonymous Auth users receive the authenticated JWT role, but remain
 * buyer-only in the database. APIs independently verify the JWT with getUser;
 * RLS and SECURITY DEFINER RPCs enforce ownership, stock and order integrity.
 */
export function ensureCheckoutBuyerSession() {
  if (!pendingBuyer) {
    pendingBuyer = getVerifiedBuyer().finally(() => {
      pendingBuyer = null;
    });
  }
  return pendingBuyer;
}
