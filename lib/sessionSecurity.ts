import crypto from "crypto";

export interface SignedSessionPayload {
  sub: string;
  role: "user" | "owner" | "admin";
  exp: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getSigningSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_API_KEY ||
    "sahithikana-dev-fallback-secret-change-in-prod"
  );
}

function toBase64Url(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function signSessionToken(
  payload: Omit<SignedSessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  const fullPayload: SignedSessionPayload = {
    sub: payload.sub,
    role: payload.role,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedBody = toBase64Url(JSON.stringify(fullPayload));
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedBody)
    .digest("base64url");
  return `${encodedBody}.${signature}`;
}

export function verifySessionToken(
  token: string | null | undefined
): SignedSessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedBody, providedSig] = parts;
  if (!encodedBody || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedBody)
    .digest("base64url");

  const sigBuf = Buffer.from(providedSig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(fromBase64Url(encodedBody)) as SignedSessionPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp <= nowSec) return null;
    if (!["user", "owner", "admin"].includes(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const existing = rateBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const nextReset = now + windowMs;
    rateBuckets.set(key, { count: 1, resetAt: nextReset });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), resetAt: nextReset };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
  };
}
