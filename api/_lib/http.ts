import type { VercelRequest, VercelResponse } from '@vercel/node';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://awssbg-vitb.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
];

const PROJECT_PREVIEW_ORIGIN_RE = /^awssbg-vitb-[a-z0-9-]+-n-pcs-projects\.vercel\.app$/;

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : '';
  const allowedExact = vercelUrl
    ? [...DEFAULT_ALLOWED_ORIGINS, vercelUrl, ...extra]
    : [...DEFAULT_ALLOWED_ORIGINS, ...extra];
  if (allowedExact.includes(origin)) return true;

  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'https:' && PROJECT_PREVIEW_ORIGIN_RE.test(parsed.hostname)) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function setSecurityHeaders(res: VercelResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function sendJson(res: VercelResponse, status: number, body: unknown): void {
  setSecurityHeaders(res);
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.json(body);
}

export function sendError(res: VercelResponse, status: number, error: string, details?: unknown): void {
  sendJson(res, status, { ok: false, error, ...(details ? { details } : {}) });
}

export function safeInternalError(err: unknown, fallback = 'An unexpected server error occurred.'): string {
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
  if (!isProd && err instanceof Error) {
    return err.message;
  }
  return fallback;
}

export function setCorsHeaders(req: VercelRequest, res: VercelResponse): boolean {
  setSecurityHeaders(res);
  res.setHeader('Vary', 'Origin');
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (!origin) {
    res.setHeader('Access-Control-Allow-Origin', DEFAULT_ALLOWED_ORIGINS[0]);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export async function readRawBody(req: VercelRequest): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : Buffer.from(chunk));
  }
  if (chunks.length > 0) return Buffer.concat(chunks);
  if (req.body && typeof req.body === 'object') {
    return Buffer.from(JSON.stringify(req.body), 'utf8');
  }
  return Buffer.alloc(0);
}

export function parseJsonBody<T = Record<string, unknown>>(req: VercelRequest): T {
  if (!req.body) return {} as T;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as T;
    } catch {
      return {} as T;
    }
  }
  return req.body as T;
}
