/**
 * Compress product images in the browser before upload. Preserve the source
 * dimensions where possible, then progressively reduce quality/resolution
 * until the encoded WebP is at or below 5 MiB.
 */
export async function optimizeImageForUpload(file: File): Promise<File> {
  const MAX_BYTES = 5 * 1024 * 1024;
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function" || typeof document === "undefined") return file;
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { return file; }
  try {
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    const attempts = [
      { max: 2200, quality: 0.9 },
      { max: 2000, quality: 0.86 },
      { max: 1800, quality: 0.82 },
      { max: 1600, quality: 0.78 },
      { max: 1400, quality: 0.74 },
    ];
    let best: Blob | null = null;
    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.max / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return file;
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", attempt.quality));
      if (!blob) continue;
      best = blob;
      if (blob.size <= MAX_BYTES) {
        if (blob.size >= file.size && file.size <= MAX_BYTES) return file;
        return new File([blob], baseName + ".webp", { type: "image/webp", lastModified: file.lastModified });
      }
    }
    if (best && best.size < file.size) return new File([best], baseName + ".webp", { type: "image/webp", lastModified: file.lastModified });
    return file;
  } finally { bitmap.close(); }
}
