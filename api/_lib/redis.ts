const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, '') || '';
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';

export const REDIS_KEYS = {
  PUBLIC_BOOTSTRAP: 'awssbg:public_bootstrap:v1',
  ACTOR_PREFIX: 'awssbg:actor:',
  RATE_LIMIT_PREFIX: 'awssbg:rl:',
} as const;

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

interface RateLimitEntry {
  count: number;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();
const memoryRateLimits = new Map<string, RateLimitEntry>();

export function isRedisConfigured(): boolean {
  return Boolean(UPSTASH_URL && UPSTASH_TOKEN && !process.env.VITEST);
}

async function upstashCommand<T = unknown>(args: (string | number)[]): Promise<T | null> {
  if (!isRedisConfigured()) return null;
  try {
    const res = await fetch(UPSTASH_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: T; error?: string };
    if (data.error) return null;
    return data.result ?? null;
  } catch {
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (isRedisConfigured()) {
    const raw = await upstashCommand<string>(['GET', key]);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  try {
    return JSON.parse(entry.value) as T;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  const serialized = JSON.stringify(value);
  if (isRedisConfigured()) {
    await upstashCommand(['SET', key, serialized, 'EX', Math.max(1, Math.floor(ttlSeconds))]);
    return;
  }

  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + Math.max(1, ttlSeconds) * 1000,
  });
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  if (isRedisConfigured()) {
    await upstashCommand(['DEL', ...keys]);
    return;
  }
  for (const key of keys) {
    memoryCache.delete(key);
  }
}

export async function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; resetInSeconds: number }> {
  const fullKey = `${REDIS_KEYS.RATE_LIMIT_PREFIX}${bucketKey}`;

  if (isRedisConfigured()) {
    const count = await upstashCommand<number>(['INCR', fullKey]);
    if (typeof count === 'number') {
      if (count === 1) {
        await upstashCommand(['EXPIRE', fullKey, windowSeconds]);
      }
      return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
        resetInSeconds: windowSeconds,
      };
    }
  }

  const now = Date.now();
  const existing = memoryRateLimits.get(fullKey);
  if (!existing || existing.expiresAt <= now) {
    memoryRateLimits.set(fullKey, { count: 1, expiresAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetInSeconds: windowSeconds };
  }
  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetInSeconds: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
  };
}
