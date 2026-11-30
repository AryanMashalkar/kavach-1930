/** Simple in-memory sliding-window limiter. Per server instance only; a production API would use a shared store. */
export interface LimitState {
  ok: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

export function createLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return {
    check(key: string): LimitState {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return { ok: false, limit, remaining: 0, retryAfterSec: Math.max(1, Math.ceil((windowMs - (t - recent[0])) / 1000)) };
      }
      recent.push(t);
      hits.set(key, recent);
      // Keep the map from growing without bound.
      if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((x) => t - x < windowMs)) hits.delete(k);
      return { ok: true, limit, remaining: limit - recent.length, retryAfterSec: 0 };
    },
  };
}
