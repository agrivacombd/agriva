import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";

type ModuleKey = "plant_market" | "marketplace";
const isModule = (value: unknown): value is ModuleKey => value === "plant_market" || value === "marketplace";

async function getAdmin() {
  const access = await requireAdminApi("identity.review");
  return access.ok ? { ok: true as const, supabase: access.supabase, user: access.user } : { ok: false as const, response: access.response };
}

export async function GET() {
  const access = await getAdmin();
  if (!access.ok) return access.response;

  const { data: grants, error } = await access.supabase.from("user_module_grants")
    .select("id,user_id,module,permission,scope_type,scope_id,status,granted_at,expires_at,reason")
    .in("module", ["plant_market", "marketplace"])
    .in("status", ["active", "suspended", "revoked", "expired"])
    .order("granted_at", { ascending: false }).limit(1000);
  if (error) return NextResponse.json({ error: "Seller access records could not be loaded." }, { status: 400 });

  const rows = grants || [];
  const userIds = [...new Set(rows.map(row => row.user_id))];
  const organizationIds = [...new Set(rows.map(row => row.scope_id).filter((id): id is string => Boolean(id)))];
  if (!userIds.length) return NextResponse.json({ sellers: [] });

  const [profiles, organizations, gardeners, controls] = await Promise.all([
    access.supabase.from("profiles").select("id,full_name,phone,business_name,business_address,business_district,trade_license_number,trade_license_expiry").in("id", userIds),
    organizationIds.length ? access.supabase.from("organizations").select("id,owner_id,name,organization_type,status").in("id", organizationIds) : Promise.resolve({ data: [], error: null }),
    access.supabase.from("gardener_profiles").select("user_id,district,gardening_types,experience_note,verification_status").in("user_id", userIds),
    access.supabase.from("admin_seller_access_controls").select("user_id,module,scope_id,suspended").in("user_id", userIds),
  ]);

  if (profiles.error || controls.error) return NextResponse.json({ error: "Seller profile or access-control details could not be loaded." }, { status: 400 });
  const profileById = new Map((profiles.data || []).map(profile => [profile.id, profile]));
  const organizationById = new Map((organizations.data || []).map(organization => [organization.id, organization]));
  const gardenerById = new Map((gardeners.data || []).map(profile => [profile.user_id, profile]));
  const controlByKey = new Map((controls.data || []).map(control => [
    [control.user_id, control.module, control.scope_id || "global"].join(":"),
    control,
  ]));
  const sellers = rows.map(grant => {
    const control = controlByKey.get([grant.user_id, grant.module, grant.scope_id || "global"].join(":"));
    const expired = grant.status === "active" && grant.expires_at && new Date(grant.expires_at).getTime() <= Date.now();
    return {
      ...grant,
      status: control?.suspended ? "suspended" : expired ? "expired" : grant.status,
      profile: profileById.get(grant.user_id) || null,
      organization: grant.scope_id ? organizationById.get(grant.scope_id) || null : null,
      gardener: gardenerById.get(grant.user_id) || null,
    };
  });
  return NextResponse.json({ sellers });
}

export async function PATCH(request: NextRequest) {
  const access = await getAdmin();
  if (!access.ok) return access.response;
  const body = await request.json().catch(() => null);
  if (!body || !isModule(body.module) || typeof body.user_id !== "string") {
    return NextResponse.json({ error: "Seller and module are required." }, { status: 400 });
  }

  if (body.kind === "access") {
    const action = body.action;
    const allowedActions = ["update", "suspend", "reactivate", "revoke"];
    if (!allowedActions.includes(action)) return NextResponse.json({ error: "Unknown access action." }, { status: 400 });
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (reason.length < 10 || reason.length > 500) {
      return NextResponse.json({ error: "Please provide a reason between 10 and 500 characters." }, { status: 400 });
    }
    const scopeId = body.module === "marketplace" ? String(body.scope_id || "") : null;
    if (body.module === "marketplace" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(scopeId || "")) {
      return NextResponse.json({ error: "Marketplace organization scope is required." }, { status: 400 });
    }
    const permissions = Array.isArray(body.permissions) ? body.permissions : null;
    if (action === "update" && (!permissions || permissions.length > 3 || permissions.some((value: unknown) => !["read", "create", "update"].includes(String(value))) || new Set(permissions).size !== permissions.length)) {
      return NextResponse.json({ error: "Select only unique read, create and update permissions." }, { status: 400 });
    }
    let expiresAt: string | null = null;
    if (action === "update" && body.expires_at !== undefined && body.expires_at !== null && body.expires_at !== "") {
      const dateOnly = typeof body.expires_at === "string" ? body.expires_at : "";
      const dateCheck = /^\d{4}-\d{2}-\d{2}$/.test(dateOnly) ? new Date(`${dateOnly}T00:00:00.000Z`) : null;
      if (!dateCheck || Number.isNaN(dateCheck.getTime()) || dateCheck.toISOString().slice(0, 10) !== dateOnly) {
        return NextResponse.json({ error: "Permission expiry must be a valid calendar date." }, { status: 400 });
      }
      expiresAt = new Date(`${dateOnly}T23:59:59+06:00`).toISOString();
      if (new Date(expiresAt).getTime() <= Date.now()) {
        return NextResponse.json({ error: "Permission expiry must be a future date." }, { status: 400 });
      }
    }
    const { data, error } = await access.supabase.rpc("admin_manage_seller_access", {
      p_user_id: body.user_id,
      p_module: body.module,
      p_scope_id: scopeId,
      p_action: action,
      p_permissions: permissions,
      p_reason: reason,
      p_expires_at: expiresAt,
    });
    if (error) return NextResponse.json({ error: error.message || "Seller access could not be updated." }, { status: 400 });
    return NextResponse.json({ result: data });
  }

  if (body.kind === "profile") {
    const profileReason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (profileReason.length < 10 || profileReason.length > 500) return NextResponse.json({ error: "Please provide a reason between 10 and 500 characters." }, { status: 400 });
    const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
    const organizationId = body.module === "marketplace" ? String(body.scope_id || "") : null;
    const gardenerTypes = Array.isArray(body.gardening_types) ? body.gardening_types.filter((value: unknown): value is string => typeof value === "string").slice(0, 30) : null;
    const { data, error } = await access.supabase.rpc("admin_update_seller_profile", {
      p_user_id: body.user_id,
      p_full_name: text(body.full_name),
      p_business_name: text(body.business_name),
      p_business_address: text(body.business_address),
      p_business_district: text(body.business_district),
      p_trade_license_number: text(body.trade_license_number),
      p_trade_license_expiry: text(body.trade_license_expiry) || null,
      p_organization_id: organizationId,
      p_organization_name: text(body.organization_name) || null,
      p_organization_type: text(body.organization_type) || null,
      p_gardener_district: text(body.gardener_district) || null,
      p_gardening_types: gardenerTypes,
      p_experience_note: text(body.experience_note) || null,
      p_reason: text(body.reason),
    });
    if (error) return NextResponse.json({ error: error.message || "Seller profile could not be updated." }, { status: 400 });
    return NextResponse.json({ result: data });
  }

  return NextResponse.json({ error: "Unknown seller management operation." }, { status: 400 });
}
