import { requireAdminPage } from "@/lib/admin/authz";
import { AdminPage, AdminPageHeader, AdminEmptyState, AdminErrorState } from "@/components/admin/ui/AdminPrimitives";
import ProfileChangeRequests, { type ProfileChangeRequestItem } from "@/components/admin/ProfileChangeRequests";

export default async function AdminProfileChangeRequestsPage() {
  const { supabase } = await requireAdminPage("identity.review");
  const { data, error } = await supabase.from("profile_change_requests")
    .select("id,user_id,requested_changes,status,admin_note,created_at")
    .in("status", ["pending","under_review"])
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    return <AdminPage><AdminPageHeader title="Profile change requests" description="Review user and seller profile updates."/><AdminErrorState title="আবেদন লোড করা যায়নি" description="Database policy এবং migration status যাচাই করুন।"/></AdminPage>;
  }

  const userIds = [...new Set((data ?? []).map((item) => item.user_id))];
  const { data: profiles, error: profileError } = userIds.length
    ? await supabase.from("profiles").select("id,full_name,role").in("id", userIds)
    : { data: [], error: null };
  if (profileError) {
    return <AdminPage><AdminPageHeader title="Profile change requests" description="Review user and seller profile updates."/><AdminErrorState title="Applicant information unavailable" description="Profile read permission যাচাই করুন।"/></AdminPage>;
  }

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const items: ProfileChangeRequestItem[] = (data ?? []).map((item) => {
    const profile = profileById.get(item.user_id);
    return {
      ...item,
      applicant_name: profile?.full_name || "AGRIVA User",
      applicant_role: profile?.role || "user",
    };
  });

  return (
    <AdminPage><AdminPageHeader title="Profile change requests" description="সাধারণ User ও Seller-এর তথ্য পরিবর্তনের আবেদন যাচাই, অনুমোদন বা প্রত্যাখ্যান করুন।"/>
      {items.length === 0
        ? <AdminEmptyState title="কোনো অপেক্ষমাণ আবেদন নেই" description="নতুন আবেদন এলে এখানে দেখা যাবে।"/>
        : <ProfileChangeRequests items={items}/>}
    </AdminPage>
  );
}
