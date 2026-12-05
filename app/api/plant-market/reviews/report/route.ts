import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REASONS = ["spam", "offensive", "misleading", "irrelevant", "other"] as const;

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "রিভিউ রিপোর্ট করতে আগে লগইন করুন।" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const reviewId = typeof body?.reviewId === "string" ? body.reviewId : "";
  const reason = typeof body?.reason === "string" ? body.reason : "";
  const details = typeof body?.details === "string" ? body.details.trim() : "";
  if (!UUID.test(reviewId) || !REASONS.includes(reason as typeof REASONS[number]) || details.length > 500) {
    return NextResponse.json({ error: "রিপোর্টের তথ্য সঠিক নয়।" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("report_plant_market_product_review", {
    p_review_id: reviewId, p_reason: reason, p_details: details,
  });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "এই রিভিউটি আপনি আগেই রিপোর্ট করেছেন।" }, { status: 409 });
    if (error.code === "42501") return NextResponse.json({ error: "শুধু নিজের নয় এমন রিভিউ এবং পণ্যটি ডেলিভারি পাওয়া বা completed order থাকা ক্রেতারাই রিপোর্ট করতে পারবেন।" }, { status: 403 });
    if (error.code === "22023") return NextResponse.json({ error: "রিভিউটি আর রিপোর্ট করার উপযোগী নয় অথবা তথ্য সঠিক নয়।" }, { status: 400 });
    console.error("Plant Market review report failed", { code: error.code || "unknown" });
    return NextResponse.json({ error: "রিপোর্ট জমা দেওয়া যায়নি। পরে আবার চেষ্টা করুন।" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, reportId: data });
}
