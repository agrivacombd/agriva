import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import { isMarketplaceProductImageUrl } from "@/lib/media/r2-url";

export async function PATCH(request: NextRequest) {
  const access = await requireAdminApi("catalog.edit");
  if (!access.ok) return access.response;
  const { supabase } = access;
  const body = await request.json().catch(() => ({}));
  const productId = String(body.productId || "").trim();
  const submitted: unknown[] = Array.isArray(body.image_urls) ? body.image_urls : [];
  const imageUrls = submitted.reduce<string[]>((result, value) => {
    if (typeof value === "string" && value.trim().length > 0) result.push(value.trim());
    return result;
  }, []);
  if (!productId || imageUrls.length > 4 || imageUrls.length !== submitted.length) {
    return NextResponse.json({ error: "সর্বোচ্চ ৪টি সঠিক product image URL দিন।" }, { status: 400 });
  }
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "ছবির upload authorization যাচাই করা যায়নি।" }, { status: 401 });
  if (!imageUrls.every(value => isMarketplaceProductImageUrl(value, user.id))) {
    return NextResponse.json({ error: "শুধু Admin account থেকে আপলোড করা ছবি ব্যবহার করা যাবে।" }, { status: 400 });
  }
  const { error } = await supabase.rpc("admin_update_product_images", { p_product_id: productId, p_image_urls: imageUrls });
  if (error) {
    console.error("Admin product image update failed", { code: error.code || "unknown" });
    return NextResponse.json({ error: "ছবিগুলো সংরক্ষণ করা যায়নি।" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
