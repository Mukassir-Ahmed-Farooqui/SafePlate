/** Per-instance fixed-window limiter; the fallback when Upstash Redis is not configured. */
export class MemoryRateLimiter {
  private buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {
    if (!(limit >= 1) || !(windowMs >= 1000)) throw new Error("rate limit must allow >=1 request per >=1s window");
  }

  check(key: string, now: number = Date.now()): { ok: boolean; remaining: number; resetAt: number } {
    const b = this.buckets.get(key);
    if (!b || now >= b.resetAt) {
      const resetAt = now + this.windowMs;
      this.buckets.set(key, { count: 1, resetAt });
      if (this.buckets.size > 10_000) this.sweep(now);
      return { ok: true, remaining: this.limit - 1, resetAt };
    }
    if (b.count >= this.limit) return { ok: false, remaining: 0, resetAt: b.resetAt };
    b.count += 1;
    return { ok: true, remaining: this.limit - b.count, resetAt: b.resetAt };
  }

  private sweep(now: number) {
    this.buckets.forEach((v, k) => {
      if (now >= v.resetAt) this.buckets.delete(k);
    });
  }
}
