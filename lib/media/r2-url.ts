const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i;

export function isMarketplaceProductImageUrl(value: string, userId: string): boolean {
  try {
    const image = new URL(value);
    if (image.protocol !== "https:" || image.search || image.hash || !UUID.test(userId)) return false;

    const publicBase = process.env.R2_PUBLIC_BASE_URL;
    if (publicBase) {
      const base = new URL(publicBase);
      const basePath = base.pathname === "/" ? "" : base.pathname.replace(/\/$/, "");
      const prefix = `${basePath}/marketplace/${userId}/`;
      const relative = image.pathname.startsWith(prefix) ? image.pathname.slice(prefix.length) : "";
      if (image.origin === base.origin && UUID_FILE.test(relative)) return true;
    }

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

export function isAnyMarketplaceProductImageUrl(value: string): boolean {
  try {
    const image = new URL(value);
    if (image.protocol !== "https:" || image.search || image.hash) return false;
    const publicBase = process.env.R2_PUBLIC_BASE_URL;
    if (publicBase) {
      const base = new URL(publicBase);
      const basePath = base.pathname === "/" ? "" : base.pathname.replace(/\/$/, "");
      const match = image.pathname.match(new RegExp(`^${basePath}/marketplace/([0-9a-f-]{36})/([^/]+)$`));
      if (image.origin === base.origin && match && UUID.test(match[1]) && UUID_FILE.test(match[2])) return true;
    }
    const supabaseBase = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseBase) return false;
    const legacy = new URL(supabaseBase);
    const match = image.pathname.match(/^\/storage\/v1\/object\/public\/product-images\/([0-9a-f-]{36})\/([^/]+)$/);
    return image.origin === legacy.origin && !!match && UUID.test(match[1]) && UUID_FILE.test(match[2]);
  } catch {
    return false;
  }
}
