export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  source: "upstash" | "memory";
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __sahithikanaRateLimitMap: Map<string, MemoryBucket> | undefined;
}

const memoryBuckets: Map<string, MemoryBucket> =
  global.__sahithikanaRateLimitMap ?? new Map<string, MemoryBucket>();

if (!global.__sahithikanaRateLimitMap) {
  global.__sahithikanaRateLimitMap = memoryBuckets;
}

export function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

async function checkUpstashLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult | null> {
  const restUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!restUrl || !restToken) {
    return null;
  }

  const encodedKey = encodeURIComponent(`sahithikana:rl:${key}`);
  const incrRes = await fetch(`${restUrl}/incr/${encodedKey}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${restToken}`,
    },
    cache: "no-store",
  });

  if (!incrRes.ok) {
    return null;
  }

  const incrData = (await incrRes.json()) as { result?: number };
  const currentCount = Number(incrData.result ?? 1);

  if (currentCount === 1) {
    await fetch(`${restUrl}/expire/${encodedKey}/${windowSeconds}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${restToken}`,
      },
      cache: "no-store",
    }).catch(() => undefined);
  }

  const resetAt = Date.now() + windowSeconds * 1000;
  return {
    allowed: currentCount <= limit,
    remaining: Math.max(0, limit - currentCount),
    resetAt,
    source: "upstash",
  };
}

export async function enforceRateLimit(
  bucketKey: string,
  options?: { limit?: number; windowSeconds?: number }
): Promise<RateLimitResult> {
  const limit = options?.limit ?? 30;
  const windowSeconds = options?.windowSeconds ?? 60;
  const now = Date.now();

  try {
    const upstashResult = await checkUpstashLimit(bucketKey, limit, windowSeconds);
    if (upstashResult) {
      return upstashResult;
    }
  } catch {
    // Fallback to in-memory window when Upstash env vars are absent or unreachable
  }

  const existing = memoryBuckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowSeconds * 1000;
    memoryBuckets.set(bucketKey, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt,
      source: "memory",
    };
  }

  existing.count += 1;
  memoryBuckets.set(bucketKey, existing);
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    source: "memory",
  };
}
