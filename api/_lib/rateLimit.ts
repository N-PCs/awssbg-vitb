import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendError } from './http.js';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

function getClientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  if (Array.isArray(fwd) && fwd[0]) {
    return fwd[0].split(',')[0].trim();
  }
  return String(req.socket?.remoteAddress || 'unknown');
}

/**
 * Simple sliding-window rate limiter to mitigate spam, enumeration, and brute-force abuse.
 * Returns true if the request is allowed; sends 429 and returns false if exceeded.
 */
export function checkRateLimit(
  req: VercelRequest,
  res: VercelResponse,
  scope: string,
  maxRequests = 20,
  windowMs = 60_000,
  keySuffix?: string
): boolean {
  if (process.env.VITEST) return true;

  const now = Date.now();
  const key = `${scope}:${keySuffix || getClientIp(req)}`;
  const existing = buckets.get(key);

  if (buckets.size > 2000) {
    for (const [k, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (existing.count >= maxRequests) {
    const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfter));
    sendError(res, 429, 'Too many requests. Please wait a moment and try again.');
    return false;
  }

  existing.count += 1;
  return true;
}
