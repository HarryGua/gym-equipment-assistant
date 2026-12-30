import type { IncomingMessage, ServerResponse } from "node:http";

interface Bucket {
  count: number;
  resetAt: number;
}

export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly cleanupTimer: NodeJS.Timeout;

  constructor(
    private readonly limitPerMinute: number,
    private readonly trustProxy: boolean,
    private readonly trustProxyHops: number,
  ) {
    this.cleanupTimer = setInterval(() => this.cleanup(), 60_000);
    this.cleanupTimer.unref();
  }

  check(request: IncomingMessage, response: ServerResponse): boolean {
    if (this.limitPerMinute <= 0) return true;
    const now = Date.now();
    const key = this.clientKey(request);
    const current = this.buckets.get(key);
    const bucket = !current || current.resetAt <= now
      ? { count: 0, resetAt: now + 60_000 }
      : current;
    bucket.count += 1;
    this.buckets.set(key, bucket);
    const remaining = Math.max(0, this.limitPerMinute - bucket.count);
    response.setHeader("x-ratelimit-limit", String(this.limitPerMinute));
    response.setHeader("x-ratelimit-remaining", String(remaining));
    response.setHeader("x-ratelimit-reset", String(Math.ceil(bucket.resetAt / 1000)));
    if (bucket.count <= this.limitPerMinute) return true;
    response.setHeader("retry-after", String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
    return false;
  }

  close(): void {
    clearInterval(this.cleanupTimer);
    this.buckets.clear();
  }

  private clientKey(request: IncomingMessage): string {
    if (this.trustProxy) {
      const forwarded = request.headers["x-forwarded-for"];
      const value = Array.isArray(forwarded) ? forwarded.join(",") : forwarded;
      const addresses = value?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];
      const selected = addresses[Math.max(0, addresses.length - this.trustProxyHops)];
      if (selected) return `ip:${selected}`;
    }
    return `socket:${request.socket.remoteAddress ?? "unknown"}`;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
  }
}
