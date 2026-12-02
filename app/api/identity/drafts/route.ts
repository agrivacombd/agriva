import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSellerPilotAccess } from "@/lib/seller-verification/pilot-access";

export const runtime = "nodejs";
const MODULES = ["plant_market", "marketplace", "sell_harvest", "transport", "farm_management", "employer"] as const;

function validModule(value: string): value is (typeof MODULES)[number] {
  return (MODULES as readonly string[]).includes(value);
}

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const selectedModule = request.nextUrl.searchParams.get("module") || "";
  if (!validModule(selectedModule)) return NextResponse.json({ error: "Invalid verification module" }, { status: 400 });
  const pilot = await getSellerPilotAccess(supabase, selectedModule);
  if (pilot.error) return NextResponse.json({ error: "Seller Pilot access could not be verified" }, { status: 503 });
  if (!pilot.data?.allowed) return NextResponse.json({ error: "এই Seller module-এ Pilot invitation প্রয়োজন।" }, { status: 403 });

  const [{ data, error }, { data: profile }] = await Promise.all([
    supabase.from("module_access_application_drafts")
      .select("module,draft_data,updated_at")
      .eq("user_id", user.id).eq("module", selectedModule).maybeSingle(),
    supabase.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle(),
  ]);
  if (error) return NextResponse.json({ error: "Draft could not be loaded" }, { status: 503 });
  const prefill = {
    name: profile?.full_name ||
      (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name :
        typeof user.user_metadata?.name === "string" ? user.user_metadata.name : ""),
    phone: profile?.phone || (typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : ""),
  };
  return NextResponse.json({ draft: data || null, prefill });
}

export async function PUT(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid draft payload" }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const selectedModule = typeof input.module === "string" ? input.module : "";
  const draftData = input.draftData;
  if (!validModule(selectedModule) || !draftData || typeof draftData !== "object" || Array.isArray(draftData)) {
    return NextResponse.json({ error: "Invalid draft details" }, { status: 400 });
  }
  const pilot = await getSellerPilotAccess(supabase, selectedModule);
  if (pilot.error) return NextResponse.json({ error: "Seller Pilot access could not be verified" }, { status: 503 });
  if (!pilot.data?.allowed) return NextResponse.json({ error: "এই Seller module-এ Pilot invitation প্রয়োজন।" }, { status: 403 });
  if (JSON.stringify(draftData).length > 24000) {
    return NextResponse.json({ error: "Draft is too large. Shorten the text and save again." }, { status: 413 });
  }

  const { data, error } = await supabase.from("module_access_application_drafts")
    .upsert({ user_id: user.id, module: selectedModule, draft_data: draftData, updated_at: new Date().toISOString() },
      { onConflict: "user_id,module" })
    .select("module,updated_at").single();
  if (error || !data) return NextResponse.json({ error: "Draft could not be saved" }, { status: 503 });
  return NextResponse.json({ draft: data });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const selectedModule = request.nextUrl.searchParams.get("module") || "";
  if (!validModule(selectedModule)) return NextResponse.json({ error: "Invalid verification module" }, { status: 400 });
  const pilot = await getSellerPilotAccess(supabase, selectedModule);
  if (pilot.error) return NextResponse.json({ error: "Seller Pilot access could not be verified" }, { status: 503 });
  if (!pilot.data?.allowed) return NextResponse.json({ error: "এই Seller module-এ Pilot invitation প্রয়োজন।" }, { status: 403 });

  const { error } = await supabase.from("module_access_application_drafts")
    .delete().eq("user_id", user.id).eq("module", selectedModule);
  if (error) return NextResponse.json({ error: "Draft could not be removed" }, { status: 503 });
  return NextResponse.json({ success: true });
}
