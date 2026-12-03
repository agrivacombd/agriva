import {
  AdminNotice,
  AdminPage as AdminPageLayout,
  AdminPageHeader,
  AdminPanel,
  AdminSectionHeader,
} from "@/components/admin/ui/AdminPrimitives";
import AIMaintenanceConsole from "@/components/admin/AIMaintenanceConsole";
import { requireAdminPage } from "@/lib/admin/authz";
import { getMaintenanceSnapshot } from "@/lib/admin/maintenance/snapshot";

export const dynamic = "force-dynamic";

export default async function AIMaintenancePage() {
  const { supabase } = await requireAdminPage("system.health.read");
  const snapshot = await getMaintenanceSnapshot(supabase);

  return (
    <AdminPageLayout className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-7xl p-4 sm:p-6">
      <AdminPageHeader
        eyebrow="System & governance"
        title="AI Maintenance Center"
        description="Agriva-র website ও core application data-এর read-only health overview এবং AI-assisted incident analysis."
      />
      <AdminNotice tone="warning">
        এই প্রথম সংস্করণটি সম্পূর্ণ read-only। এটি কোনো product, user, order, database schema, GitHub code বা deployment পরিবর্তন করতে পারে না।
      </AdminNotice>
      <AdminPanel className="mt-5">
        <AdminSectionHeader
          title="Live application snapshot"
          description={`সর্বশেষ পরীক্ষা: ${new Date(snapshot.checkedAt).toLocaleString("en-GB")}`}
          action={
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${snapshot.overallStatus === "healthy" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
              {snapshot.overallStatus === "healthy" ? "Checks passed" : "Attention needed"}
            </span>
          }
        />
        <AIMaintenanceConsole initialSnapshot={snapshot} />
      </AdminPanel>
    </AdminPageLayout>
  );
}
