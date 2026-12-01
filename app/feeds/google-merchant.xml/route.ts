import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { productDescriptionToText, sanitizeProductDescription } from "@/lib/marketplace/product-description";

export const dynamic = "force-dynamic";
export const revalidate = 900;

type FeedProduct = {
  id: string;
  slug: string;
  name: string;
  price: number | string | null;
  stock: number | null;
  description: string | null;
  image_url?: string | null;
  image_urls?: string[] | null;
  brand?: string | null;
  category?: string | null;
  updated_at?: string | null;
};

const PAGE_SIZE = 1000;
const MAX_PRODUCTS = 50000;

function xml(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function validHttpsImage(product: FeedProduct): string | null {
  const candidates = [product.image_url, ...(Array.isArray(product.image_urls) ? product.image_urls : [])];
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    try {
      const url = new URL(candidate);
      if (url.protocol === "https:" && !url.username && !url.password) return url.toString();
    } catch {
      // Ignore malformed seller-provided image URLs.
    }
  }
  return null;
}

function formatPrice(value: number): string {
  return `${value.toFixed(2)} BDT`;
}

async function getProducts(supabaseUrl: string, anonKey: string): Promise<FeedProduct[]> {
  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const products: FeedProduct[] = [];
  for (let offset = 0; offset < MAX_PRODUCTS; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("products")
      .select("id,slug,name,price,stock,description,image_url,image_urls,brand,category,updated_at")
      .eq("status", "active")
      .eq("marketplace_channel", "marketplace")
      .is("deleted_at", null)
      .not("slug", "is", null)
      .order("slug", { ascending: true })
      .range(offset, Math.min(offset + PAGE_SIZE - 1, MAX_PRODUCTS - 1));
    if (error) throw new Error("Marketplace product feed query failed");
    const page = (data ?? []) as FeedProduct[];
    products.push(...page);
    if (page.length < PAGE_SIZE) return products;
  }
  return products;
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ error: "Product feed is not configured" }, { status: 503 });
  }

  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
  let products: FeedProduct[];
  try {
    products = await getProducts(supabaseUrl, anonKey);
  } catch {
    return NextResponse.json({ error: "Product feed is temporarily unavailable" }, { status: 503 });
  }

  const items = products.flatMap((product) => {
    const name = String(product.name || "").replace(/\s+/g, " ").trim().slice(0, 150);
    const slug = typeof product.slug === "string" ? product.slug.trim() : "";
    const price = Number(product.price);
    const image = validHttpsImage(product);
    const description = productDescriptionToText(sanitizeProductDescription(product.description || ""))
      .replace(/\s+/g, " ").trim().slice(0, 5000);
    if (!name || !/^[a-z0-9\u0980-\u09ff]+(?:-[a-z0-9\u0980-\u09ff]+)*$/i.test(slug) ||
        !Number.isFinite(price) || price <= 0 || !Number.isInteger(Number(product.stock)) ||
        Number(product.stock) < 0 || !image || !description) return [];

    const link = `${base}/marketplace/${encodeURIComponent(slug)}`;
    const availability = Number(product.stock) > 0 ? "in_stock" : "out_of_stock";
    return [`    <item>
      <g:id>${xml(product.id)}</g:id>
      <g:title>${xml(name)}</g:title>
      <g:description>${xml(description)}</g:description>
      <g:link>${xml(link)}</g:link>
      <g:image_link>${xml(image)}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${formatPrice(price)}</g:price>
      <g:condition>new</g:condition>
      ${product.brand?.trim() ? `<g:brand>${xml(product.brand.trim())}</g:brand>` : ""}
      ${product.category?.trim() ? `<g:product_type>${xml(product.category.trim())}</g:product_type>` : ""}
    </item>`];
  });

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>AGRIVA Marketplace</title>
    <link>${xml(base + "/marketplace")}</link>
    <description>Active agricultural products available on AGRIVA Bangladesh Marketplace</description>
${items.join("\n")}
  </channel>
</rss>`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=900, stale-while-revalidate=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
