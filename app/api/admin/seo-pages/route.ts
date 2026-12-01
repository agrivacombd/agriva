import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import { isSafeLandingCanonical } from "@/lib/seo/landing-page";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const cleanText = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const safeLink = (value: unknown) => {
  const raw = cleanText(value, 500);
  if (!raw) return null;
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\")) return raw;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.toString() : null;
  } catch { return null; }
};
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");

export async function GET() {
  const access = await requireAdminApi("content.read");
  if (!access.ok) return access.response;
  const { data, error } = await access.supabase.from("seo_landing_pages")
    .select("*").order("updated_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: "Could not load landing pages." }, { status: 500 });
  return NextResponse.json({ pages: data ?? [] });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const access = await requireAdminApi("content.edit");
  if (!access.ok) return access.response;
  const slug = cleanText(body.slug, 180);
  const title = cleanText(body.title, 160);
  if (!slugPattern.test(slug) || !title) return NextResponse.json({ error: "A title and valid URL slug are required." }, { status: 400 });
  const faq = Array.isArray(body.faq) ? body.faq.slice(0, 20).filter((item: unknown) => item && typeof item === "object").map((item: any) => ({ question: cleanText(item.question, 240), answer: cleanText(item.answer, 2000) })).filter((item: any) => item.question && item.answer) : [];
  const pageType = cleanText(body.page_type, 40) || "guide";
  const searchIntent = cleanText(body.search_intent, 40) || "informational";
  const locale = cleanText(body.locale, 20) || "bn-BD";
  if (!["guide", "category", "service", "tool", "local_service", "product_landing"].includes(pageType)) {
    return NextResponse.json({ error: "Unsupported landing page type." }, { status: 400 });
  }
  if (!["informational", "commercial", "transactional", "local"].includes(searchIntent)) {
    return NextResponse.json({ error: "Unsupported search intent." }, { status: 400 });
  }
  if (!["bn-BD", "en-BD"].includes(locale)) {
    return NextResponse.json({ error: "Unsupported page language." }, { status: 400 });
  }
  const secondaryKeywords = Array.isArray(body.secondary_keywords)
    ? body.secondary_keywords
    : typeof body.secondary_keywords === "string" ? body.secondary_keywords.split(",") : [];
  const normalizedKeywords = Array.from(new Set(secondaryKeywords
    .map((item: unknown) => cleanText(item, 80))
    .filter(Boolean))).slice(0, 20);
  const sourceLinks = Array.isArray(body.source_links)
    ? body.source_links.slice(0, 12).flatMap((item: unknown) => {
      if (!item || typeof item !== "object") return [];
      const record = item as Record<string, unknown>;
      const label = cleanText(record.label, 120);
      const url = cleanText(record.url, 500);
      try {
        const parsed = new URL(url);
        return label && parsed.protocol === "https:" && !parsed.username && !parsed.password
          ? [{ label, url: parsed.toString() }]
          : [];
      } catch { return []; }
    })
    : [];
  if (Array.isArray(body.source_links) && body.source_links.length !== sourceLinks.length) {
    return NextResponse.json({ error: "Every source must have a label and valid HTTPS URL." }, { status: 400 });
  }
  const relatedUrls = Array.isArray(body.related_urls)
    ? body.related_urls.slice(0, 20).map((item: unknown) => cleanText(item, 300))
    : typeof body.related_urls === "string" ? body.related_urls.split(",").map((item: string) => cleanText(item, 300)) : [];
  if (relatedUrls.some((value: string) => !value.startsWith("/") || value.startsWith("//") || value.includes("\\"))) {
    return NextResponse.json({ error: "Related pages must be safe internal AGRIVA paths." }, { status: 400 });
  }
  const canonicalCandidate = cleanText(body.canonical_url, 500);
  const canonicalUrl = canonicalCandidate && isSafeLandingCanonical(canonicalCandidate, SITE_URL)
    ? new URL(canonicalCandidate, SITE_URL).toString()
    : null;
  const ctaUrl = safeLink(body.cta_url);
  const heroImageUrl = safeLink(body.hero_image_url);
  if (body.hero_image_url && !heroImageUrl) return NextResponse.json({ error: "Hero image must be an HTTPS URL or safe internal path." }, { status: 400 });
  if ((canonicalCandidate && !canonicalUrl) || (body.cta_url && !ctaUrl)) return NextResponse.json({ error: "Canonical must use AGRIVA’s own domain; CTA links must be HTTPS or safe internal paths." }, { status: 400 });
  const values = {
    slug, title, meta_title: cleanText(body.meta_title, 160) || null,
    meta_description: cleanText(body.meta_description, 320) || null,
    canonical_url: canonicalUrl,
    noindex: body.noindex === true,
    hero_title: cleanText(body.hero_title, 180) || null,
    hero_description: cleanText(body.hero_description, 1000) || null,
    body_markdown: typeof body.body_markdown === "string" ? body.body_markdown.slice(0, 50000) : "",
    faq, cta_label: cleanText(body.cta_label, 80) || null,
    cta_url: ctaUrl,
    page_type: pageType,
    search_intent: searchIntent,
    locale,
    primary_keyword: cleanText(body.primary_keyword, 120) || null,
    secondary_keywords: normalizedKeywords,
    topic_cluster: cleanText(body.topic_cluster, 120) || null,
    audience: cleanText(body.audience, 120) || null,
    source_links: sourceLinks,
    related_urls: relatedUrls,
    author_name: cleanText(body.author_name, 120) || null,
    reviewer_name: cleanText(body.reviewer_name, 120) || null,
    hero_image_url: heroImageUrl,
    hero_image_alt: cleanText(body.hero_image_alt, 240) || null,
  };
  const id = typeof body.id === "string" ? body.id : null;
  const query = id
    ? access.supabase.from("seo_landing_pages").update(values).eq("id", id).eq("status", "draft").select("id,slug,status").maybeSingle()
    : access.supabase.from("seo_landing_pages").insert({ ...values, created_by: access.user.id }).select("id,slug,status").single();
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.code === "23505" ? "This URL slug is already in use." : "Could not save landing page." }, { status: error.code === "23505" ? 409 : 500 });
  if (!data) return NextResponse.json({ error: "Only draft pages can be edited. Return the page to draft first." }, { status: 409 });
  return NextResponse.json({ page: data });
}
