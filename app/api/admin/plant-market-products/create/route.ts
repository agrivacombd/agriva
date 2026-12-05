import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import { sanitizeProductDescription } from "@/lib/marketplace/product-description";
import { productNameToSlug } from "@/lib/marketplace/product-slug";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CATEGORIES: Record<string, string> = {
  "indoor-outdoor-plants": "ইনডোর ও আউটডোর গাছ",
  "fruit-plants": "ফলের গাছ ও চারা",
  "flower-plants": "ফুলের গাছ ও চারা",
  "seeds-saplings": "বীজ ও চারা",
  "cactus-succulents": "ক্যাকটাস ও সাকুলেন্ট",
  "pots-planters": "টব ও প্ল্যান্টার",
  "gardening-supplies": "বাগানের উপকরণ",
  "soil-compost": "মাটি ও কম্পোস্ট",
};

export async function POST(request: NextRequest) {
  const access = await requireAdminApi("catalog.create");
  if (!access.ok) return access.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "সঠিক তথ্য দিন।" }, { status: 400 });

  const sellerId = typeof body.seller_id === "string" ? body.seller_id : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const categorySlug = typeof body.category_slug === "string" ? body.category_slug : "";
  const descriptionRaw = typeof body.description === "string" ? body.description.trim() : "";
  const description = sanitizeProductDescription(descriptionRaw);
  const price = Number(body.price), stock = Number(body.stock);
  const unit = typeof body.unit === "string" ? body.unit : "piece";
  const scientificName = typeof body.scientific_name === "string" ? body.scientific_name.trim() : "";
  const requestedSlug = typeof body.seo_slug === "string" ? body.seo_slug.trim().toLowerCase() : "";
  const optional = (key: string, limit: number) => typeof body[key] === "string" ? body[key].trim().slice(0, limit) || null : null;

  if (!UUID.test(sellerId) || name.length < 2 || name.length > 160 || !CATEGORIES[categorySlug] ||
      !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0 ||
      !["piece", "pot", "pack", "tray"].includes(unit) || descriptionRaw.length > 5000 ||
      scientificName.length > 160 || requestedSlug.length > 90 ||
      (requestedSlug && (requestedSlug.length < 3 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requestedSlug)))) {
    return NextResponse.json({ error: "বিক্রেতা, পণ্যের নাম, ক্যাটাগরি, মূল্য, স্টক ও URL Slug যাচাই করুন।" }, { status: 400 });
  }

  const { data: gardener, error: gardenerError } = await access.supabase.from("gardener_profiles")
    .select("user_id").eq("user_id", sellerId).eq("verification_status", "verified").maybeSingle();
  if (gardenerError) return NextResponse.json({ error: "Gardener যাচাই করা যাচ্ছে না।" }, { status: 503 });
  if (!gardener) return NextResponse.json({ error: "শুধু verified Gardener-এর নামে Plant Market পণ্য যোগ করা যাবে।" }, { status: 409 });

  const slugBase = requestedSlug || productNameToSlug(name) || productNameToSlug(scientificName) || "plant";
  let product: Record<string, unknown> | null = null;
  let insertError: { code?: string } | null = null;
  for (let attempt = 1; attempt <= (requestedSlug ? 1 : 25); attempt += 1) {
    const suffix = attempt === 1 ? "" : `-${attempt}`;
    const slug = requestedSlug || `${slugBase.slice(0, 90 - suffix.length)}${suffix}`;
    const result = await access.supabase.from("plant_market_products").insert({
      seller_id: sellerId, name, slug, scientific_name: scientificName || null,
      category_slug: categorySlug, category: CATEGORIES[categorySlug],
      plant_size: optional("plant_size", 80), pot_size: optional("pot_size", 80),
      plant_age: optional("plant_age", 80), sunlight: optional("sunlight", 300),
      watering: optional("watering", 300), flowering_season: optional("flowering_season", 120),
      delivery_area: optional("delivery_area", 160), origin: optional("origin", 160), brand: optional("brand", 160),
      highlights: Array.isArray(body.highlights) ? body.highlights.filter((item: unknown): item is string => typeof item === "string").map((item: string) => item.trim().slice(0, 180)).filter(Boolean).slice(0, 8) : [],
      seo_keywords: Array.isArray(body.seo_keywords) ? body.seo_keywords.filter((item: unknown): item is string => typeof item === "string").map((item: string) => item.trim().slice(0, 80)).filter(Boolean).slice(0, 12) : [],
      description: description || null,
      seo_title: optional("seo_title", 70), seo_description: optional("seo_description", 200),
      focus_keyword: optional("focus_keyword", 100), image_alt: optional("image_alt", 180),
      usage_instructions: optional("usage_instructions", 2000),
      price, stock, unit, image_url: null, status: "draft",
    }).select("id,name,slug,status,seller_id").single();
    if (!result.error) { product = result.data; insertError = null; break; }
    insertError = result.error;
    if (result.error.code !== "23505" || requestedSlug) break;
  }
  if (insertError?.code === "23505") return NextResponse.json({ error: "এই URL Slug আগে থেকেই ব্যবহৃত হচ্ছে। অন্য Slug দিন।" }, { status: 409 });
  if (insertError || !product) return NextResponse.json({ error: "Plant Market পণ্য তৈরি করা যায়নি। তথ্য ও Database যাচাই করুন।" }, { status: 400 });
  return NextResponse.json({ product, message: "পণ্যটি Draft হিসেবে তৈরি হয়েছে। ছবি যোগ ও Publish করার আগে যাচাই করুন।" }, { status: 201 });
}
