import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import { getCategory, getSubcategory } from "@/lib/marketplace/taxonomy";
import { MAX_PRODUCT_DESCRIPTION_HTML_LENGTH, sanitizeProductDescription } from "@/lib/marketplace/product-description";
import { productNameToSlug } from "@/lib/marketplace/product-slug";


export async function POST(request: NextRequest) {
  const access = await requireAdminApi("catalog.create");
  if (!access.ok) return access.response;
  const { supabase } = access;
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const requestedSlug = String(body.slug || "").trim().toLowerCase();
  const slugBase = (requestedSlug || productNameToSlug(name) || "product").slice(0, 90).replace(/-+$/g, "");
  const slug = requestedSlug || slugBase;
  const description = sanitizeProductDescription(String(body.description || ""));
  if (description.length > MAX_PRODUCT_DESCRIPTION_HTML_LENGTH) {
    return NextResponse.json({ error: "পণ্যের বিবরণ অনেক বড় হয়েছে। সর্বোচ্চ ২,৫০,০০০ অক্ষরের মধ্যে ভাগ করে লিখুন; কোনো লেখা কেটে সংরক্ষণ করা হবে না।" }, { status: 413 });
  }
  const regularPrice = Number(body.price);
  const discountAmount = body.discount_amount === undefined || body.discount_amount === "" ? 0 : Number(body.discount_amount);
  const price = regularPrice - discountAmount;
  const stock = Number(body.stock);
  const commission = Number(body.commission);
  const categorySlug = String(body.category_slug || "").trim();
  const subcategorySlug = String(body.subcategory_slug || "").trim();
  const category = getCategory(categorySlug);
  const subcategory = getSubcategory(categorySlug, subcategorySlug);
  const submittedImages: unknown[] = Array.isArray(body.image_urls) ? body.image_urls : [];
  const imageUrls = submittedImages.filter((value): value is string => typeof value === "string" && value.trim().length > 0).map(value => value.trim());

  if (imageUrls.length > 4 || imageUrls.length !== submittedImages.length) {
    return NextResponse.json({ error: "সর্বোচ্চ ৪টি সঠিক product image URL জমা দিন।" }, { status: 400 });
  }
  if (!name || name.length > 160 || (requestedSlug && (requestedSlug.length < 3 || requestedSlug.length > 90 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requestedSlug))) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !Number.isFinite(regularPrice) || regularPrice <= 0 || !Number.isFinite(discountAmount) || discountAmount < 0 || discountAmount >= regularPrice || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0 ||
      !Number.isFinite(commission) || commission < 0 || commission > 100 || !category || !subcategory) {
    return NextResponse.json({ error: "পণ্যের নাম, ক্যাটাগরি, মূল্য, স্টক ও কমিশনের তথ্য যাচাই করুন।" }, { status: 400 });
  }

  if (imageUrls.length) {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    const storageUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (authError || !user || !storageUrl) return NextResponse.json({ error: "ছবির upload authorization যাচাই করা যায়নি।" }, { status: 401 });
    try {
      const origin = new URL(storageUrl).origin;
      const valid = imageUrls.every(value => {
        const url = new URL(value);
        const prefix = `/storage/v1/object/public/product-images/${user.id}/`;
        const filename = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : "";
        return url.origin === origin && url.protocol === "https:" && !url.search && !url.hash &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i.test(filename);
      });
      if (!valid) return NextResponse.json({ error: "শুধু Admin account থেকে আপলোড করা সর্বোচ্চ ৪টি ছবি ব্যবহার করা যাবে।" }, { status: 400 });
    } catch {
      return NextResponse.json({ error: "ছবির URL সঠিক নয়।" }, { status: 400 });
    }
  }

  let data: { id: string; [key: string]: unknown } | null = null;
  let error: { code?: string } | null = null;
  // Try the clean product-name slug first; only add -2, -3... when a real collision occurs.
  for (let attempt = 1; attempt <= (requestedSlug ? 1 : 25); attempt += 1) {
    const suffix = attempt === 1 ? "" : `-${attempt}`;
    const candidate = requestedSlug || `${slugBase.slice(0, 90 - suffix.length)}${suffix}`;
    const result = await supabase.rpc("admin_create_marketplace_product", {
      p_name: name,
      p_slug: candidate,
      p_description: description || null,
      p_price: price,
      p_stock: stock,
      p_commission_percent: commission,
      p_category_slug: category.slug,
      p_subcategory_slug: subcategory.slug,
    });
    if (!result.error) {
      data = result.data as { id: string; [key: string]: unknown };
      error = null;
      break;
    }
    error = result.error;
    if (result.error.code !== "23505" || requestedSlug) break;
  }
  if (error || !data) {
    console.error("Admin product creation failed", { code: error?.code || "unknown" });
    const message = error?.code === "23505"
      ? "এই URL slug-টি আগে থেকেই ব্যবহৃত বা সংরক্ষিত। অন্য slug দিন।"
      : error?.code === "42501"
        ? "আপনার Admin permission যাচাই করা যায়নি। আবার লগইন করুন।"
        : error?.code === "23503" || error?.code === "23514"
          ? "ক্যাটাগরি, সাব-ক্যাটাগরি বা পণ্যের কোনো তথ্য database validation-এ আটকে গেছে।"
          : `পণ্য সংরক্ষণ করা যায়নি (কোড: ${error?.code || "unknown"}). আবার চেষ্টা করুন।`;
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (discountAmount > 0) {
    const { error: originalPriceError } = await supabase.from("products").update({ original_price: regularPrice }).eq("id", data.id);
    if (originalPriceError) {
      console.error("Admin product original price save failed", { code: originalPriceError.code || "unknown" });
      return NextResponse.json({ product: data, warning: "পণ্য তৈরি হয়েছে, তবে মূল দাম সংরক্ষণ করা যায়নি। পণ্যটি Edit করে আবার চেষ্টা করুন।" }, { status: 201 });
    }
  }

  if (imageUrls.length) {
    const { error: imageError } = await supabase.rpc("admin_update_product_images", {
      p_product_id: data.id,
      p_image_urls: imageUrls,
    });
    if (imageError) {
      console.error("Admin product image save failed", { code: imageError.code || "unknown" });
      return NextResponse.json({ product: data, warning: "পণ্য তৈরি হয়েছে, তবে ছবিগুলো সংরক্ষণ করা যায়নি। পণ্যটি Edit করে আবার ছবি যোগ করুন।" }, { status: 201 });
    }
  }
  return NextResponse.json({ product: data }, { status: 201 });
}
