import { describe, expect, it, vi, beforeEach } from 'vitest';
import crypto from 'node:crypto';

// Mock supabaseAdmin before importing handlers
const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockRpc = vi.fn();
const mockListUsers = vi.fn();
const mockUpdateUserById = vi.fn();

vi.mock('../api/_lib/supabaseAdmin', () => ({
  isSupabaseConfigured: () => true,
  getSupabaseAdmin: () => ({
    auth: {
      getUser: mockGetUser,
      admin: {
        listUsers: mockListUsers,
        updateUserById: mockUpdateUserById,
      },
    },
    from: mockFrom,
    rpc: mockRpc,
  }),
}));

import authHandler from '../api/auth';
import financeHandler from '../api/finance';
import recruitmentHandler from '../api/recruitment';
import settingsHandler from '../api/settings';
import webhookHandler from '../api/payments/webhook';
import sponsorsHandler from '../api/sponsors';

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

describe('HTTP API Security & RBAC Handler Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated access to /api/auth and /api/finance with 401', async () => {
    const res1 = createMockRes();
    await authHandler({ method: 'GET', headers: {}, query: {} } as any, res1);
    expect(res1.statusCode).toBe(401);

    const res2 = createMockRes();
    await financeHandler({ method: 'GET', headers: {}, query: {} } as any, res2);
    expect(res2.statusCode).toBe(401);
  });

  it('blocks team_lead and member from /api/finance with 403', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-lead', email: 'lead@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockReturnValue({
      select: () => ({
        or: () => ({
          limit: () => ({
            maybeSingle: async () => ({
              data: {
                id: 'r-1',
                user_id: 'u-lead',
                email: 'lead@vitbhopal.ac.in',
                role: 'team_lead',
                lead_domain: 'Technical',
                title: 'Tech Lead',
                is_active: true,
              },
            }),
          }),
        }),
      }),
    });

    const res = createMockRes();
    await financeHandler(
      { method: 'GET', headers: { authorization: 'Bearer valid_token' }, query: {} } as any,
      res
    );
    expect(res.statusCode).toBe(403);
  });

  it('blocks faculty_coordinator from writing to /api/finance (403) and blocks PATCH (405) for super_admin', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-fac', email: 'faculty@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockReturnValue({
      select: () => ({
        or: () => ({
          limit: () => ({
            maybeSingle: async () => ({
              data: {
                id: 'r-2',
                user_id: 'u-fac',
                email: 'faculty@vitbhopal.ac.in',
                role: 'faculty_coordinator',
                lead_domain: 'None',
                title: 'Faculty',
                is_active: true,
              },
            }),
          }),
        }),
      }),
    });

    const resFaculty = createMockRes();
    await financeHandler(
      { method: 'POST', headers: { authorization: 'Bearer fac_tok' }, body: {}, query: {} } as any,
      resFaculty
    );
    expect(resFaculty.statusCode).toBe(403);

    // Now test super_admin PATCH -> 405 append-only
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-adm', email: 'neelpandeyofficial@gmail.com', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockReturnValue({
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
                title: 'Super Admin',
                is_active: true,
              },
            }),
          }),
        }),
      }),
    });
    const resPatch = createMockRes();
    await financeHandler(
      { method: 'PATCH', headers: { authorization: 'Bearer adm_tok' }, body: {}, query: {} } as any,
      resPatch
    );
    expect(resPatch.statusCode).toBe(405);
  });

  it('rejects public recruitment submission containing evaluationScore (400)', async () => {
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: { is_hiring_open: true, hiring_deadline: null },
          }),
        }),
      }),
    });

    const res = createMockRes();
    await recruitmentHandler(
      {
        method: 'POST',
        headers: {},
        query: {},
        body: {
          fullName: 'Applicant',
          regNumber: '24BCE10001',
          email: 'app@vitbhopal.ac.in',
          primaryTeam: 'Technical',
          statementOfPurpose: 'I want to contribute to cloud infrastructure and AWS workshops.',
          evaluationScore: 100,
        },
      } as any,
      res
    );
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('evaluation field');
  });

  it('rejects webhook with invalid HMAC signature and accepts valid payment.captured webhook', async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = 'wh_secret_123';
    const rawPayload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_999', order_id: 'order_999' } } },
    });

    const badRes = createMockRes();
    await webhookHandler(
      {
        method: 'POST',
        headers: { 'x-razorpay-signature': 'invalid_sig' },
        body: Buffer.from(rawPayload, 'utf8'),
      } as any,
      badRes
    );
    expect(badRes.statusCode).toBe(400);

    const validSig = crypto
      .createHmac('sha256', 'wh_secret_123')
      .update(Buffer.from(rawPayload, 'utf8'))
      .digest('hex');

    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { id: 'reg-uuid-1', payment_status: 'pending', version: 1 },
            error: null,
          }),
        }),
      }),
    });
    mockRpc.mockResolvedValue({ data: { alreadyConfirmed: false }, error: null });

    const okRes = createMockRes();
    await webhookHandler(
      {
        method: 'POST',
        headers: { 'x-razorpay-signature': validSig },
        body: Buffer.from(rawPayload, 'utf8'),
      } as any,
      okRes
    );
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body.ok).toBe(true);
    expect(mockRpc).toHaveBeenCalledWith(
      'rpc_confirm_paid_registration',
      expect.objectContaining({
        p_registration_id: 'reg-uuid-1',
        p_gateway_order_id: 'order_999',
        p_gateway_payment_id: 'pay_999',
      })
    );
  });

  it('accepts valid sponsor inquiry via POST /api/sponsors and rejects honeypot spam', async () => {
    const spamRes = createMockRes();
    await sponsorsHandler(
      {
        method: 'POST',
        headers: {},
        query: {},
        body: { websiteTrap: 'http://spam.bot' },
      } as any,
      spamRes
    );
    expect(spamRes.statusCode).toBe(400);

    mockFrom.mockReturnValue({
      insert: () => ({
        select: () => ({
          single: async () => ({
            data: {
              id: 'spn-1',
              inquiry_code: 'SPN-AABB11',
              organization_name: 'Cloud Sponsor Inc',
              contact_name: 'Riya',
              email: 'riya@cloud.com',
              tier: 'Title Sponsor',
              message: 'We want to sponsor AWS Student Community Day.',
              status: 'new',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              version: 1,
            },
            error: null,
          }),
        }),
      }),
    });

    const okRes = createMockRes();
    await sponsorsHandler(
      {
        method: 'POST',
        headers: {},
        query: {},
        body: {
          organizationName: 'Cloud Sponsor Inc',
          contactName: 'Riya',
          email: 'riya@cloud.com',
          tier: 'Title Sponsor',
          message: 'We want to sponsor AWS Student Community Day.',
        },
      } as any,
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.inquiry.inquiryCode).toBe('SPN-AABB11');
  });

  it('allows super_admin to create and delete announcements via /api/settings', async () => {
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
                    title: 'Super Admin',
                    is_active: true,
                  },
                }),
              }),
            }),
          }),
        };
      }
      if (table === 'announcements') {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: 'ann-1',
                  title: 'Cloud Jam',
                  body: 'Details',
                  badge: 'NEW',
                  cta_label: 'Explore',
                  cta_target: 'events',
                  is_active: true,
                  priority: 5,
                  created_by_email: 'neelpandeyofficial@gmail.com',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                error: null,
              }),
            }),
          }),
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { title: 'Cloud Jam' } }),
            }),
          }),
          delete: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      return { insert: async () => ({ error: null }) };
    });

    const createRes = createMockRes();
    await settingsHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer adm_tok' },
        query: {},
        body: { title: 'Cloud Jam', badge: 'NEW', ctaTarget: 'events' },
      } as any,
      createRes
    );
    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.announcement.title).toBe('Cloud Jam');

    const delRes = createMockRes();
    await settingsHandler(
      {
        method: 'DELETE',
        headers: { authorization: 'Bearer adm_tok' },
        query: { id: 'ann-1' },
      } as any,
      delRes
    );
    expect(delRes.statusCode).toBe(200);
    expect(delRes.body.deleted).toBe(true);
  });
});
