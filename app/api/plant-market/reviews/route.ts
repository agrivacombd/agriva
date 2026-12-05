import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "রিভিউ দিতে আগে লগইন করুন।" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const orderItemId = typeof body?.orderItemId === "string" ? body.orderItemId : "";
  const rating = Number(body?.rating);
  const review = typeof body?.review === "string" ? body.review.trim() : "";

  if (!UUID_PATTERN.test(orderItemId) || !Number.isInteger(rating) || rating < 1 || rating > 5
      || review.length < 10 || review.length > 1500) {
    return NextResponse.json({ error: "১–৫ রেটিং এবং ১০–১৫০০ অক্ষরের রিভিউ লিখুন।" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("submit_plant_market_product_review", {
    p_order_item_id: orderItemId,
    p_rating: rating,
    p_review: review,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "এই কেনাকাটার জন্য আপনি ইতিমধ্যে রিভিউ দিয়েছেন।" }, { status: 409 });
    }
    if (error.code === "42501") {
      return NextResponse.json({ error: "শুধু নিজের ডেলিভারি হওয়া বা সম্পন্ন অর্ডারের পণ্যে রিভিউ দিতে পারবেন।" }, { status: 403 });
    }
    if (error.code === "22023") {
      return NextResponse.json({ error: "রিভিউয়ের তথ্য সঠিক নয়।" }, { status: 400 });
    }
    console.error("Plant Market review submission failed", { code: error.code || "unknown" });
    return NextResponse.json({ error: "রিভিউ জমা দেওয়া যায়নি। পরে আবার চেষ্টা করুন।" }, { status: 503 });
  }

  return NextResponse.json({ ok: true, reviewId: data });
}
