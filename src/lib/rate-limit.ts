import { NextRequest, NextResponse } from "next/server";

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_LOCAL_BUCKETS = 5_000;

function pruneExpiredBuckets(now: number) {
  if (buckets.size <= MAX_LOCAL_BUCKETS) return;
  for (const [k, b] of buckets.entries()) {
    if (b.resetAt <= now) {
      buckets.delete(k);
    }
  }
}

function clientKey(request: NextRequest, scope: string) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const ip = forwarded || realIp || "anonymous";
  return `${scope}:${ip}`;
}

export function checkRateLimit(
  request: NextRequest,
  options: { scope: string; limit: number; windowMs: number },
) {
  const now = Date.now();
  pruneExpiredBuckets(now);
  const key = clientKey(request, options.scope);
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return { allowed: true, remaining: options.limit - 1, resetAt: now + options.windowMs };
  }

  if (existing.count >= options.limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return { allowed: true, remaining: options.limit - existing.count, resetAt: existing.resetAt };
}

/**
 * Distributed Upstash Redis REST rate limiter with automatic in-memory fallback.
 * Activate by setting UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
 */
export async function checkRateLimitDistributed(
  request: NextRequest,
  options: { scope: string; limit: number; windowMs: number },
) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!redisUrl || !redisToken) {
    return checkRateLimit(request, options);
  }

  const key = `rl:${clientKey(request, options.scope)}`;
  const windowSec = Math.max(1, Math.ceil(options.windowMs / 1000));
  const now = Date.now();

  try {
    const res = await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(windowSec), "NX"],
        ["TTL", key],
      ]),
    });

    if (!res.ok) {
      return checkRateLimit(request, options);
    }

    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    const ttlSec = Math.max(1, Number(data?.[2]?.result ?? windowSec));
    const resetAt = now + ttlSec * 1000;

    return {
      allowed: count <= options.limit,
      remaining: Math.max(0, options.limit - count),
      resetAt,
    };
  } catch {
    return checkRateLimit(request, options);
  }
}

export function rateLimitResponse(resetAt: number) {
  const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  return NextResponse.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "Cache-Control": "no-store",
      },
    },
  );
}

