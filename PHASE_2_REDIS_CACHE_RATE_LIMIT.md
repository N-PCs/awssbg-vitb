# Phase 2: Serverless Redis Caching & Rate Limiting

## Goal
Provide cross-instance serverless caching for public bootstrap payloads and authenticated actor lookups, plus distributed rate limiting using Upstash Redis REST API with a zero-config in-memory fallback.

## Changes Implemented
1. **Upstash Redis REST Client with In-Memory Fallback (`api/_lib/redis.ts`)**
   - Uses native `fetch` against `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (zero extra npm dependencies).
   - Automatically falls back to TTL-bounded in-memory `Map` storage when Upstash env vars are not set or during Vitest runs.
   - Exposes `cacheGet`, `cacheSet`, `cacheDel`, and `checkRateLimit`.

2. **Public Bootstrap Caching & Invalidation (`api/settings.ts`, `api/events.ts`, `api/registrations.ts`)**
   - `GET /api/settings?include=bootstrap` checks `REDIS_KEYS.PUBLIC_BOOTSTRAP` first (20s TTL) and returns `X-Cache: HIT` on cache hits.
   - Mutations in `api/settings.ts`, `api/events.ts`, and `POST /api/registrations` automatically invalidate `REDIS_KEYS.PUBLIC_BOOTSTRAP` via `cacheDel`.

3. **Shared Auth Actor Cache (`api/_lib/auth.ts`)**
   - `authenticateRequest()` checks Redis (`REDIS_KEYS.ACTOR_PREFIX + tokenHash`, 60s TTL) on local `actorCache` misses so warm auth state is shared across Vercel serverless instances.

## Production Setup (Vercel)
Add these environment variables in Vercel Project Settings (optional — works without them via in-memory fallback):
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
