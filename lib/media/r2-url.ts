const UUID_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(?:jpg|png|webp)$/i;

export function isMarketplaceProductImageUrl(value: string, userId: string): boolean {
  try {
    const image = new URL(value);
    if (image.protocol !== "https:" || image.search || image.hash) return false;

    const publicBase = process.env.R2_PUBLIC_BASE_URL;
    if (publicBase) {
      const base = new URL(publicBase);
      const prefix = `${base.pathname.replace(/\\/$/, "")}/marketplace/${userId}/`.replace(/^\\//, "/");
      const relative = image.pathname.startsWith(prefix) ? image.pathname.slice(prefix.length) : "";
      if (image.origin === base.origin && UUID_FILE.test(relative)) return true;
    }

    // Keep previously uploaded Supabase Storage images valid during migration.
    const supabaseBase = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseBase) return false;
    const legacy = new URL(supabaseBase);
    const prefix = `/storage/v1/object/public/product-images/${userId}/`;
    const filename = image.pathname.startsWith(prefix) ? image.pathname.slice(prefix.length) : "";
    return image.origin === legacy.origin && UUID_FILE.test(filename);
  } catch {
    return false;
  }
}
