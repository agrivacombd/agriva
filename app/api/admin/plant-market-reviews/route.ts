import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET() {
  const access = await requireAdminApi("reviews.moderate");
  if (!access.ok) return access.response;

  const { data: reports, error: reportError } = await access.supabase
    .from("plant_market_product_review_reports")
    .select("id,review_id,reporter_id,reason,details,status,created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(100);
  if (reportError) return NextResponse.json({ error: "রিপোর্টের তালিকা লোড করা যায়নি।" }, { status: 503 });

  const { data: recentReviews, error: reviewError } = await access.supabase
    .from("plant_market_product_reviews")
    .select("id,product_id,rating,review,created_at,status")
    .order("created_at", { ascending: false })
    .limit(100);
  if (reviewError) return NextResponse.json({ error: "রিভিউয়ের তালিকা লোড করা যায়নি।" }, { status: 503 });

  const { data: hiddenReviews, error: hiddenReviewError } = await access.supabase
    .from("plant_market_product_reviews")
    .select("id,product_id,rating,review,created_at,status")
    .eq("status", "hidden")
    .order("created_at", { ascending: false })
    .limit(100);
  if (hiddenReviewError) return NextResponse.json({ error: "Hidden রিভিউ লোড করা যায়নি।" }, { status: 503 });

  const reportedReviewIds = [...new Set((reports || []).map(report => report.review_id))];
  const { data: reportedReviews, error: reportedReviewError } = reportedReviewIds.length
    ? await access.supabase.from("plant_market_product_reviews")
        .select("id,product_id,rating,review,created_at,status").in("id", reportedReviewIds)
    : { data: [], error: null };
  if (reportedReviewError) return NextResponse.json({ error: "রিপোর্ট করা রিভিউ লোড করা যায়নি।" }, { status: 503 });
  const reviewById = new Map([...(recentReviews || []), ...(hiddenReviews || []), ...(reportedReviews || [])].map(review => [review.id, review]));
  const reviews = [...reviewById.values()];

  const { data: audit, error: auditError } = await access.supabase
    .from("plant_market_product_review_moderation_audit")
    .select("id,review_id,report_id,actor_id,action,reason,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (auditError) return NextResponse.json({ error: "Moderation audit লোড করা যায়নি।" }, { status: 503 });

  const productIds = [...new Set(reviews.map(review => review.product_id))];
  const { data: products, error: productError } = productIds.length
    ? await access.supabase.from("plant_market_products").select("id,name,slug").in("id", productIds)
    : { data: [], error: null };
  if (productError) return NextResponse.json({ error: "পণ্যের তথ্য লোড করা যায়নি।" }, { status: 503 });

  const productById = new Map((products || []).map(product => [product.id, product]));
  return NextResponse.json({
    reports: (reports || []).map(report => ({
      ...report,
      review: reviewById.get(report.review_id) || null,
      product: reviewById.get(report.review_id) ? productById.get(reviewById.get(report.review_id)!.product_id) || null : null,
    })),
    reviews: [...new Map([...(recentReviews || []), ...(hiddenReviews || [])].map(review => [review.id, review])).values()]
      .map(review => ({ ...review, product: productById.get(review.product_id) || null })),
    audit: audit || [],
  });
}

export async function PATCH(request: NextRequest) {
  const access = await requireAdminApi("reviews.moderate");
  if (!access.ok) return access.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "সঠিক তথ্য দিন।" }, { status: 400 });

  const action = body.action;
  const id = typeof body.id === "string" ? body.id : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (!UUID.test(id) || note.length > 500) return NextResponse.json({ error: "তথ্য সঠিক নয়।" }, { status: 400 });

  let error;
  if (action === "hide" || action === "restore") {
    if (action === "hide" && note.length < 5) return NextResponse.json({ error: "রিভিউ hide করার কারণ কমপক্ষে ৫ অক্ষরের হতে হবে।" }, { status: 400 });
    const result = await access.supabase.rpc("admin_moderate_plant_market_product_review", {
      p_review_id: id, p_action: action, p_reason: note,
    });
    error = result.error;
  } else if (action === "resolve" || action === "dismiss") {
    const result = await access.supabase.rpc("admin_resolve_plant_market_product_review_report", {
      p_report_id: id, p_status: action === "resolve" ? "resolved" : "dismissed", p_note: note,
    });
    error = result.error;
  } else {
    return NextResponse.json({ error: "অবৈধ moderation action।" }, { status: 400 });
  }
  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "Admin permission যাচাই করা যায়নি।" }, { status: 403 });
    if (error.code === "23505") return NextResponse.json({ error: "রেকর্ডটির অবস্থা ইতিমধ্যে পরিবর্তিত হয়েছে। রিফ্রেশ করুন।" }, { status: 409 });
    if (error.code === "P0002") return NextResponse.json({ error: "রেকর্ডটি পাওয়া যায়নি।" }, { status: 404 });
    if (error.code === "22023") return NextResponse.json({ error: "Moderation-এর তথ্য সঠিক নয়।" }, { status: 400 });
    console.error("Plant Market review moderation failed", { code: error.code || "unknown" });
    return NextResponse.json({ error: "পরিবর্তন সংরক্ষণ করা যায়নি।" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
