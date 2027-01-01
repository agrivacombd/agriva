import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { requireAdminApi } from "@/lib/admin/authz";
import { putR2Object, getR2PublicUrl } from "@/lib/storage/r2";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: NextRequest) {
  const access = await requireAdminApi("catalog.edit");
  if (!access.ok) return access.response;
  const form = await request.formData().catch(() => null);
  const productId = form?.get("productId");
  const file = form?.get("file");
  if (typeof productId !== "string" || !UUID.test(productId) || !(file instanceof File) || !TYPES.includes(file.type)) {
    return NextResponse.json({ error: "একটি বৈধ পণ্য ও JPEG, PNG অথবা WebP ছবি নির্বাচন করুন।" }, { status: 400 });
  }
  if (file.size < 100 || file.size > MAX_BYTES) return NextResponse.json({ error: "অপ্টিমাইজ করার পর প্রতিটি ছবির সাইজ ৫ MB-এর মধ্যে হতে হবে।" }, { status: 413 });

  const { data: product, error: lookupError } = await access.supabase.from("plant_market_products")
    .select("id,image_url,image_urls").eq("id", productId).maybeSingle();
  if (lookupError || !product) return NextResponse.json({ error: "Plant Market পণ্যটি পাওয়া যায়নি।" }, { status: 404 });
  const currentUrls: string[] = Array.isArray(product.image_urls) && product.image_urls.length
    ? product.image_urls : product.image_url ? [product.image_url] : [];
  if (currentUrls.length >= 4) return NextResponse.json({ error: "একটি পণ্যে সর্বোচ্চ ৪টি ছবি রাখা যাবে।" }, { status: 409 });

  let bytes: Buffer;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(input, { limitInputPixels: 25_000_000, failOn: "error" }).metadata();
    if (!metadata.width || !metadata.height || !["jpeg", "png", "webp"].includes(metadata.format || "")) throw new Error("Invalid image");
    bytes = await sharp(input, { limitInputPixels: 25_000_000 })
      .rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86, effort: 5 }).toBuffer();
    if (bytes.length > MAX_BYTES) {
      bytes = await sharp(input, { limitInputPixels: 25_000_000 })
        .rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 78, effort: 6 }).toBuffer();
    }
    if (bytes.length > MAX_BYTES) throw new Error("Image remains too large");
  } catch {
    return NextResponse.json({ error: "ছবিটি অপ্টিমাইজ করা যায়নি। অন্য ছবি নির্বাচন করুন।" }, { status: 400 });
  }

  const key = `plant-market/${productId}/${randomUUID()}.webp`;
  try {
    await putR2Object({ key, body: bytes, contentType: "image/webp", cacheControl: "public, max-age=31536000, immutable" });
  } catch (error) {
    console.error("Plant Market R2 image upload failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "ছবি Cloudflare R2-তে আপলোড করা যায়নি।" }, { status: 503 });
  }
  const imageUrl = getR2PublicUrl(key);
  const nextUrls = [...currentUrls, imageUrl];
  const { error: updateError } = await access.supabase.from("plant_market_products")
    .update({ image_urls: nextUrls, image_url: nextUrls[0], updated_at: new Date().toISOString() }).eq("id", productId);
  if (updateError) {
    return NextResponse.json({ error: "ছবি R2-তে আপলোড হয়েছে, কিন্তু পণ্যে সংরক্ষণ করা যায়নি। Admin থেকে আবার চেষ্টা করুন।" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, image_url: imageUrl, image_urls: nextUrls });
}


export async function PATCH(request: NextRequest) {
  const access = await requireAdminApi("catalog.edit");
  if (!access.ok) return access.response;
  const body = await request.json().catch(() => null);
  const productId = typeof body?.productId === "string" ? body.productId : "";
  const submitted: unknown[] = Array.isArray(body?.image_urls) ? body.image_urls : [];
  const imageUrls = submitted.filter((value): value is string => typeof value === "string" && value.trim().length > 0).map(value => value.trim());
  if (!UUID.test(productId) || imageUrls.length > 4 || imageUrls.length !== submitted.length || new Set(imageUrls).size !== imageUrls.length) {
    return NextResponse.json({ error: "সর্বোচ্চ ৪টি বৈধ পণ্যের ছবি দিন।" }, { status: 400 });
  }
  const storageUrl = process.env.R2_PUBLIC_URL;
  if (!storageUrl) return NextResponse.json({ error: "Storage configuration পাওয়া যায়নি।" }, { status: 500 });
  try {
    const origin = new URL(storageUrl).origin;
    const legacyOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
    const valid = imageUrls.every(value => {
      const url = new URL(value);
      const parts = url.pathname.split("/");
      const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
      const validFilename = /^[a-z0-9][a-z0-9._-]{0,180}\.(?:jpg|png|webp)$/i.test(parts[3] || "");
      const validAdminUpload = parts.length === 4 && parts[1] === "admin" &&
        parts[2] === access.user.id && isUuid((parts[3] || "").replace(/\.(?:jpg|png|webp)$/i, ""));
      const validMigratedPlant = parts.length === 4 && parts[1] === "plant-market" &&
        isUuid(parts[2]) && validFilename;
      const validR2 = url.origin === origin && (validAdminUpload || validMigratedPlant);
      const legacyPrefixes = [
        "/storage/v1/object/public/product-images/",
        "/storage/v1/object/public/plant-product-images/",
      ];
      const validLegacy = !!legacyOrigin && url.origin === legacyOrigin && legacyPrefixes.some(prefix => {
        if (!url.pathname.startsWith(prefix)) return false;
        const objectPath = url.pathname.slice(prefix.length);
        const parts = objectPath.split("/");
        return parts.length === 2 && isUuid(parts[0]) &&
          /^[a-z0-9][a-z0-9._-]{0,180}\.(?:jpg|png|webp)$/i.test(parts[1]);
      });
      return url.protocol === "https:" && (validR2 || validLegacy) && !url.search && !url.hash;
    });
    if (!valid) return NextResponse.json({ error: "শুধু এই Admin account-এর R2 বা পূর্বের পণ্যের Storage ছবি ব্যবহার করা যাবে।" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "ছবির URL সঠিক নয়।" }, { status: 400 });
  }
  const { data: product, error: lookupError } = await access.supabase.from("plant_market_products")
    .select("id").eq("id", productId).maybeSingle();
  if (lookupError || !product) return NextResponse.json({ error: "Plant Market পণ্যটি পাওয়া যায়নি।" }, { status: 404 });
  const { error } = await access.supabase.from("plant_market_products")
    .update({ image_urls: imageUrls, image_url: imageUrls[0] || null, updated_at: new Date().toISOString() }).eq("id", productId);
  if (error) return NextResponse.json({ error: "ছবিগুলো পণ্যে সংরক্ষণ করা যায়নি।" }, { status: 400 });
  return NextResponse.json({ ok: true, image_urls: imageUrls });
}
