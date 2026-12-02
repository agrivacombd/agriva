import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSellerPilotAccess } from "@/lib/seller-verification/pilot-access";
import { isSellerEvidenceType } from "@/lib/seller-verification/catalog";

export const runtime = "nodejs";
const MAX_FILES = 20;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid application reference" }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid evidence payload" }, { status: 400 });
  const input = body as Record<string, unknown>;
  const paths = input.paths;
  const types = input.types;
  if (!Array.isArray(paths) || paths.length < 1 || paths.length > MAX_FILES ||
    !paths.every((path) => typeof path === "string" && path.startsWith(user.id + "/") &&
      new RegExp("^" + user.id + "/[0-9a-f-]{36}\\.(jpg|jpeg|png|webp|heic|heif|pdf)$","i").test(path)) ||
    !Array.isArray(types) || types.length !== paths.length ||
    !types.every(isSellerEvidenceType)) {
    return NextResponse.json({ error: "Evidence file references are invalid" }, { status: 400 });
  }

  const { data: application, error: applicationError } = await supabase.from("module_access_applications")
    .select("id,module,status,applicant_data").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (applicationError || !application || application.status === "withdrawn") {
    return NextResponse.json({ error: "Application could not be found" }, { status: 404 });
  }
  const pilot = await getSellerPilotAccess(supabase, application.module);
  if (pilot.error) return NextResponse.json({ error: "Seller Pilot access could not be verified" }, { status: 503 });
  if (!pilot.data?.allowed) return NextResponse.json({ error: "এই Seller module-এ Pilot invitation প্রয়োজন।" }, { status: 403 });

  const current = application.applicant_data as Record<string, unknown>;
  const currentPaths = Array.isArray(current.evidence_paths) ? current.evidence_paths : [];
  if (currentPaths.length + paths.length > MAX_FILES) {
    return NextResponse.json({ error: "An application can contain at most 20 documents" }, { status: 413 });
  }

  const { data: stored, error: storageError } = await supabase.storage.from("identity-verification").list(user.id, { limit: 1000 });
  if (storageError) return NextResponse.json({ error: "Evidence could not be verified" }, { status: 503 });
  const byPath = new Map((stored || []).map((item) => [user.id + "/" + item.name, item]));
  const selected = paths.map((path) => byPath.get(path));
  if (selected.some((item) => !item)) return NextResponse.json({ error: "Evidence file missing or not owned by this account" }, { status: 400 });
  const sizes = selected.map((item) => Number((item?.metadata as { size?: number | string } | null)?.size || 0));
  if (sizes.some((size) => !Number.isFinite(size) || size <= 0 || size > MAX_FILE_BYTES) ||
    sizes.reduce((sum, size) => sum + size, 0) > MAX_TOTAL_BYTES) {
    return NextResponse.json({ error: "Evidence exceeds the per-file or aggregate size limit" }, { status: 413 });
  }

  const { error } = await supabase.rpc("append_module_application_evidence", {
    p_application_id: id,
    p_paths: paths,
    p_types: types,
  });
  if (error) return NextResponse.json({ error: "Additional evidence could not be attached" }, { status: 409 });
  return NextResponse.json({ success: true, added: paths.length });
}
