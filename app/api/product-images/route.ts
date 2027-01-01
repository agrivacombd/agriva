import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkModuleAccess, findMarketplaceOrganizationWithAccess } from "@/lib/authz/module-access";
import { requireAdminApi } from "@/lib/admin/authz";
import { getR2PublicUrl, putR2Object } from "@/lib/storage/r2";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "ছবির Form Data সঠিক নয়।" }, { status: 400 });
  const file = form.get("file");
  const purpose = String(form.get("purpose") || "");
  if (!(file instanceof File) || !TYPES[file.type] || file.size < 1 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "JPG, PNG বা WebP ছবি দিন; সর্বোচ্চ ৫ MB।" }, { status: 400 });
  }
  if (!["marketplace", "plant-market", "admin"].includes(purpose)) {
    return NextResponse.json({ error: "Upload purpose সঠিক নয়।" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "আবার লগইন করুন।" }, { status: 401 });

  if (purpose === "admin") {
    const editAccess = await requireAdminApi("catalog.edit");
    if (!editAccess.ok) {
      const createAccess = await requireAdminApi("catalog.create");
      if (!createAccess.ok) return createAccess.response;
    }
  } else if (purpose === "plant-market") {
    const access = await checkModuleAccess("plant_market", "create", { type: "global" });
    if (!access.allowed) return NextResponse.json(
      { error: "Plant Market seller authorization যাচাই করা যায়নি।" },
      { status: access.reason === "unauthenticated" ? 401 : access.reason === "forbidden" ? 403 : 503 },
    );
  } else {
    const access = await findMarketplaceOrganizationWithAccess("create");
    if (!access.allowed) return NextResponse.json(
      { error: "Marketplace seller authorization যাচাই করা যায়নি।" },
      { status: access.reason === "unauthenticated" ? 401 : access.reason === "forbidden" ? 403 : 503 },
    );
  }



  if (purpose === "plant-market") {
    const { data: profile, error: profileError } = await supabase
      .from("gardener_profiles")
      .select("verification_status")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profileError) return NextResponse.json({ error: "Gardener verification unavailable" }, { status: 503 });
    if (profile?.verification_status !== "verified") {
      return NextResponse.json({ error: "Verified Plant Market gardener identity required." }, { status: 403 });
    }
  }

  const prefix = purpose === "plant-market" ? "plant-market" : purpose === "admin" ? "admin" : "marketplace";
  const key = `${prefix}/${user.id}/${randomUUID()}.${TYPES[file.type]}`;
  try {
    const body = Buffer.from(await file.arrayBuffer());
    const validSignature =
      (file.type === "image/jpeg" && body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) ||
      (file.type === "image/png" && body.length >= 8 && body.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
      (file.type === "image/webp" && body.length >= 12 && body.toString("ascii", 0, 4) === "RIFF" && body.toString("ascii", 8, 12) === "WEBP");
    if (!validSignature) return NextResponse.json({ error: "ছবির ফাইল ফরম্যাট সঠিক নয়।" }, { status: 400 });
    await putR2Object({ key, body, contentType: file.type, cacheControl: "public, max-age=31536000, immutable" });
    return NextResponse.json({ url: getR2PublicUrl(key), key }, { status: 201 });
  } catch (error) {
    console.error("R2 product image upload failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "ছবি Cloudflare R2-তে আপলোড করা যায়নি। Storage configuration যাচাই করুন।" }, { status: 503 });
  }
}
