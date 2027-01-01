"use client";

import { optimizeImageForUpload } from "@/lib/media/optimize-image";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function uploadPlantMarketImages(productId: string, files: File[], currentImages: string[] = []): Promise<string[]> {
  if (currentImages.length + files.length > 4) throw new Error("একটি পণ্যে সর্বোচ্চ ৪টি ছবি রাখা যাবে।");
  if (files.some(file => !ALLOWED_TYPES.includes(file.type))) throw new Error("শুধু JPEG, PNG অথবা WebP ছবি আপলোড করুন।");
  if (!files.length) return currentImages;

  const nextUrls = [...currentImages];
  for (const original of files) {
    const file = await optimizeImageForUpload(original);
    if (file.size > MAX_BYTES) throw new Error("ছবিটি ৫ MB-এর মধ্যে আনা যায়নি। কম রেজোলিউশনের ছবি দিন।");
    const body = new FormData();
    body.set("file", file);
    body.set("purpose", "admin");
    const upload = await fetch("/api/product-images", { method: "POST", body });
    const result = await upload.json().catch(() => ({}));
    if (!upload.ok || typeof result.url !== "string") {
      throw new Error(typeof result.error === "string" ? result.error : "ছবি আপলোড করা যায়নি।");
    }
    nextUrls.push(result.url);
  }
  const response = await fetch("/api/admin/plant-market-products/upload-image", {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, image_urls: nextUrls }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "ছবির তালিকা পণ্যে সংরক্ষণ করা যায়নি।");
  return nextUrls;
}
