import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { findMarketplaceOrganizationWithAccess } from "@/lib/authz/module-access";

export const metadata: Metadata = {
  title: "Organization Team | AGRIVA Seller Centre",
  robots: { index: false, follow: false },
};

const MEMBER_ROLES = ["manager", "catalog_manager", "order_manager", "staff", "accountant"] as const;
type MemberRole = (typeof MEMBER_ROLES)[number];
const ROLE_LABELS: Record<MemberRole, string> = {
  manager: "ব্যবসা ম্যানেজার",
  catalog_manager: "পণ্য ও স্টক ম্যানেজার",
  order_manager: "অর্ডার ম্যানেজার",
  staff: "সাধারণ স্টাফ (শুধু দেখা)",
  accountant: "হিসাবরক্ষক",
};

async function requireOrganizationOwner() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=/seller/team");
  const access = await findMarketplaceOrganizationWithAccess("manage_members");
  if (!access.allowed) redirect("/seller/products?notice=team_access_denied");
  return { supabase, user, access };
}

async function inviteOrganizationMember(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("member_role") ?? "") as MemberRole;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !MEMBER_ROLES.includes(role)) {
    redirect("/seller/team?notice=invalid_invite");
  }

  const { supabase, user, access } = await requireOrganizationOwner();
  try {
    const admin = createSupabaseAdminClient();
    let targetUserId: string | null = null;
    const { data: listed, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;
    const existing = listed.users.find((candidate) => candidate.email?.toLowerCase() === email);
    if (existing) {
      targetUserId = existing.id;
    } else {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
      if (error) throw error;
      targetUserId = data.user?.id ?? null;
    }
    if (!targetUserId) throw new Error("Invitation did not return a user id.");

    const { error: memberError } = await supabase.from("organization_members").upsert({
      organization_id: access.organizationId,
      user_id: targetUserId,
      member_role: role,
      status: "active",
      invited_by: user.id,
    }, { onConflict: "organization_id,user_id" });
    if (memberError) throw memberError;
  } catch (error) {
    console.error("Organization member invitation failed", {
      message: error instanceof Error ? error.message : "unknown",
    });
    redirect("/seller/team?notice=invite_failed");
  }
  revalidatePath("/seller/team");
  revalidatePath("/seller/products");
  revalidatePath("/seller/orders");
  redirect("/seller/team?notice=member_added");
}

async function updateOrganizationMember(formData: FormData) {
  "use server";
  const memberId = String(formData.get("member_id") ?? "");
  const role = String(formData.get("member_role") ?? "") as MemberRole;
  if (!/^[0-9a-f-]{36}$/i.test(memberId) || !MEMBER_ROLES.includes(role)) {
    redirect("/seller/team?notice=invalid_update");
  }
  const { supabase, access } = await requireOrganizationOwner();
  const { data, error } = await supabase.from("organization_members")
    .update({ member_role: role })
    .eq("id", memberId)
    .eq("organization_id", access.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) redirect("/seller/team?notice=update_failed");
  revalidatePath("/seller/team");
  redirect("/seller/team?notice=member_updated");
}

