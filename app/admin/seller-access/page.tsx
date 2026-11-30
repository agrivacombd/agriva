import SellerManagementDashboard from "@/components/admin/SellerManagementDashboard";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminPrimitives";
import { requireAdminPage } from "@/lib/admin/authz";

export const metadata = {
  title: "Seller Access | AGRIVA Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSellerAccessPage() {
  await requireAdminPage("identity.review");

  return (
    <AdminPage className="mx-auto w-full max-w-7xl p-4 sm:p-6">
      <AdminPageHeader
        eyebrow="People & access"
        title="Seller Management"
        description="Manage Plant Market and Marketplace seller access. Changes are restricted to administrators and recorded in the audit log."
      />
      <SellerManagementDashboard />
    </AdminPage>
  );
}
