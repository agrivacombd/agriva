import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { requireAdminApi } from "@/lib/admin/authz";

export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TYPES: Record<string, { extension: string; contentType: string }> = {
  jpeg: { extension: "jpg", contentType: "image/jpeg" },
  png: { extension: "png", contentType: "image/png" },
  webp: { extension: "webp", contentType: "image/webp" },
};

export async function POST(request: NextRequest) {
  const access = await requireAdminApi("catalog.edit");
  if (!access.ok) return access.response;
  const form = await request.formData().catch(() => null);
  const productId = form?.get("productId");
  const file = form?.get("file");
  if (typeof productId !== "string" || !UUID.test(productId) || !(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return NextResponse.json({ error: "একটি বৈধ পণ্য ও JPEG, PNG অথবা WebP ছবি নির্বাচন করুন।" }, { status: 400 });
  }
  if (file.size < 100 || file.size > MAX_BYTES) return NextResponse.json({ error: "ছবির আকার ৫ MB-এর মধ্যে হতে হবে।" }, { status: 413 });

  const { data: product, error: lookupError } = await access.supabase.from("plant_market_products")
    .select("id,image_url").eq("id", productId).maybeSingle();
  if (lookupError || !product) return NextResponse.json({ error: "Plant Market পণ্যটি পাওয়া যায়নি।" }, { status: 404 });

  let bytes: Buffer;
  let format: string;
  try {
    bytes = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(bytes, { limitInputPixels: 25_000_000, failOn: "error" }).metadata();
    if (!metadata.width || !metadata.height || !metadata.format || !TYPES[metadata.format]) throw new Error("Invalid image");
    format = metadata.format;
  } catch {
    return NextResponse.json({ error: "ছবিটি পড়া যাচ্ছে না। একটি সঠিক JPEG, PNG অথবা WebP ফাইল দিন।" }, { status: 400 });
  }

  const storage = access.supabase.storage.from("product-images");
  const path = productId + "/" + crypto.randomUUID() + "." + TYPES[format].extension;
  const uploaded = await storage.upload(path, bytes, { contentType: TYPES[format].contentType, cacheControl: "3600", upsert: false });
  if (uploaded.error) {
    console.error("Plant Market image upload failed", { code: uploaded.error.name || "unknown" });
    return NextResponse.json({ error: "ছবি Storage-এ আপলোড করা যায়নি। Storage bucket ও permission যাচাই করুন।" }, { status: 500 });
  }
  const imageUrl = storage.getPublicUrl(path).data.publicUrl;
  const { error: updateError } = await access.supabase.from("plant_market_products")
    .update({ image_url: imageUrl, updated_at: new Date().toISOString() }).eq("id", productId);
  if (updateError) {
    await storage.remove([path]);
    return NextResponse.json({ error: "ছবি আপলোড হয়েছে, কিন্তু পণ্যে সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, image_url: imageUrl });
}
