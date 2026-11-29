import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { processOrderSmsOutboxBatch } from "@/lib/sms/order-sms-outbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization") || "";
  if (!secret || secret.length < 32 || !supplied.startsWith("Bearer ")) return false;
  const token = supplied.slice(7);
  const expected = Buffer.from(secret);
  const actual = Buffer.from(token);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function run(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await processOrderSmsOutboxBatch(20);
  if (result.error) return NextResponse.json(result, { status: 503 });
  return NextResponse.json(result, { status: 200 });
}

export async function GET(request: NextRequest) { return run(request); }
export async function POST(request: NextRequest) { return run(request); }
