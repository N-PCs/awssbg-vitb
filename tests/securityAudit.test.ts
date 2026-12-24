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
import shopHandler from '../api/shop';
import { isValidCloudinaryProofUrl } from '../src/shared/validators';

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

  it('strictly validates Cloudinary proof URLs to https://res.cloudinary.com only', () => {
    expect(isValidCloudinaryProofUrl('https://res.cloudinary.com/demo/image/upload/v1/proof.png')).toBe(true);
    expect(isValidCloudinaryProofUrl('https://evilcloudinary.com/proof.png')).toBe(false);
    expect(isValidCloudinaryProofUrl('https://api.cloudinary.com/proof.png')).toBe(false);
    expect(isValidCloudinaryProofUrl('http://res.cloudinary.com/demo/image/upload/proof.png')).toBe(false);
    expect(isValidCloudinaryProofUrl('javascript:alert(1)')).toBe(false);
  });

  it('locks /api/shop GET admin list, POST when closed, duplicate UTRs, and non-UUID PATCH/DELETE', async () => {
    // Unauthenticated GET ?mine=1 -> 401
    const unauthMine = createMockRes();
    await shopHandler({ method: 'GET', headers: {}, query: { mine: '1' } } as any, unauthMine);
    expect(unauthMine.statusCode).toBe(401);

    // Member GET (all orders) -> 403
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-mem', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementationOnce(() => ({
      select: () => ({
        or: () => ({
          limit: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      }),
    }));
    const memAll = createMockRes();
    await shopHandler({ method: 'GET', headers: { authorization: 'Bearer tok' }, query: {} } as any, memAll);
    expect(memAll.statusCode).toBe(403);

    // POST when shop is closed -> 403 SHOP_CLOSED
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-stu', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementationOnce((table: string) => {
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { is_shop_open: false }, error: null }),
            }),
          }),
        };
      }
      return {};
    });
    const closedPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-stu' },
        query: {},
        body: { fullName: 'Test Student', regNumber: '24BCE10303', itemIds: ['aws-desk-mat'] },
      } as any,
      closedPost
    );
    expect(closedPost.statusCode).toBe(403);
    expect(closedPost.body.error).toContain('SHOP_CLOSED');

    // Super admin PATCH with non-UUID id -> 400
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-adm2', email: 'neelpandeyofficial@gmail.com', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementationOnce(() => ({
      select: () => ({
        or: () => ({
          limit: () => ({
            maybeSingle: async () => ({
              data: {
                id: 'r-adm',
                user_id: 'u-adm2',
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
    }));
    const badPatch = createMockRes();
    await shopHandler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer tok-adm' },
        query: {},
        body: { id: 'not-a-uuid', status: 'confirmed' },
      } as any,
      badPatch
    );
    expect(badPatch.statusCode).toBe(400);

    // POST with mixed valid + removed tote bag -> 400
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-stu2', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementationOnce((table: string) => {
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { is_shop_open: true }, error: null }),
            }),
          }),
        };
      }
      return {};
    });
    const badItemPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-stu2' },
        query: {},
        body: {
          fullName: 'Test Student',
          regNumber: '24BCE10303',
          items: [
            { itemId: 'aws-pen', quantity: 1 },
            { itemId: 'aws-tote-bag', quantity: 1 },
          ],
          transactionRef: 'UTR123456789',
          paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
        },
      } as any,
      badItemPost
    );
    expect(badItemPost.statusCode).toBe(400);
    expect(badItemPost.body.error).toContain('aws-tote-bag');

    // POST exceeding MAX_TOTAL_ORDER_QTY (50) -> 400
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-stu3', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementationOnce((table: string) => {
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { is_shop_open: true }, error: null }),
            }),
          }),
        };
      }
      return {};
    });
    const tooManyPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-stu3' },
        query: {},
        body: {
          fullName: 'Test Student',
          regNumber: '24BCE10303',
          items: [
            { itemId: 'aws-builder-combo', quantity: 10 },
            { itemId: 'aws-desk-mat', quantity: 10 },
            { itemId: 'aws-keychain', quantity: 10 },
            { itemId: 'aws-keychain-old', quantity: 10 },
            { itemId: 'aws-event-notepad', quantity: 10 },
            { itemId: 'aws-pen', quantity: 1 },
          ],
          transactionRef: 'UTR123456790',
          paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
        },
      } as any,
      tooManyPost
    );
    expect(tooManyPost.statusCode).toBe(400);
    expect(tooManyPost.body.error).toContain('50');

    // POST with tampered client totalInr: 1 -> server ignores and inserts total_inr: 469
    let insertedPayload: Record<string, any> | null = null;
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-stu4', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { is_shop_open: true }, error: null }),
            }),
          }),
        };
      }
      if (table === 'shop_orders') {
        return {
          select: () => ({
            eq: () => ({
              neq: () => ({
                limit: () => ({
                  maybeSingle: async () => ({ data: null, error: null }),
                }),
              }),
            }),
            neq: async () => ({ data: [], error: null }),
          }),
          insert: (payload: Record<string, any>) => {
            insertedPayload = payload;
            return {
              select: () => ({
                single: async () => ({
                  data: {
                    id: '11111111-1111-4111-8111-111111111999',
                    ...payload,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  },
                  error: null,
                }),
              }),
            };
          },
        };
      }
      return {};
    });
    const okPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-stu4' },
        query: {},
        body: {
          fullName: 'Valid Buyer',
          regNumber: '24BCE10303',
          totalInr: 1,
          unitPriceInr: 1,
          items: [
            { itemId: 'aws-builder-combo', quantity: 1 },
            { itemId: 'aws-pen', quantity: 2 },
            { itemId: 'aws-keychain', quantity: 1 },
          ],
          transactionRef: 'UTR999888777',
          paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
        },
      } as any,
      okPost
    );
    expect(okPost.statusCode).toBe(201);
    expect(insertedPayload).not.toBeNull();
    expect(insertedPayload!.total_inr).toBe(469);
    expect(insertedPayload!.quantity).toBe(4);
    expect(insertedPayload!.items).toHaveLength(3);
    expect(okPost.body.order.totalInr).toBe(469);
    expect(okPost.body.availability['aws-builder-combo']).toEqual({
      sold: 1,
      limit: 5,
      remaining: 4,
      soldOut: false,
    });

    // Public GET /api/shop?availability=1 returns aggregate counts with no PII
    mockFrom.mockImplementationOnce((table: string) => {
      if (table === 'shop_orders') {
        return {
          select: () => ({
            neq: async () => ({
              data: [
                {
                  status: 'confirmed',
                  items: [{ itemId: 'aws-builder-combo', quantity: 5 }],
                  item_id: 'aws-builder-combo',
                  quantity: 5,
                },
              ],
              error: null,
            }),
          }),
        };
      }
      return {};
    });
    const availRes = createMockRes();
    await shopHandler(
      { method: 'GET', headers: {}, query: { availability: '1' } } as any,
      availRes
    );
    expect(availRes.statusCode).toBe(200);
    expect(availRes.body.availability['aws-builder-combo'].soldOut).toBe(true);
    expect(availRes.body.orders).toBeUndefined();

    // POST for sold-out combo -> 409 SOLD_OUT
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-stu5', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { is_shop_open: true }, error: null }),
            }),
          }),
        };
      }
      if (table === 'shop_orders') {
        return {
          select: () => ({
            eq: () => ({
              neq: () => ({
                limit: () => ({
                  maybeSingle: async () => ({ data: null, error: null }),
                }),
              }),
            }),
            neq: async () => ({
              data: [
                {
                  status: 'pending',
                  items: [{ itemId: 'aws-builder-combo', quantity: 5 }],
                  item_id: 'aws-builder-combo',
                  quantity: 5,
                },
              ],
              error: null,
            }),
          }),
        };
      }
      return {};
    });
    const soldOutPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-stu5' },
        query: {},
        body: {
          fullName: 'Late Buyer',
          regNumber: '24BCE10305',
          items: [{ itemId: 'aws-builder-combo', quantity: 1 }],
          transactionRef: 'UTR111222333',
          paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
        },
      } as any,
      soldOutPost
    );
    expect(soldOutPost.statusCode).toBe(409);
    expect(soldOutPost.body.error).toContain('SOLD_OUT');

    // POST with whitespace-padded short UTR -> 400
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-stu6', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementationOnce((table: string) => {
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { is_shop_open: true }, error: null }),
            }),
          }),
        };
      }
      return {};
    });
    const badUtrPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-stu6' },
        query: {},
        body: {
          fullName: 'Short UTR Buyer',
          regNumber: '24BCE10306',
          items: [{ itemId: 'aws-pen', quantity: 1 }],
          transactionRef: 'A  B C',
          paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
        },
      } as any,
      badUtrPost
    );
    expect(badUtrPost.statusCode).toBe(400);
    expect(badUtrPost.body.error).toContain('UTR');

    // POST with duplicate active UTR -> 409
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-stu7', email: 'student@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { is_shop_open: true }, error: null }),
            }),
          }),
        };
      }
      if (table === 'shop_orders') {
        return {
          select: () => ({
            eq: () => ({
              neq: () => ({
                limit: () => ({
                  maybeSingle: async () => ({ data: { id: 'existing-utr-row' }, error: null }),
                }),
              }),
            }),
          }),
        };
      }
      return {};
    });
    const dupUtrPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-stu7' },
        query: {},
        body: {
          fullName: 'Dup UTR Buyer',
          regNumber: '24BCE10307',
          items: [{ itemId: 'aws-pen', quantity: 1 }],
          transactionRef: 'UTR999888777',
          paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
        },
      } as any,
      dupUtrPost
    );
    expect(dupUtrPost.statusCode).toBe(409);
    expect(dupUtrPost.body.error).toContain('already been submitted');

    // POST with non-VIT Bhopal email -> 403
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-ext', email: 'outsider@gmail.com', user_metadata: {} } },
      error: null,
    });
    const extPost = createMockRes();
    await shopHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer tok-ext' },
        query: {},
        body: {
          fullName: 'External User',
          regNumber: '24BCE10308',
          items: [{ itemId: 'aws-pen', quantity: 1 }],
          transactionRef: 'UTR555666777',
          paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
        },
      } as any,
      extPost
    );
    expect(extPost.statusCode).toBe(403);

    // PATCH restoring a cancelled combo order when 5 combos are already sold -> 409
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-adm3', email: 'neelpandeyofficial@gmail.com', user_metadata: {} } },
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
                    user_id: 'u-adm3',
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
      if (table === 'shop_orders') {
        return {
          select: (cols: string) =>
            cols.includes('id, status, items, item_id, quantity')
              ? {
                  eq: () => ({
                    maybeSingle: async () => ({
                      data: {
                        id: '11111111-1111-4111-8111-111111111888',
                        status: 'cancelled',
                        items: [{ itemId: 'aws-builder-combo', quantity: 1 }],
                        item_id: 'aws-builder-combo',
                        quantity: 1,
                      },
                      error: null,
                    }),
                  }),
                  neq: () => ({
                    neq: async () => ({
                      data: [
                        {
                          id: '11111111-1111-4111-8111-111111111777',
                          status: 'confirmed',
                          items: [{ itemId: 'aws-builder-combo', quantity: 5 }],
                          item_id: 'aws-builder-combo',
                          quantity: 5,
                        },
                      ],
                      error: null,
                    }),
                  }),
                }
              : {},
        };
      }
      return {};
    });
    const restoreRes = createMockRes();
    await shopHandler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer tok-adm3' },
        query: {},
        body: { id: '11111111-1111-4111-8111-111111111888', status: 'confirmed' },
      } as any,
      restoreRes
    );
    expect(restoreRes.statusCode).toBe(409);
    expect(restoreRes.body.error).toContain('SOLD_OUT');
  });
});
