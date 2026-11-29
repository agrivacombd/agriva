"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPage } from "@/lib/admin/authz";

const SELLER_MODULES = ["plant_market", "marketplace"] as const;

export async function appointSellerFromApplication(formData: FormData) {
  const applicationId = String(formData.get("applicationId") || "").trim();
  const expectedModule = String(formData.get("expectedModule") || "").trim();
  const targetModules = [...new Set(formData.getAll("targetModules").map((value) => String(value).trim()))];
  const reviewNote = String(formData.get("reviewNote") || "").trim().slice(0, 700);
  const organizationName = String(formData.get("marketplaceOrganizationName") || "").trim().slice(0, 180);
  const organizationType = String(formData.get("marketplaceOrganizationType") || "").trim();

  if (!/^[0-9a-f-]{36}$/i.test(applicationId)) {
    throw new Error("Invalid application reference.");
  }
  if (!SELLER_MODULES.includes(expectedModule as (typeof SELLER_MODULES)[number])) {
    throw new Error("Invalid seller application module.");
  }
  if (!targetModules.length || targetModules.some((module) => !SELLER_MODULES.includes(module as (typeof SELLER_MODULES)[number])) || !targetModules.includes(expectedModule)) {
    throw new Error("Keep the submitted seller module selected and choose a valid appointment.");
  }
  if (expectedModule === "plant_market" && targetModules.includes("marketplace")) {
    if (organizationName.length < 2 || !["company", "shop", "dealer", "cooperative", "farm_business", "other"].includes(organizationType)) {
      throw new Error("Marketplace appointment requires a business name and organization type.");
    }
  }

  const { supabase } = await requireAdminPage("identity.review");
  const { error } = await supabase.rpc("admin_appoint_seller_from_application", {
    p_application_id: applicationId,
    p_target_modules: targetModules,
    p_review_note: reviewNote || null,
    p_marketplace_organization_name: organizationName || null,
    p_marketplace_organization_type: organizationType || null,
  });

  if (error) {
    if (error.code === "P0002") {
      throw new Error("This application has already been reviewed or is no longer pending.");
    }
    if (error.code === "42501") {
      throw new Error(error.message.includes("phone number") ? "The applicant's exact phone number must be SMS verified before appointment." : "Admin appointment was not authorized or the applicant's phone verification is incomplete.");
    }
    if (error.code === "22023" || error.code === "23514") {
      throw new Error(error.message || "Please check the selected seller modules and business details.");
    }
    throw new Error("Seller appointment failed. No appointment was recorded.");
  }

  revalidatePath("/admin/identity-verification");
  revalidatePath("/admin/seller-applications");
  revalidatePath("/admin/plant-market-applications");
  revalidatePath("/admin/audit");
  revalidatePath("/dashboard");
}
