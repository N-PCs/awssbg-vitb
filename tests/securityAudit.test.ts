import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockRpc = vi.fn();

vi.mock('../api/_lib/supabaseAdmin', () => ({
  isSupabaseConfigured: () => true,
  getSupabaseAdmin: () => ({
    auth: {
      getUser: mockGetUser,
      admin: {
        listUsers: vi.fn(),
        updateUserById: vi.fn(),
      },
    },
    from: mockFrom,
    rpc: mockRpc,
  }),
}));

import { setCorsHeaders } from '../api/_lib/http';
import contactHandler from '../api/contact';
import premiumQueueHandler from '../api/premium-queue';
import registrationsHandler from '../api/registrations';

function createMockRes() {
  const res: any = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: null as any,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    setHeader(k: string, v: string) {
      this.headers[k] = v;
      return this;
    },
    json(data: any) {
      this.body = data;
      return this;
    },
    end() {
      return this;
    },
  };
  return res;
}

describe('Cybersecurity & Hardening Regression Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('blocks untrusted wildcard prefix CORS origins like awssbg-vitb-evil.vercel.app', () => {
    const evilRes = createMockRes();
    setCorsHeaders(
      { method: 'GET', headers: { origin: 'https://awssbg-vitb-evil.vercel.app' } } as any,
      evilRes
    );
    expect(evilRes.headers['Access-Control-Allow-Origin']).toBeUndefined();

    const okRes = createMockRes();
    setCorsHeaders(
      { method: 'GET', headers: { origin: 'https://awssbg-vitb.vercel.app' } } as any,
      okRes
    );
    expect(okRes.headers['Access-Control-Allow-Origin']).toBe('https://awssbg-vitb.vercel.app');
  });

  it('blocks member role from accessing /api/premium-queue?scope=admin (PII leak prevention)', async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-mem', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'user_roles') {
        return {
          select: () => ({
            or: () => ({
              limit: () => ({
                maybeSingle: async () => ({ data: null, error: null }),
              }),
            }),
          }),
        };
      }
      return {};
    });

    const res = createMockRes();
    await premiumQueueHandler(
      { method: 'GET', headers: { authorization: 'Bearer tok' }, query: { scope: 'admin' } } as any,
      res
    );
    expect(res.statusCode).toBe(403);
    expect(res.body.ok).toBe(false);
  });

  it('returns HTTP 500 JSON error when premium_queue DB query fails', async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-adm', email: 'neelpandeyofficial@gmail.com', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'user_roles') {
        return {
          select: () => ({
            or: () => ({
              limit: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: 'r-adm',
                    user_id: 'u-adm',
                    email: 'neelpandeyofficial@gmail.com',
                    role: 'super_admin',
                    lead_domain: 'None',
                    is_active: true,
                  },
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      if (table === 'premium_queue') {
        return {
          select: () => ({
            order: () => ({
              eq: async () => ({ data: null, error: new Error('DB down') }),
            }),
          }),
        };
      }
      return {};
    });

    const res = createMockRes();
    await premiumQueueHandler(
      { method: 'GET', headers: { authorization: 'Bearer tok' }, query: { scope: 'admin' } } as any,
      res
    );
    expect(res.statusCode).toBe(500);
    expect(res.body.ok).toBe(false);
  });

  it('rejects invalid enum statuses in /api/registrations override and /api/contact PATCH', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-adm', email: 'neelpandeyofficial@gmail.com', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'user_roles') {
        return {
          select: () => ({
            or: () => ({
              limit: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: 'r-adm',
                    user_id: 'u-adm',
                    email: 'neelpandeyofficial@gmail.com',
                    role: 'super_admin',
                    lead_domain: 'None',
                    is_active: true,
                  },
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      if (table === 'registrations') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: { id: 'reg-1', version: 1, registration_status: 'on_hold', payment_status: 'free' },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const regRes = createMockRes();
    await registrationsHandler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer tok' },
        query: {},
        body: { id: 'reg-1', action: 'override', registrationStatus: 'hacked_status' },
      } as any,
      regRes
    );
    expect(regRes.statusCode).toBe(400);

    const contactRes = createMockRes();
    await contactHandler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer tok' },
        query: {},
        body: { id: 'msg-1', status: 'invalid_state' },
      } as any,
      contactRes
    );
    expect(contactRes.statusCode).toBe(400);
  });
});
