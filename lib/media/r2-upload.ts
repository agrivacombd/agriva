"use client";

import { optimizeImageForUpload } from "@/lib/media/optimize-image";

type UploadKind = "seller" | "admin";

export async function uploadMarketplaceImageToR2(file: File, kind: UploadKind): Promise<{ publicUrl: string }> {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) throw new Error("শুধু JPG, PNG অথবা WebP ছবি আপলোড করুন।");
  const optimized = await optimizeImageForUpload(file);
  if (optimized.size < 100 || optimized.size > 5 * 1024 * 1024) {
    throw new Error("ছবির সাইজ ৫ MB-এর মধ্যে হতে হবে।");
  }

  const signed = await fetch("/api/media/r2/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, contentType: optimized.type, size: optimized.size }),
  });
  const payload = await signed.json().catch(() => ({}));
  if (!signed.ok || typeof payload.uploadUrl !== "string" || typeof payload.publicUrl !== "string") {
    throw new Error(typeof payload.error === "string" ? payload.error : "R2 upload authorization পাওয়া যায়নি।");
  }

  const uploaded = await fetch(payload.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": optimized.type },
    body: optimized,
  });
  if (!uploaded.ok) throw new Error("Cloudflare R2-তে ছবি আপলোড হয়নি। Bucket CORS ও R2 configuration যাচাই করুন।");
  return { publicUrl: payload.publicUrl };
}
