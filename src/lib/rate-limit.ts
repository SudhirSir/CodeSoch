/**
 * Sliding-window in-memory rate limiter for single-instance protection.
 * NOTE: For multi-instance / 10k+ concurrent production deployments, replace
 * this backing store with Redis (e.g. Upstash Ratelimit or ioredis Lua script)
 * so limits are shared across every server replica.
 */

interface BucketEntry {
  timestamps: number[];
}

declare global {
  // eslint-disable-next-line no-var
  var __codesochRateBuckets: Map<string, BucketEntry> | undefined;
}

const buckets =
  globalThis.__codesochRateBuckets ?? new Map<string, BucketEntry>();
if (!globalThis.__codesochRateBuckets) {
  globalThis.__codesochRateBuckets = buckets;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  // Periodic lightweight cleanup to prevent unbounded memory growth
  if (buckets.size > 5000) {
    for (const [k, entry] of buckets.entries()) {
      const fresh = entry.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else entry.timestamps = fresh;
    }
  }

  const entry = buckets.get(key) ?? { timestamps: [] };
  const valid = entry.timestamps.filter((t) => t > cutoff);

  if (valid.length >= limit) {
    const oldest = valid[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    entry.timestamps = valid;
    buckets.set(key, entry);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  valid.push(now);
  entry.timestamps = valid;
  buckets.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, limit - valid.length),
    retryAfterSec: 0,
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "local";
}
