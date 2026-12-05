"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { optimizeImageForUpload } from "@/lib/media/optimize-image";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function uploadPlantMarketImages(productId: string, files: File[], currentImages: string[] = []): Promise<string[]> {
  if (currentImages.length + files.length > 4) throw new Error("একটি পণ্যে সর্বোচ্চ ৪টি ছবি রাখা যাবে।");
  if (files.some(file => !ALLOWED_TYPES.includes(file.type))) throw new Error("শুধু JPEG, PNG অথবা WebP ছবি আপলোড করুন।");
  if (!files.length) return currentImages;

  const supabase = createSupabaseBrowserClient();
  const uploadedPaths: string[] = [];
  const nextUrls = [...currentImages];
  try {
    for (const original of files) {
      const file = await optimizeImageForUpload(original);
      if (file.size > MAX_BYTES) throw new Error("ছবিটি ৫ MB-এর মধ্যে আনা যায়নি। কম রেজোলিউশনের ছবি দিন।");
      const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = productId + "/" + crypto.randomUUID() + "." + extension;
      const { error } = await supabase.storage.from("product-images").upload(path, file, {
        contentType: file.type, cacheControl: "31536000", upsert: false,
      });
      if (error) throw new Error("ছবি Storage-এ আপলোড হয়নি। Admin permission বা Storage policy যাচাই করুন।");
      uploadedPaths.push(path);
      nextUrls.push(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
    }
    const response = await fetch("/api/admin/plant-market-products/upload-image", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, image_urls: nextUrls }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "ছবির তালিকা পণ্যে সংরক্ষণ করা যায়নি।");
    return nextUrls;
  } catch (error) {
    if (uploadedPaths.length) await supabase.storage.from("product-images").remove(uploadedPaths);
    throw error;
  }
}
