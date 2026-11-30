import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApi("identity.review");
  if (!access.ok) return access.response;

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid request ID" }, { status: 400 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const decision = input.decision;
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 2000) : "";
  if (!["approved","rejected","needs_info"].includes(String(decision))) {
    return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
  }

  const { data, error } = await access.supabase.rpc("admin_review_profile_change_request", {
    p_request_id: id,
    p_decision: decision,
    p_note: note || null,
  });
  if (error) {
    return NextResponse.json({ error: "Review action could not be completed" }, { status: 409 });
  }
  return NextResponse.json({ ok: true, result: data });
}
