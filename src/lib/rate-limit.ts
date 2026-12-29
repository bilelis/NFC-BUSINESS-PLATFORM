export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export interface RateLimitOptions {
  /** Maximum number of allowed requests inside the window. */
  limit: number;
  /** Sliding window size in milliseconds. */
  windowMs: number;
}

interface BucketEntry {
  timestamps: number[];
}

const stores = new Map<string, Map<string, BucketEntry>>();

const MAX_STORE_ENTRIES = 10_000;

function getStore(namespace: string): Map<string, BucketEntry> {
  let store = stores.get(namespace);
  if (!store) {
    store = new Map<string, BucketEntry>();
    stores.set(namespace, store);
  }
  return store;
}

function pruneStore(store: Map<string, BucketEntry>, cutoff: number) {
  if (store.size < MAX_STORE_ENTRIES) return;
  for (const [key, entry] of store) {
    const recent = entry.timestamps.filter((ts) => ts > cutoff);
    if (recent.length === 0) {
      store.delete(key);
    } else {
      entry.timestamps = recent;
    }
  }
}

/**
 * In-memory sliding-window rate limiter.
 * Best-effort protection for single-instance/serverless warm containers.
 * Never persists IP addresses or PII to the database.
 */
export function checkRateLimit(
  namespace: string,
  key: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const windowMs = Math.max(1000, options.windowMs);
  const limit = Math.max(1, options.limit);
  const cutoff = now - windowMs;

  const store = getStore(namespace);
  pruneStore(store, cutoff);

  const existing = store.get(key);
  const activeTimestamps = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (activeTimestamps.length >= limit) {
    const oldest = activeTimestamps[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + windowMs,
    };
  }

  activeTimestamps.push(now);
  store.set(key, { timestamps: activeTimestamps });

  const oldest = activeTimestamps[0] ?? now;
  return {
    allowed: true,
    remaining: Math.max(0, limit - activeTimestamps.length),
    resetAt: oldest + windowMs,
  };
}

export function getRequestClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous";
}

export function resetRateLimitStore(namespace?: string): void {
  if (namespace) {
    stores.delete(namespace);
  } else {
    stores.clear();
  }
}
