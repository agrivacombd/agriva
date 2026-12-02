import "server-only";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 5;
const RATE_LIMIT_SCRIPT = [
  "local current = redis.call('INCR', KEYS[1])",
  "if current == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('TTL', KEYS[1])",
  "return {current, ttl}",
].join("\n");

export type MaintenanceRateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number };

export async function consumeMaintenanceAiRateLimit(
  adminId: string,
): Promise<MaintenanceRateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    throw new Error("Shared maintenance rate limiter is not configured");
  }

  const parsedUrl = new URL(redisUrl);
  if (parsedUrl.protocol !== "https:") {
    throw new Error("Redis REST endpoint must use HTTPS");
  }

  const response = await fetch(redisUrl.replace(/\/+$/, ""), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "EVAL",
      RATE_LIMIT_SCRIPT,
      "1",
      `agriva:maintenance-ai:${adminId}`,
      String(WINDOW_SECONDS),
    ]),
    cache: "no-store",
    signal: AbortSignal.timeout(3000),
  });

  if (!response.ok) {
    throw new Error(`Shared maintenance rate limiter returned ${response.status}`);
  }

  const payload: unknown = await response.json();
  const result = (payload as { result?: unknown })?.result;
  if (!Array.isArray(result) || result.length < 2) {
    throw new Error("Shared maintenance rate limiter returned an invalid response");
  }

  const count = Number(result[0]);
  const ttl = Number(result[1]);
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isFinite(ttl) || ttl < 0) {
    throw new Error("Shared maintenance rate limiter returned invalid counters");
  }

  if (count > MAX_REQUESTS) {
    return { allowed: false, retryAfterSeconds: Math.max(1, ttl) };
  }

  return { allowed: true, remaining: Math.max(0, MAX_REQUESTS - count) };
}
