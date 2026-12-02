import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";

export const runtime = "nodejs";
const MODULES = ["plant_market", "marketplace", "sell_harvest", "transport", "farm_management", "employer"] as const;

export async function GET() {
  const access = await requireAdminApi("identity.review");
  if (!access.ok) return access.response;
  const { supabase } = access;
  const [{ data: settings, error: settingsError }, { data: invites, error: invitesError }] = await Promise.all([
    supabase.from("seller_pilot_settings").select("enabled,capacity,updated_at").eq("singleton", true).maybeSingle(),
    supabase.from("seller_pilot_invites").select("user_id,modules,note,invited_by,invited_at,revoked_at").order("invited_at", { ascending: false }).limit(500),
  ]);
  if (settingsError || invitesError) return NextResponse.json({ error: "Pilot configuration could not be loaded" }, { status: 503 });
  return NextResponse.json({ settings, invites: invites || [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const access = await requireAdminApi("identity.review");
  if (!access.ok) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid Pilot action" }, { status: 400 });
  const input = body as Record<string, unknown>;
  const action = input.action;
  let result;
  if (action === "invite") {
    const userId = typeof input.userId === "string" ? input.userId.trim() : "";
    const modules = Array.isArray(input.modules) ? input.modules : [];
    const note = typeof input.note === "string" ? input.note.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(userId) || modules.length < 1 || modules.length > MODULES.length ||
      !modules.every((module) => typeof module === "string" && (MODULES as readonly string[]).includes(module)) ||
      new Set(modules).size !== modules.length || note.length > 500) {
      return NextResponse.json({ error: "Seller account ID, valid modules and optional note are required" }, { status: 400 });
    }
    result = await access.supabase.rpc("admin_upsert_seller_pilot_invite", {
      p_user_id: userId, p_modules: modules, p_note: note,
    });
  } else if (action === "revoke") {
    const userId = typeof input.userId === "string" ? input.userId.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(userId)) return NextResponse.json({ error: "Valid Seller account ID is required" }, { status: 400 });
    result = await access.supabase.rpc("admin_revoke_seller_pilot_invite", { p_user_id: userId });
  } else if (action === "enable" || action === "disable") {
    result = await access.supabase.rpc("admin_set_seller_pilot_enabled", { p_enabled: action === "enable" });
  } else {
    return NextResponse.json({ error: "Unsupported Pilot action" }, { status: 400 });
  }
  if (result.error) {
    const status = result.error.code === "42501" ? 403 : result.error.code === "54000" ? 409 : 400;
    return NextResponse.json({ error: result.error.message || "Pilot action failed" }, { status });
  }
  return NextResponse.json({ success: true });
}
