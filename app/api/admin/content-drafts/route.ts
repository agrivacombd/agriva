import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function POST(request: NextRequest) {
  const access = await requireAdminApi("content.edit");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Article details are required." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const primaryKeyword = typeof body.primary_keyword === "string" ? body.primary_keyword.trim() : "";
  const markdown = typeof body.body_markdown === "string" ? body.body_markdown.trim() : "";
  const metaTitle = typeof body.meta_title === "string" ? body.meta_title.trim() : "";
  const metaDescription = typeof body.meta_description === "string" ? body.meta_description.trim() : "";
  const searchIntent = typeof body.search_intent === "string" ? body.search_intent.trim() : "informational";
  const secondaryKeywords = Array.isArray(body.secondary_keywords)
    ? body.secondary_keywords.filter((value: unknown): value is string => typeof value === "string").map((value: string) => value.trim()).filter(Boolean).slice(0, 20)
    : [];

  if (!title || title.length > 160) return NextResponse.json({ error: "শিরোনাম ১–১৬০ অক্ষরের মধ্যে দিন।" }, { status: 400 });
  if (!slugPattern.test(slug) || slug.length > 180) return NextResponse.json({ error: "URL slug ইংরেজি ছোট হাতের অক্ষর ও hyphen দিয়ে লিখুন।" }, { status: 400 });
  if (primaryKeyword.length > 160) return NextResponse.json({ error: "Primary keyword সর্বোচ্চ ১৬০ অক্ষরের মধ্যে দিন।" }, { status: 400 });
  if (markdown.length > 50000) return NextResponse.json({ error: "Article body সর্বোচ্চ ৫০,০০০ অক্ষরের মধ্যে দিন।" }, { status: 400 });
  if (metaTitle.length > 160 || metaDescription.length > 320) return NextResponse.json({ error: "SEO title বা meta description নির্ধারিত সীমা ছাড়িয়েছে।" }, { status: 400 });

  const { data, error } = await access.supabase.rpc("admin_create_manual_article_draft", {
    p_title: title,
    p_slug: slug,
    p_meta_title: metaTitle,
    p_meta_description: metaDescription,
    p_primary_keyword: primaryKeyword,
    p_secondary_keywords: secondaryKeywords,
    p_search_intent: searchIntent || "informational",
    p_body_markdown: markdown,
  });

  if (error || !data) {
    const message = error?.code === "23505"
      ? "এই URL slug দিয়ে Article আগে থেকেই আছে। অন্য slug দিন।"
      : error?.code === "42501"
        ? "Admin permission যাচাই করা যায়নি। আবার লগইন করুন।"
        : "Article Draft সেভ করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।";
    return NextResponse.json({ error: message }, { status: error?.code === "23505" ? 409 : 400 });
  }

  return NextResponse.json({ ok: true, draft: data }, { status: 201 });
}
