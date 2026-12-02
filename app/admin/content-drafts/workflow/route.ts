import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import {getEditorialChecks} from "@/lib/content/article-quality";
import { notifyIndexNowUrls } from "@/lib/seo/indexnow";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const transitions: Record<string, string[]> = {
  draft: ["review"],
  review: ["draft", "approved", "rejected"],
  approved: ["review", "published"],
  rejected: ["draft"],
  published: ["review"],
};

export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || !body.id.trim()) {
    return NextResponse.json({ error: "A valid draft id is required." }, { status: 400 });
  }

  const action = body.action;
  const access = await requireAdminApi("content.edit");
  if (!access.ok) return access.response;

  const { supabase, user } = access;
  const { data: current, error: readError } = await supabase
    .from("content_drafts")
    .select("id,status,title,slug,body_markdown,content_type,primary_keyword,meta_title,meta_description")
    .eq("id", body.id.trim())
    .is("deleted_at",null)
    .maybeSingle();

  if (readError || !current) {
    return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  }

  if (action === "save") {
    if (current.status === "published") {
      return NextResponse.json({ error: "Unpublish before editing." }, { status: 409 });
    }
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    const markdown = typeof body.body_markdown === "string" ? body.body_markdown : "";
    if (!title || title.length > 160 || !slugPattern.test(slug) || slug.length > 180) {
      return NextResponse.json({ error: "Title or slug is invalid." }, { status: 400 });
    }
    const { data, error } = await supabase.from("content_drafts").update({
      title, slug, body_markdown: markdown.slice(0, 50000),
      meta_title: typeof body.meta_title === "string" ? body.meta_title.slice(0, 160) : null,
      meta_description: typeof body.meta_description === "string" ? body.meta_description.slice(0, 320) : null,
      ...(current.status === "approved" ? { status: "review", reviewed_at: null } : current.status === "review" || current.status === "rejected" ? { status: "draft", reviewed_at: null } : {}),
    }).eq("id", current.id).eq("status", current.status).is("deleted_at",null).select("id").maybeSingle();
    if (error) return NextResponse.json({ error: "Could not save draft." }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Draft changed; reload and try again." }, { status: 409 });
    return NextResponse.json({ ok: true });
  }

  if (typeof action !== "string" || !transitions[current.status]?.includes(action)) {
    return NextResponse.json({ error: "Invalid workflow transition." }, { status: 409 });
  }

  const publicationRequired = ["approved", "rejected", "published"].includes(action) || (action === "review" && ["approved", "published"].includes(current.status));
  if (publicationRequired) {
    const publishAccess = await requireAdminApi("content.publish");
    if (!publishAccess.ok) return publishAccess.response;
  }

  const title = typeof body.title === "string" ? body.title.trim() : current.title;
  const slug = typeof body.slug === "string" ? body.slug.trim() : current.slug;
  const markdown = typeof body.body_markdown === "string" ? body.body_markdown.trim().slice(0, 50000) : current.body_markdown?.trim();
  if (action === "approved" || action === "published") {
    if (!title || title.length > 160 || !slugPattern.test(slug) || !markdown) {
      return NextResponse.json({ error: "A valid title, slug and completed article body are required." }, { status: 409 });
    }
  }

  if (current.content_type === "article" && ["review", "approved", "published"].includes(action)) {
    const checkBody = {
      title,
      metaTitle: typeof body.meta_title === "string" ? body.meta_title : current.meta_title,
      metaDescription: typeof body.meta_description === "string" ? body.meta_description : current.meta_description,
      keyword: current.primary_keyword || "",
      body: markdown || "",
    };
    const unfinished = getEditorialChecks(checkBody).filter(check => !check.passed);
    if (unfinished.length) return NextResponse.json({
      error: "SEO quality review incomplete: " + unfinished.map(check => check.label).join(" · "), checks: unfinished,
    }, {status:409});
  }
  if (action === "published") {
    if (current.content_type !== "article") return NextResponse.json({error:"Only SEO articles can be published as blog posts. Product briefs need a separate product workflow."},{status:409});
    if (title !== current.title || slug !== current.slug ||
        markdown !== (current.body_markdown?.trim() || "") ||
        (body.meta_title !== undefined && (body.meta_title || "").trim() !== (current.meta_title || "").trim()) ||
        (body.meta_description !== undefined && (body.meta_description || "").trim() !== (current.meta_description || "").trim())) {
      return NextResponse.json({error:"Approved draft has unsaved changes. Save, review, approve again, then publish."},{status:409});
    }
  }
  const update = await supabase.from("content_drafts").update({
    status: action,
    reviewed_by: user.id,
    reviewed_at: ["approved", "rejected", "published"].includes(action) ? new Date().toISOString() : null,
    ...(body.title !== undefined ? { title } : {}),
    ...(body.slug !== undefined ? { slug } : {}),
    ...(body.body_markdown !== undefined ? { body_markdown: markdown } : {}),
    ...(body.meta_title !== undefined ? { meta_title: typeof body.meta_title === "string" ? body.meta_title.trim().slice(0, 160) : null } : {}),
    ...(body.meta_description !== undefined ? { meta_description: typeof body.meta_description === "string" ? body.meta_description.trim().slice(0, 320) : null } : {}),
  }).eq("id", current.id).eq("status", current.status).is("deleted_at",null).select("id,slug").maybeSingle();

  if (update.error) return NextResponse.json({ error: "Workflow update failed." }, { status: 500 });
  if (!update.data) return NextResponse.json({ error: "Draft changed; reload and try again." }, { status: 409 });
  if (current.content_type === "article" && (action === "published" || current.status === "published")) {
    await notifyIndexNowUrls([`/blog/${update.data.slug}`]);
  }
  return NextResponse.json({ ok: true, slug: update.data.slug });
}
