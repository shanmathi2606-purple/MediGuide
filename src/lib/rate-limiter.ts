// src/lib/rate-limiter.ts

class TokenBucket {
  private tokens: number;
  private lastRefill: number;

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
    const waitMs = (1 / this.refillRate) * 1000;
    const maxWaitMs = 30_000;
    await new Promise<void>((resolve, reject) => {
      const startTime = Date.now();
      const tryAcquire = () => {
        if (Date.now() - startTime > maxWaitMs) {
          reject(new Error('Rate limiter timed out after 30s'));
          return;
        }
        this.refill();
        if (this.tokens >= 1) {
          this.tokens -= 1;
          resolve();
          return;
        }
        setTimeout(tryAcquire, waitMs);
      };
      setTimeout(tryAcquire, waitMs);
    });
  }
}

function envNumber(name: string): number | undefined {
  const raw = process.env[name];
  if (!raw) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

const embedRpm = Math.max(1, envNumber('GEMINI_EMBED_RPM') ?? 20);
const embedBurst = Math.max(1, Math.floor(envNumber('GEMINI_EMBED_BURST') ?? 1));
const embedRefillPerSecond = embedRpm / 60;

export const geminiRateLimiter = new TokenBucket(embedBurst, embedRefillPerSecond);

export async function withRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  await geminiRateLimiter.acquire();
  return fn();
}
