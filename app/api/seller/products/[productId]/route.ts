import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCategory, getSubcategory } from "@/lib/marketplace/taxonomy";
import { findMarketplaceOrganizationWithAccess, hasPersonalMarketplaceSellerAccess } from "@/lib/authz/module-access";

const ALLOWED_UNITS = ["kg", "g", "piece", "pack", "liter", "bag"] as const;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const { productId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(productId)) {
    return NextResponse.json({ error: "পণ্যের পরিচিতি সঠিক নয়।" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const organizationAccess = await findMarketplaceOrganizationWithAccess("update");
  const personalSellerAccess = organizationAccess.allowed
    ? false
    : await hasPersonalMarketplaceSellerAccess(user.id);
  if (!organizationAccess.allowed && !personalSellerAccess) {
    return NextResponse.json(
      { error: organizationAccess.reason === "authorization_unavailable" ? "Seller authorization is temporarily unavailable." : "এই পণ্য সম্পাদনার অনুমতি নেই।" },
      { status: organizationAccess.reason === "authorization_unavailable" ? 503 : 403 }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const body = rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
    ? rawBody as Record<string, unknown>
    : {};
  const name = String(body.name || "").trim();
  const slug = String(body.slug || "").trim().toLowerCase();
  const price = Number(body.price);
  const stock = Number(body.stock);
  const unit = String(body.unit || "").trim();
  const description = String(body.description || "").trim();
  const seoTitle = String(body.seo_title || "").trim();
  const seoDescription = String(body.seo_description || "").trim();
  const focusKeyword = String(body.focus_keyword || "").trim();
  const relatedKeywords = Array.isArray(body.seo_keywords)
    ? body.seo_keywords.filter((value: unknown): value is string => typeof value === "string").map((value: string) => value.trim()).filter(Boolean).slice(0, 10)
    : String(body.seo_keywords || "").split(",").map((value: string) => value.trim()).filter(Boolean).slice(0, 10);
  const categorySlug = String(body.category_slug || "").trim();
  const subcategorySlug = String(body.subcategory_slug || "").trim();
  const category = getCategory(categorySlug);
  const subcategory = getSubcategory(categorySlug, subcategorySlug);

  if (!name || name.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100 ||
      !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0 ||
      !(ALLOWED_UNITS as readonly string[]).includes(unit) || !category || !subcategory ||
      description.length > 5000 || seoTitle.length > 70 || seoDescription.length > 200 ||
      focusKeyword.length > 100 || relatedKeywords.some((value: string) => value.length > 80)) {
    return NextResponse.json({ error: "পণ্যের নাম, slug, ক্যাটাগরি, একক, মূল্য ও স্টক যাচাই করুন।" }, { status: 400 });
  }

  let ownershipQuery = supabase.from("products")
    .select("id")
    .eq("id", productId)
    .eq("marketplace_channel", "marketplace");
  ownershipQuery = organizationAccess.allowed
    ? ownershipQuery.eq("organization_id", organizationAccess.organizationId)
    : ownershipQuery.eq("farmer_id", user.id).is("organization_id", null);
  const { data: existing, error: lookupError } = await ownershipQuery.maybeSingle();
  if (lookupError) {
    return NextResponse.json({ error: "পণ্যের অনুমতি যাচাই করা যায়নি।" }, { status: 503 });
  }
  if (!existing) return NextResponse.json({ error: "পণ্য পাওয়া যায়নি।" }, { status: 404 });

  let updateQuery = supabase.from("products")
    .update({
      name,
      slug,
      category: subcategory.name,
      category_slug: category.slug,
      subcategory_slug: subcategory.slug,
      price,
      stock,
      unit,
      description,
      seo_title: seoTitle || null,
      seo_description: seoDescription || null,
      focus_keyword: focusKeyword || null,
      seo_keywords: relatedKeywords,
    })
    .eq("id", productId);
  updateQuery = organizationAccess.allowed
    ? updateQuery.eq("organization_id", organizationAccess.organizationId)
    : updateQuery.eq("farmer_id", user.id).is("organization_id", null);
  const { data, error } = await updateQuery
    .select("id,name,slug,category,category_slug,subcategory_slug,price,stock,unit,status")
    .single();

  if (error) {
    console.error("Organization Marketplace product update failed", { code: error.code || "unknown" });
    return NextResponse.json(
      { error: error.code === "23505" ? "এই URL slug-টি আগে থেকেই ব্যবহৃত হয়েছে।" : "পণ্য আপডেট করা যায়নি। অনুমতি ও তথ্য যাচাই করুন।" },
      { status: error.code === "23505" ? 409 : 400 }
    );
  }
  return NextResponse.json({ product: data });
}
