export interface RateLimitHit {
  ok: boolean;
  /** Seconds until the current window resets. */
  retryAfter: number;
}

/**
 * Fixed-window counter kept in memory. Keys are bot ids, so the map stays as small as the bot list.
 * Counts are per process: with several instances, each one has its own budget.
 */
export function createRateLimiter(max: number, windowMs: number) {
  const windows = new Map<string, { count: number; resetAt: number }>();
  return {
    hit(key: string): RateLimitHit {
      const now = Date.now();
      let w = windows.get(key);
      if (!w || w.resetAt <= now) {
        w = { count: 0, resetAt: now + windowMs };
        windows.set(key, w);
      }
      w.count++;
      return { ok: w.count <= max, retryAfter: Math.max(1, Math.ceil((w.resetAt - now) / 1000)) };
    },
  };
}
