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

export type EmbeddingRateProfile = 'default' | 'upload' | 'ingest';

function envNumber(name: string): number | undefined {
  const raw = process.env[name];
  if (!raw) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function buildLimiter(config: {
  rpmEnv: string;
  burstEnv: string;
  defaultRpm: number;
  defaultBurst: number;
}): TokenBucket {
  const rpm = Math.max(1, envNumber(config.rpmEnv) ?? config.defaultRpm);
  const burst = Math.max(1, Math.floor(envNumber(config.burstEnv) ?? config.defaultBurst));
  const refillPerSecond = rpm / 60;
  return new TokenBucket(burst, refillPerSecond);
}

const defaultLimiter = buildLimiter({
  rpmEnv: 'GEMINI_EMBED_RPM',
  burstEnv: 'GEMINI_EMBED_BURST',
  defaultRpm: 20,
  defaultBurst: 1,
});

const ingestLimiter = buildLimiter({
  rpmEnv: 'EMBED_INGEST_RPM',
  burstEnv: 'EMBED_INGEST_BURST',
  defaultRpm: envNumber('GEMINI_EMBED_RPM') ?? 20,
  defaultBurst: envNumber('GEMINI_EMBED_BURST') ?? 1,
});

const uploadLimiter = buildLimiter({
  rpmEnv: 'EMBED_UPLOAD_RPM',
  burstEnv: 'EMBED_UPLOAD_BURST',
  defaultRpm: 120,
  defaultBurst: 4,
});

function pickLimiter(profile: EmbeddingRateProfile): TokenBucket {
  if (profile === 'upload') return uploadLimiter;
  if (profile === 'ingest') return ingestLimiter;
  return defaultLimiter;
}

export async function withRateLimit<T>(
  fn: () => Promise<T>,
  profile: EmbeddingRateProfile = 'default',
): Promise<T> {
  await pickLimiter(profile).acquire();
  return fn();
}
