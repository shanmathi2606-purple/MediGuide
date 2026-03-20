// src/lib/rate-limiter.ts

class TokenBucket {
  private tokens: number;
  private lastRefill: number;
  private queue: Array<{ resolve: () => void }> = [];

  constructor(
    private maxTokens: number = 10,
    private refillRate: number = 2,
  ) {
    this.tokens = maxTokens;
    this.lastRefill = Date.now();
  }

  private refill() {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.maxTokens, this.tokens + elapsed * this.refillRate);
    this.lastRefill = now;
  }

  async acquire(): Promise<void> {
    this.refill();
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }
    return new Promise((resolve) => {
      this.queue.push({ resolve });
      setTimeout(() => {
        this.refill();
        const pending = this.queue.shift();
        if (pending) {
          this.tokens = Math.max(0, this.tokens - 1);
          pending.resolve();
        }
      }, (1 / this.refillRate) * 1000);
    });
  }
}

export const geminiRateLimiter = new TokenBucket(10, 2);

export async function withRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  await geminiRateLimiter.acquire();
  return fn();
}