async function setOrganizationMemberStatus(formData: FormData) {
  "use server";
  const memberId = String(formData.get("member_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(memberId) || !["active", "suspended"].includes(status)) {
    redirect("/seller/team?notice=invalid_update");
  }
  const { supabase, access } = await requireOrganizationOwner();
  const { data, error } = await supabase.from("organization_members")
    .update({ status })
    .eq("id", memberId)
    .eq("organization_id", access.organizationId)
    .select("id")
    .maybeSingle();
  if (error || !data) redirect("/seller/team?notice=update_failed");
  revalidatePath("/seller/team");
  redirect("/seller/team?notice=member_updated");
}

export default async function SellerTeamPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params?.notice === "string" ? params.notice : "";
  const { supabase, access } = await requireOrganizationOwner();
  const [{ data: organization }, { data: members, error }] = await Promise.all([
    supabase.from("organizations").select("id,name").eq("id", access.organizationId).maybeSingle(),
    supabase.from("organization_members")
      .select("id,user_id,member_role,status,created_at")
      .eq("organization_id", access.organizationId)
      .order("created_at", { ascending: true })
      .limit(200),
  ]);

  let emailByUserId = new Map<string, string>();
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    emailByUserId = new Map((data?.users ?? []).map((item) => [item.id, item.email ?? ""]));
  } catch {
    // Member IDs remain visible if Auth administration is temporarily unavailable.
  }

  const notices: Record<string, string> = {
    member_added: "সদস্য যোগ করা হয়েছে। নতুন ব্যবহারকারী হলে ইমেইলে invitation পাঠানো হয়েছে।",
    member_updated: "সদস্যের permission role বা access status আপডেট হয়েছে।",
    invalid_invite: "সঠিক ইমেইল ও একটি অনুমোদিত staff role নির্বাচন করুন।",
    invite_failed: "সদস্য যোগ করা যায়নি। ইমেইল invitation ও organization access যাচাই করুন।",
    invalid_update: "সদস্যের তথ্য সঠিক নয়।",
    update_failed: "সদস্যের permission পরিবর্তন করা যায়নি।",
  };

  return (
    <main className="min-h-screen bg-[#f5f8f1] px-4 py-8 text-[#17351f] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="rounded-2xl bg-[#123b27] p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-100">AGRIVA Organization</p>
          <h1 className="mt-2 text-3xl font-black">টিম ও অনুমতি</h1>
          <p className="mt-2 text-sm text-emerald-50/90">{organization?.name ?? "আপনার verified business"} · staff-দের দায়িত্ব অনুযায়ী catalog বা order access দিন</p>
        </header>
        <nav className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
          <Link href="/seller/products" className="rounded-xl bg-white px-4 py-3">পণ্য</Link>
          <Link href="/seller/orders" className="rounded-xl bg-white px-4 py-3">অর্ডার</Link>
          <Link href="/dashboard" className="rounded-xl bg-white px-4 py-3">ড্যাশবোর্ড</Link>
        </nav>

        {notices[notice] && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-semibold">{notices[notice]}</p>}

        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black">নতুন টিম সদস্য যোগ করুন</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">বিদ্যমান AGRIVA account-এর ইমেইল দিলে সরাসরি যুক্ত হবে; নতুন account হলে invitation email পাঠানো হবে।</p>
          <form action={inviteOrganizationMember} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label className="text-sm font-bold">ইমেইল
              <input name="email" type="email" required maxLength={254} className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal" placeholder="staff@example.com" />
            </label>
            <label className="text-sm font-bold">দায়িত্ব
              <select name="member_role" required defaultValue="staff" className="mt-2 min-h-11 w-full rounded-xl border px-3 font-normal">
                {MEMBER_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
              </select>
            </label>
            <button className="self-end rounded-xl bg-emerald-900 px-5 py-3 text-sm font-extrabold text-white">সদস্য যোগ করুন</button>
          </form>
        </section>

        <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black">বর্তমান সদস্য</h2>
          {error ? <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm">সদস্য তালিকা লোড করা যায়নি। পরে আবার চেষ্টা করুন।</p> : !members?.length ? <p className="mt-4 text-sm text-slate-600">এখনো কোনো staff member যোগ করা হয়নি।</p> : (
            <div className="mt-4 space-y-3">
              {members.map((member) => {
                const role = MEMBER_ROLES.includes(member.member_role as MemberRole) ? member.member_role as MemberRole : "staff";
                return (
                  <article key={member.id} className="rounded-xl border p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all font-bold">{emailByUserId.get(member.user_id) || member.user_id}</p>
                        <p className="mt-1 text-xs text-slate-500">সদস্য ID: {member.id}</p>
                        <p className="mt-1 text-xs font-semibold text-slate-600">বর্তমান দায়িত্ব: {ROLE_LABELS[role]} · {member.status === "active" ? "সক্রিয়" : member.status === "suspended" ? "স্থগিত" : "আমন্ত্রণ অপেক্ষমাণ"}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-end gap-3">
                      <form action={updateOrganizationMember} className="flex flex-wrap items-end gap-2">
                        <input type="hidden" name="member_id" value={member.id} />
                        <label className="text-xs font-bold">দায়িত্ব পরিবর্তন
                          <select name="member_role" defaultValue={role} className="mt-1 min-h-10 rounded-lg border px-3 text-sm">
                            {MEMBER_ROLES.map((item) => <option key={item} value={item}>{ROLE_LABELS[item]}</option>)}
                          </select>
                        </label>
                        <button className="min-h-10 rounded-lg border px-3 text-sm font-bold">সংরক্ষণ</button>
                      </form>
                      <form action={setOrganizationMemberStatus}>
                        <input type="hidden" name="member_id" value={member.id} />
                        <input type="hidden" name="status" value={member.status === "active" ? "suspended" : "active"} />
                        <button className="min-h-10 rounded-lg border border-rose-200 px-3 text-sm font-bold text-rose-800">
                          {member.status === "active" ? "Access স্থগিত" : "Access চালু"}
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
