import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { findMarketplaceOrganizationWithAccess } from "@/lib/authz/module-access";
import { requireAdminApi } from "@/lib/admin/authz";

export const runtime = "nodejs";
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  const publicBase = process.env.R2_PUBLIC_BASE_URL;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBase) return null;
  const base = new URL(publicBase);
  if (base.protocol !== "https:" || base.search || base.hash) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicBase: base.toString().replace(/\/$/, "") };
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const kind = body?.kind === "admin" ? "admin" : body?.kind === "seller" ? "seller" : null;
  const contentType = typeof body?.contentType === "string" ? body.contentType : "";
  const size = Number(body?.size);
  if (!kind || !TYPES.has(contentType) || !Number.isInteger(size) || size < 100 || size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "ছবির ধরন বা সাইজ সঠিক নয়।" }, { status: 400 });
  }

  let userId: string;
  if (kind === "admin") {
    const access = await requireAdminApi("catalog.edit");
    if (!access.ok) return access.response;
    userId = access.user.id;
  } else {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "আবার লগইন করুন।" }, { status: 401 });
    const permission = await findMarketplaceOrganizationWithAccess("create");
    if (!permission.allowed) return NextResponse.json({ error: "Marketplace seller অনুমোদন প্রয়োজন।" }, { status: permission.reason === "authorization_unavailable" ? 503 : 403 });
    userId = user.id;
  }

  const config = getR2Config();
  if (!config) return NextResponse.json({ error: "Cloudflare R2 environment configuration সম্পূর্ণ নয়।" }, { status: 503 });

  const extension = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const key = `marketplace/${userId}/${crypto.randomUUID()}.${extension}`;
  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
  });
  const command = new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
    CacheControl: "public, max-age=31536000, immutable",
  });
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
  return NextResponse.json({
    uploadUrl,
    publicUrl: `${config.publicBase}/${key}`,
  });
}
