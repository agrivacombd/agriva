import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSellerPilotAccess } from "@/lib/seller-verification/pilot-access";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const pilot = await getSellerPilotAccess(supabase);
  if (pilot.error || !pilot.data) {
    return NextResponse.json({ error: "Seller Pilot access could not be verified" }, { status: 503 });
  }
  return NextResponse.json(pilot.data, { headers: { "Cache-Control": "no-store" } });
}
