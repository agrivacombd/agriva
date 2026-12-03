import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AgrivaModule = "plant_market" | "marketplace" | "employer" | "transport" | "sell_harvest" | "buyer_demands" | "farm_management";
export type ModulePermission = "read" | "create" | "update" | "delete" | "moderate" | "manage_members" | "manage_orders" | "manage_inventory";
export type ModuleScope = { type: "global"; id?: null } | { type: "organization" | "farm"; id: string };
export type ModuleAccessResult =
  | { allowed: true; userId: string }
  | { allowed: false; reason: "unauthenticated" | "forbidden" | "authorization_unavailable" };

/** Server-side check. The database binds the principal using auth.uid(); callers cannot nominate a user ID. */
export async function checkModuleAccess(module: AgrivaModule, permission: ModulePermission, scope: ModuleScope = { type: "global" }): Promise<ModuleAccessResult> {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { allowed: false, reason: "unauthenticated" };
  const { data, error } = await supabase.rpc("has_module_access", {
    p_module: module,
    p_permission: permission,
    p_scope_type: scope.type,
    p_scope_id: scope.type === "global" ? null : scope.id,
  });
  if (error || typeof data !== "boolean") return { allowed: false, reason: "authorization_unavailable" };
  return data ? { allowed: true, userId: user.id } : { allowed: false, reason: "forbidden" };
}

export async function requireModuleAccess(module: AgrivaModule, permission: ModulePermission, scope: ModuleScope = { type: "global" }) {
  const result = await checkModuleAccess(module, permission, scope);
  if (!result.allowed) return { ok: false as const, status: result.reason === "unauthenticated" ? 401 : result.reason === "forbidden" ? 403 : 503, error: result.reason };
  return { ok: true as const, userId: result.userId };
}

export type MarketplaceOrganizationPermission =
  | "read" | "create" | "update" | "delete"
  | "manage_catalog" | "manage_orders" | "manage_inventory"
  | "manage_members" | "manage_finance";

export type MarketplaceOrganizationAccess =
  | { allowed: true; userId: string; organizationId: string; organizationOwnerId: string }
  | { allowed: false; reason: "unauthenticated" | "forbidden" | "authorization_unavailable" };

/**
 * Resolve only organizations the current principal can actually operate.
 * The database helper enforces verified status, the owner's approved Marketplace
 * grant, active membership and member_role permission mapping in one place.
 */
export async function findMarketplaceOrganizationWithAccess(
  permission: MarketplaceOrganizationPermission
): Promise<MarketplaceOrganizationAccess> {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { allowed: false, reason: "unauthenticated" };

  // Resolve only the caller's own or active-member organizations. Avoid scanning
  // every verified organization and silently missing memberships beyond a global limit.
  const [ownedResult, memberResult] = await Promise.all([
    supabase.from("organizations")
      .select("id")
      .eq("owner_id", user.id)
      .eq("status", "verified")
      .limit(20),
    supabase.from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(100),
  ]);
  if (ownedResult.error || memberResult.error) {
    return { allowed: false, reason: "authorization_unavailable" };
  }
  const organizationIds = [...new Set([
    ...(ownedResult.data ?? []).map((organization) => organization.id),
    ...(memberResult.data ?? []).map((membership) => membership.organization_id),
  ])];
  if (!organizationIds.length) return { allowed: false, reason: "forbidden" };

  const { data: organizations, error } = await supabase
    .from("organizations")
    .select("id,owner_id")
    .in("id", organizationIds)
    .eq("status", "verified");
  if (error) return { allowed: false, reason: "authorization_unavailable" };
  if (!organizations?.length) return { allowed: false, reason: "forbidden" };

  let unavailable = false;
  const checks = await Promise.all(organizations.map(async (organization) => {
    const { data, error: accessError } = await supabase.rpc("can_manage_organization_marketplace", {
      p_organization_id: organization.id,
      p_permission: permission,
    });
    return { organization, allowed: !accessError && data === true, unavailable: Boolean(accessError) || typeof data !== "boolean" };
  }));
  for (const check of checks) {
    if (check.unavailable) unavailable = true;
    if (check.allowed) {
      return {
        allowed: true,
        userId: user.id,
        organizationId: check.organization.id,
        organizationOwnerId: check.organization.owner_id,
      };
    }
  }
  return { allowed: false, reason: unavailable ? "authorization_unavailable" : "forbidden" };
}

/** Legacy individual Farmer/Seller listings remain supported without an organization. */
export async function hasPersonalMarketplaceSellerAccess(userId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const [profileResult, membershipsResult] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userId).maybeSingle(),
    supabase.from("user_role_memberships").select("role").eq("user_id", userId),
  ]);
  if (profileResult.error || membershipsResult.error) return false;
  if (profileResult.data?.role === "farmer") return true;
  return (membershipsResult.data ?? []).some((membership) =>
    ["farmer", "seller", "organization"].includes(membership.role)
  );
}
