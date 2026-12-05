import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireModuleAccess } from "@/lib/authz/module-access";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  const access = await requireModuleAccess("plant_market", "update", { type: "global" });
  if (!access.ok) {
    const status = access.status === 401 ? 401 : access.status === 503 ? 503 : 403;
    return NextResponse.json({ error: "Plant Market seller permission is required." }, { status });
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({ error: "সঠিক তথ্য দিন।" }, { status: 400 });

  const input = body as Record<string, unknown>;
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const bio = typeof input.bio === "string" ? input.bio.trim() : "";
  if (displayName.length < 2 || displayName.length > 80 || bio.length > 500)
    return NextResponse.json({ error: "নাম ২–৮০ অক্ষর এবং পরিচিতি সর্বোচ্চ ৫০০ অক্ষরের হতে হবে।" }, { status: 400 });

  const { data: gardener, error: gardenerError } = await supabase
    .from("gardener_profiles").select("user_id")
    .eq("user_id", user.id).eq("verification_status", "verified").maybeSingle();
  if (gardenerError) return NextResponse.json({ error: "Seller verification যাচাই করা যায়নি।" }, { status: 503 });
  if (!gardener) return NextResponse.json({ error: "Verified Plant Market seller access প্রয়োজন।" }, { status: 403 });

  const { data, error } = await supabase.from("plant_market_seller_public_profiles")
    .upsert({
      seller_id: user.id,
      display_name: displayName,
      bio: bio || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "seller_id" })
    .select("display_name,bio,updated_at")
    .single();

  if (error || !data)
    return NextResponse.json({ error: "Public seller profile সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 409 });

  return NextResponse.json({ profile: data });
}
