import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import { getMaintenanceSnapshot } from "@/lib/admin/maintenance/snapshot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApi("system.health.read");
  if (!access.ok) return access.response;

  try {
    const snapshot = await getMaintenanceSnapshot(access.supabase);
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("AGRIVA maintenance overview failed:", error);
    return NextResponse.json(
      { error: "Maintenance status could not be loaded." },
      { status: 503, headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );
  }
}
