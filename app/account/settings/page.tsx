import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import AccountSettingsForm, { type AccountProfile, type ProfileChangeRequest } from "@/components/account/AccountSettingsForm";

export default async function AccountSettingsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/account/settings");

  const [{ data: profile, error: profileError }, { data: requests, error: requestsError }, { data: grants }] = await Promise.all([
    supabase.from("profiles")
      .select("full_name,role,business_name,business_address,business_district,trade_license_number,seed_registration_number,other_registration_details")
      .eq("id", user.id).maybeSingle(),
    supabase.from("profile_change_requests")
      .select("id,requested_changes,status,admin_note,created_at,reviewed_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
    supabase.from("user_module_grants").select("module").eq("user_id", user.id).eq("status", "active").or("expires_at.is.null,expires_at.gt." + new Date().toISOString()).in("module", ["marketplace","plant_market"]),
  ]);

  if (profileError || requestsError) {
    return <main className="min-h-screen bg-[#f5f8f2] px-4 py-12 text-[#173b2d]"><div className="mx-auto max-w-3xl rounded-2xl bg-white p-6"><h1 className="text-2xl font-black">Account Settings</h1><p className="mt-3 text-sm text-rose-700">আপনার Account তথ্য লোড করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।</p></div></main>;
  }

  const role = String(profile?.role ?? "");
  const isSeller = ["seller","reseller","organization"].includes(role) || (grants ?? []).length > 0;
  const initialProfile: AccountProfile = {
    full_name: profile?.full_name ?? "",
    business_name: profile?.business_name ?? "",
    business_address: profile?.business_address ?? "",
    business_district: profile?.business_district ?? "",
    trade_license_number: profile?.trade_license_number ?? "",
    seed_registration_number: profile?.seed_registration_number ?? "",
    other_registration_details: profile?.other_registration_details ?? "",
  };

  return (
    <AccountSettingsForm
      initialProfile={initialProfile}
      isSeller={isSeller}
      phone={user.phone ?? ""}
      phoneVerified={Boolean(user.phone_confirmed_at)}
      requests={(requests ?? []) as ProfileChangeRequest[]}
    />
  );
}
