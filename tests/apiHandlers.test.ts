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
import registrationsHandler from '../api/registrations';
import settingsHandler from '../api/settings';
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

  it('enforces @vitbhopal.ac.in Supabase auth, prevents registration data leaks, and allows admin verify', async () => {
    // 1. Unauthenticated POST /api/registrations -> 401
    const unauthPost = createMockRes();
    await registrationsHandler(
      { method: 'POST', headers: {}, query: {}, body: {} } as any,
      unauthPost
    );
    expect(unauthPost.statusCode).toBe(401);

    // 2. Non-@vitbhopal.ac.in user POST -> 403
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-gmail', email: 'outsider@gmail.com', user_metadata: {} } },
      error: null,
    });
    const nonVitRes = createMockRes();
    await registrationsHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer gmail_tok' },
        query: {},
        body: {
          eventId: '11111111-1111-4111-8111-111111111101',
          email: 'outsider@gmail.com',
        },
      } as any,
      nonVitRes
    );
    expect(nonVitRes.statusCode).toBe(403);
    expect(nonVitRes.body.error).toContain('@vitbhopal.ac.in');

    // 3. Unauthenticated GET ?email=... -> 401 (no PII data leak)
    const leakRes = createMockRes();
    await registrationsHandler(
      { method: 'GET', headers: {}, query: { email: 'paid.tester@vitbhopal.ac.in' } } as any,
      leakRes
    );
    expect(leakRes.statusCode).toBe(401);

    // 4. Unauthenticated GET ?code=... -> returns masked verification only (no email/phone/proof)
    mockFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: 'reg-uuid-1',
              registration_code: 'AWSSBG-COMM-IND-ABCDEF',
              event_title: 'AWS Student Community Day',
              pass_type: 'paid',
              pass_label: 'Premium Pass',
              registration_mode: 'individual',
              registration_status: 'on_hold',
              payment_status: 'pending',
              full_name: 'Paid Tester',
              reg_number: '24BCE10303',
              email: 'paid.tester@vitbhopal.ac.in',
              phone: '9876543210',
              payment_proof_url: 'https://res.cloudinary.com/ozobucet/image/upload/v1/secret.png',
              checked_in: false,
              confirmed_at: null,
              created_at: new Date().toISOString(),
            },
            error: null,
          }),
        }),
      }),
    });
    const publicVerifyRes = createMockRes();
    await registrationsHandler(
      { method: 'GET', headers: {}, query: { code: 'AWSSBG-COMM-IND-ABCDEF' } } as any,
      publicVerifyRes
    );
    expect(publicVerifyRes.statusCode).toBe(200);
    expect(publicVerifyRes.body.verification.maskedName).toBe('Pa** Te****');
    expect(publicVerifyRes.body.registration).toBeUndefined();

    // 5. Authenticated @vitbhopal.ac.in student submitting paid pass without Cloudinary proof -> 400
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-vitb', email: 'paid.tester@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    const missingProofRes = createMockRes();
    await registrationsHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer vitb_tok' },
        query: {},
        body: {
          eventId: '11111111-1111-4111-8111-111111111101',
          registrationMode: 'individual',
          passType: 'paid',
          fullName: 'Paid Tester',
          regNumber: '24BCE10303',
          email: 'paid.tester@vitbhopal.ac.in',
          phone: '9876543210',
          branch: 'CSE',
          yearSemester: '2nd',
          department: 'SCSE',
          residenceType: 'Hosteller',
          paymentProofUrl: 'https://not-cloudinary.invalid/shot.png',
        },
      } as any,
      missingProofRes
    );
    expect(missingProofRes.statusCode).toBe(400);
    expect(missingProofRes.body.error).toContain('Cloudinary');

    // Now test super_admin verify via PATCH /api/registrations
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'admin-uid', email: 'neelpandeyofficial@gmail.com' } },
      error: null,
    });
    mockRpc.mockResolvedValue({
      data: {
        removed: false,
        registration: {
          id: 'reg-uuid-1',
          event_id: '11111111-1111-4111-8111-111111111101',
          registration_code: 'AWSSBG-COMM-IND-ABCDEF',
          registration_mode: 'individual',
          pass_type: 'paid',
          pass_label: 'Premium Pass (₹179)',
          team_name: null,
          team_size: 1,
          full_name: 'Paid Tester',
          reg_number: '24BCE10303',
          email: 'paid.tester@vitbhopal.ac.in',
          phone: '9876543210',
          branch: 'CSE',
          year_semester: '2nd',
          department: 'SCSE',
          residence_type: 'Hosteller',
          teammates: [],
          registration_status: 'confirmed',
          payment_status: 'paid',
          payment_proof_url: 'https://res.cloudinary.com/ozobucet/image/upload/v1/sample.png',
          payment_proof_public_id: 'sample',
          transaction_ref: 'UTR123',
          amount_paid: 179,
          checked_in: false,
          checked_in_at: null,
          checked_in_by: null,
          admin_notes: 'Verified receipt',
          version: 2,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'user_roles') {
        const roleRow = {
          id: 'r1',
          user_id: 'admin-uid',
          email: 'neelpandeyofficial@gmail.com',
          full_name: 'Neel Pandey',
          role: 'super_admin',
          lead_domain: 'None',
          title: 'Organizer',
          is_active: true,
        };
        return {
          select: () => ({
            or: () => ({
              limit: () => ({
                maybeSingle: async () => ({ data: roleRow, error: null }),
              }),
            }),
            eq: () => ({
              maybeSingle: async () => ({ data: roleRow, error: null }),
            }),
          }),
        };
      }
      return {
        insert: async () => ({ error: null }),
      };
    });

    const verifyRes = createMockRes();
    await registrationsHandler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer valid-admin-jwt' },
        query: {},
        body: {
          id: 'reg-uuid-1',
          action: 'verify',
          adminNotes: 'Verified receipt',
        },
      } as any,
      verifyRes
    );
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.ok).toBe(true);
    expect(verifyRes.body.registration.registrationStatus).toBe('confirmed');
    expect(mockRpc).toHaveBeenCalledWith(
      'rpc_admin_manage_registration',
      expect.objectContaining({
        p_registration_id: 'reg-uuid-1',
        p_action: 'verify',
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

  it('strictly rejects registration requests once 330 seats are filled (409)', async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-vitb-331', email: 'student331@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === 'events') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: '11111111-1111-4111-8111-111111111101',
                  slug: 'aws-student-community-day-2026',
                  category: 'Community Day',
                  max_capacity: 330,
                  current_registrations: 330,
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'system_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { organization_short: 'AWSSBG' }, error: null }),
            }),
          }),
        };
      }
      if (table === 'registrations') {
        return {
          select: () => ({
            eq: () => ({
              in: async () => ({ count: 330, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const fullRes = createMockRes();
    await registrationsHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer vitb_tok' },
        query: {},
        body: {
          eventId: '11111111-1111-4111-8111-111111111101',
          registrationMode: 'individual',
          passType: 'free',
          fullName: 'Student 331',
          regNumber: '24BCE10331',
          email: 'student331@vitbhopal.ac.in',
          phone: '9876543210',
          residenceType: 'Hosteller',
        },
      } as any,
      fullRes
    );
    expect(fullRes.statusCode).toBe(409);
    expect(fullRes.body.error).toContain('330');

    // Rejects paid pass registration without UTR (400)
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'u-vitb-utr', email: 'utr.tester@vitbhopal.ac.in', user_metadata: {} } },
      error: null,
    });
    const missingUtrRes = createMockRes();
    await registrationsHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer vitb_tok' },
        query: {},
        body: {
          eventId: '11111111-1111-4111-8111-111111111101',
          registrationMode: 'individual',
          passType: 'paid',
          fullName: 'UTR Tester',
          regNumber: '24BCE10304',
          email: 'utr.tester@vitbhopal.ac.in',
          phone: '9876543210',
          residenceType: 'Hosteller',
          paymentProofUrl: 'https://res.cloudinary.com/ozobucet/image/upload/v1/sample.png',
          transactionRef: '',
        },
      } as any,
      missingUtrRes
    );
    expect(missingUtrRes.statusCode).toBe(400);
    expect(missingUtrRes.body.error).toContain('UTR');

    // Surfaces 429 cleanly if Supabase Auth user lookup hits rate limit
    mockGetUser.mockResolvedValueOnce({
      data: { user: null },
      error: { status: 429, message: 'Request rate limit reached' },
    });
    const authRateLimitRes = createMockRes();
    await registrationsHandler(
      { method: 'GET', headers: { authorization: 'Bearer vitb_tok' }, query: { mine: '1' } } as any,
      authRateLimitRes
    );
    expect(authRateLimitRes.statusCode).toBe(429);
    expect(authRateLimitRes.body.error).toContain('temporarily busy');
  });
});
