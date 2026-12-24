import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import {
  canRoleTransitionApplication,
  generateRegistrationCode,
  isSafeHttpUrl,
  isValidCloudinaryProofUrl,
  isVitBhopalEmail,
  maskName,
  maskRegNumber,
  normalizeAnnouncementCopy,
  normalizeEventPassPricing,
  normalizeRecruitmentDomainCopy,
  replaceLegacyCommunityDayCopy,
  resolvePremiumPassPrice,
  validateApplicationSubmission,
  validateEventForPublish,
  validateFinanceTransactionInput,
  validateParticipant,
  validateRoleAssignmentInput,
  validateSponsorInquiry,
} from '../src/shared/validators';
import { COMMUNITY_DAY_EVENT_ID, SEEDED_SUPER_ADMIN_EMAILS } from '../src/shared/types';
import {
  COMBO_COMPONENT_IDS,
  MAX_QTY_PER_ITEM,
  SHOP_ITEMS,
  calculateShopAvailability,
  calculateShopOrder,
  findStockLimitViolation,
  formatInr,
  getMaxAllowedQtyForItem,
} from '../src/shared/shopCatalog';
import { verifyHs256Jwt } from '../api/_lib/auth';
import {
  extractAuthErrorFromLocation,
  formatAuthErrorMessage,
  hasAuthCallbackParams,
  isRateLimitAuthError,
  sanitizeRedirectPath,
} from '../src/lib/apiClient';

describe('Admin Seed & RBAC Validators', () => {
  it('includes all 4 requested super_admin emails', () => {
    expect(SEEDED_SUPER_ADMIN_EMAILS).toEqual([
      'neelpandeyofficial@gmail.com',
      'neel.24bce10303@vitbhopal.ac.in',
      'arsh.24bce10568@vitbhopal.ac.in',
      'ayushman.24bce10404@vitbhopal.ac.in',
    ]);
  });

  it('enforces anti-self-escalation by email and uid', () => {
    const byEmail = validateRoleAssignmentInput({
      callerEmail: 'neelpandeyofficial@gmail.com',
      callerUid: 'uid-1',
      targetEmail: 'NEELPANDEYOFFICIAL@GMAIL.COM',
      targetUid: 'uid-other',
      role: 'member',
      leadDomain: 'None',
    });
    expect(byEmail.ok).toBe(false);

    const byUid = validateRoleAssignmentInput({
      callerEmail: 'neelpandeyofficial@gmail.com',
      callerUid: 'uid-1',
      targetEmail: 'other@vitbhopal.ac.in',
      targetUid: 'uid-1',
      role: 'super_admin',
      leadDomain: 'None',
    });
    expect(byUid.ok).toBe(false);
  });

  it('forces leadDomain to None for non-team_lead roles and requires valid domain for team_lead', () => {
    const leadErr = validateRoleAssignmentInput({
      callerEmail: 'neelpandeyofficial@gmail.com',
      callerUid: 'uid-1',
      targetEmail: 'lead@vitbhopal.ac.in',
      targetUid: 'uid-2',
      role: 'team_lead',
      leadDomain: 'None',
    });
    expect(leadErr.ok).toBe(false);

    const facultyOk = validateRoleAssignmentInput({
      callerEmail: 'neelpandeyofficial@gmail.com',
      callerUid: 'uid-1',
      targetEmail: 'faculty@vitbhopal.ac.in',
      targetUid: 'uid-3',
      role: 'faculty_coordinator',
      leadDomain: 'Technical',
    });
    expect(facultyOk.ok).toBe(true);
    if (facultyOk.ok) expect(facultyOk.leadDomain).toBe('None');
  });
});

describe('Event & Registration Validators', () => {
  it('validates event publish invariants', () => {
    const futureStart = new Date(Date.now() + 86400000 * 5).toISOString();
    const futureEnd = new Date(Date.now() + 86400000 * 5 + 3600000).toISOString();
    const deadline = new Date(Date.now() + 86400000 * 4).toISOString();

    const ok = validateEventForPublish({
      title: 'AWS Cloud Workshop',
      category: 'Workshop',
      domainScope: 'Technical',
      description: 'Learn serverless architectures and cloud fundamentals in depth.',
      longBio:
        'Join AWS Student Builder Group VIT Bhopal for a hands-on workshop covering Lambda, API Gateway, DynamoDB, and production security.',
      venue: 'AB-1 Auditorium',
      timeDisplay: '10:00 AM IST',
      startDate: futureStart,
      endDate: futureEnd,
      registrationDeadline: deadline,
      registrationFee: 0,
      maxCapacity: 100,
    });
    expect(ok.ok).toBe(true);

    const badDate = validateEventForPublish({
      title: 'AWS Cloud Workshop',
      category: 'Workshop',
      domainScope: 'Technical',
      description: 'Learn serverless architectures and cloud fundamentals in depth.',
      longBio:
        'Join AWS Student Builder Group VIT Bhopal for a hands-on workshop covering Lambda, API Gateway, DynamoDB, and production security.',
      venue: 'AB-1 Auditorium',
      timeDisplay: '10:00 AM IST',
      startDate: futureStart,
      endDate: futureEnd,
      registrationDeadline: futureEnd, // deadline after startDate!
      registrationFee: 0,
      maxCapacity: 100,
    });
    expect(badDate.ok).toBe(false);
  });

  it('generates formatted registration codes', () => {
    const code = generateRegistrationCode('AWSSBG', 'Workshop', 'team');
    expect(code).toMatch(/^AWSSBG-WORK-TEAM-[0-9A-F]{6}$/);
  });
});

describe('Cloudinary Payment Proof & JWT Verification', () => {
  it('accepts valid HTTPS Cloudinary upload URLs and rejects invalid or local URLs', () => {
    expect(
      isValidCloudinaryProofUrl(
        'https://res.cloudinary.com/ozobucet/image/upload/v1733180000/aws_scd_proof.png'
      )
    ).toBe(true);
    expect(isValidCloudinaryProofUrl('http://res.cloudinary.com/ozobucet/image/upload/a.png')).toBe(
      false
    );
    expect(isValidCloudinaryProofUrl('https://evil.example.com/fake.png')).toBe(false);
    expect(isValidCloudinaryProofUrl('data:image/png;base64,abc')).toBe(false);
    expect(isValidCloudinaryProofUrl('')).toBe(false);
  });

  it('verifies HS256 JWTs and rejects expired or tampered tokens', () => {
    const secret = 'jwt_secret_key_for_test';
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const validPayload = Buffer.from(
      JSON.stringify({ sub: 'user-1', exp: Math.floor(Date.now() / 1000) + 3600 })
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', secret)
      .update(`${header}.${validPayload}`)
      .digest('base64url');

    expect(verifyHs256Jwt(`${header}.${validPayload}.${sig}`, secret)?.sub).toBe('user-1');
    expect(verifyHs256Jwt(`${header}.${validPayload}.tampered`, secret)).toBeNull();
  });
});

describe('Recruitment, Finance & Sponsor Validators', () => {
  it('explicitly rejects applicant payloads containing evaluation fields', () => {
    const res = validateApplicationSubmission({
      fullName: 'Test Student',
      regNumber: '24BCE10001',
      email: 'student@vitbhopal.ac.in',
      primaryTeam: 'Technical',
      statementOfPurpose: 'I want to build scalable cloud infrastructure with AWS.',
      evaluationScore: 99,
    });
    expect(res.ok).toBe(false);
  });

  it('restricts team_lead status transitions to applied/shortlisted/interview', () => {
    expect(canRoleTransitionApplication('team_lead', 'shortlisted')).toBe(true);
    expect(canRoleTransitionApplication('team_lead', 'interview')).toBe(true);
    expect(canRoleTransitionApplication('team_lead', 'selected')).toBe(false);
    expect(canRoleTransitionApplication('team_lead', 'rejected')).toBe(false);
    expect(canRoleTransitionApplication('super_admin', 'selected')).toBe(true);
  });

  it('validates positive finance amounts & valid categories', () => {
    expect(
      validateFinanceTransactionInput({
        type: 'income',
        amount: -50,
        category: 'Sponsorship',
        paymentMode: 'UPI',
        transactionDate: '2026-12-01',
        description: 'Invalid negative',
      })
    ).not.toBeNull();

    expect(
      validateSponsorInquiry({
        organizationName: 'CloudCorp',
        contactName: 'Alex',
        email: 'alex@cloudcorp.io',
        tier: 'Title Sponsor',
        message: 'We would love to sponsor AWS Student Community Day.',
      })
    ).toBeNull();
  });

  it('enforces @vitbhopal.ac.in emails, safe HTTPS URLs, and PII masking', () => {
    expect(isVitBhopalEmail('neel.24bce10303@vitbhopal.ac.in')).toBe(true);
    expect(isVitBhopalEmail('user@gmail.com')).toBe(false);
    expect(isVitBhopalEmail('spoof@vitbhopal.ac.in.evil.com')).toBe(false);

    expect(isSafeHttpUrl('https://res.cloudinary.com/demo/image/upload/test.png')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);

    expect(maskName('Akash Kharabe')).toBe('Ak*** Kh****');
    expect(maskRegNumber('24BCE10303')).toBe('24BCE*****');

    const nonVitErr = validateParticipant(
      {
        fullName: 'Outside User',
        regNumber: '24BCE10001',
        email: 'outside@gmail.com',
        phone: '9876543210',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      },
      'Participant',
      { requireVitBhopal: true }
    );
    expect(nonVitErr).toContain('@vitbhopal.ac.in');
  });

  it('normalizes legacy 200 Community Day pricing to 179 while keeping custom fees', () => {
    const normalized = normalizeEventPassPricing({
      id: COMMUNITY_DAY_EVENT_ID,
      slug: 'aws-student-community-day-2026',
      title: 'AWS Student Community Day',
      tagline: 'Flagship Campus Student Summit — Free Pass & Premium Pass (INR 200)',
      category: 'Community Day',
      status: 'published',
      domainScope: 'Technical',
      startDate: '2026-12-24T10:00:00+05:30',
      endDate: '2026-12-24T17:00:00+05:30',
      timeDisplay: '10:00 AM - 5:00 PM IST',
      venue: 'Auditorium AB-1',
      mode: 'In-Person',
      speaker: 'AWS Advocates',
      speakersList: [],
      highlights: ['Free Pass & Premium Pass (₹200 — Swag Kit)'],
      description: 'Desc',
      longBio: 'Long Bio',
      maxCapacity: 250,
      currentRegistrations: 0,
      registrationDeadline: '2026-12-23T23:59:59+05:30',
      isRegistrationOpen: true,
      externalRegistrationUrl: null,
      registrationFee: 200,
      posterUrl: null,
      createdByUid: null,
      createdByEmail: 'neelpandeyofficial@gmail.com',
      createdByName: 'Neel',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      publishedAt: '2026-12-01T00:00:00Z',
      archivedAt: null,
      version: 1,
    });

    expect(normalized.registrationFee).toBe(249);
    expect(normalized.tagline).toContain('INR 249');
    expect(normalized.highlights[0]).toContain('₹249');
    expect(resolvePremiumPassPrice({ id: COMMUNITY_DAY_EVENT_ID, registrationFee: 200 })).toBe(249);
    expect(resolvePremiumPassPrice({ id: COMMUNITY_DAY_EVENT_ID, registrationFee: 249 })).toBe(249);
  });

  it('normalizes legacy AWS Cloud Community Day copy across events, announcements, and recruitment', () => {
    expect(replaceLegacyCommunityDayCopy('Join AWS Cloud Community Day 2026')).toBe(
      'Join AWS Student Community Day 2026'
    );
    expect(replaceLegacyCommunityDayCopy('aws cloud community day')).toBe('AWS Student Community Day');

    const normalizedEvent = normalizeEventPassPricing({
      id: COMMUNITY_DAY_EVENT_ID,
      slug: 'aws-student-community-day-2026',
      title: 'AWS Cloud Community Day',
      tagline: 'AWS Cloud Community Day — INR 200',
      category: 'Community Day',
      status: 'published',
      domainScope: 'Technical',
      startDate: '2026-12-24T10:00:00+05:30',
      endDate: '2026-12-24T17:00:00+05:30',
      timeDisplay: '10:00 AM - 5:00 PM IST',
      venue: 'Auditorium AB-1',
      mode: 'In-Person',
      speaker: 'AWS Advocates',
      speakersList: [],
      highlights: ['AWS Cloud Community Day Pass (₹200)'],
      description: 'Welcome to AWS Cloud Community Day',
      longBio: 'About AWS Cloud Community Day at VIT Bhopal',
      maxCapacity: 250,
      currentRegistrations: 0,
      registrationDeadline: '2026-12-23T23:59:59+05:30',
      isRegistrationOpen: true,
      externalRegistrationUrl: null,
      registrationFee: 200,
      posterUrl: null,
      createdByUid: null,
      createdByEmail: 'neelpandeyofficial@gmail.com',
      createdByName: 'Neel',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      publishedAt: '2026-12-01T00:00:00Z',
      archivedAt: null,
      version: 1,
    });
    expect(normalizedEvent.title).toBe('AWS Student Community Day');
    expect(normalizedEvent.tagline).toBe('AWS Student Community Day — INR 249');
    expect(normalizedEvent.highlights[0]).toBe('AWS Student Community Day Pass (₹249)');
    expect(normalizedEvent.description).toBe('Welcome to AWS Student Community Day');
    expect(normalizedEvent.longBio).toBe('About AWS Student Community Day at VIT Bhopal');

    const normalizedAnn = normalizeAnnouncementCopy({
      id: 'ann-1',
      title: 'AWS Cloud Community Day Registrations Open',
      body: 'Register for aws cloud community day now',
      badge: 'LIVE',
      ctaLabel: 'Register',
      ctaTarget: 'community-day',
      isActive: true,
      priority: 10,
      expiresAt: null,
      createdByEmail: 'neel@vitbhopal.ac.in',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    });
    expect(normalizedAnn.title).toBe('AWS Student Community Day Registrations Open');
    expect(normalizedAnn.body).toBe('Register for AWS Student Community Day now');

    const normalizedDomain = normalizeRecruitmentDomainCopy({
      id: 'Management & PR',
      name: 'Management & PR',
      tagline: 'Operations & Community',
      description: 'Manage AWS Cloud Community Day outreach',
      requiredSkills: [],
      isOpen: true,
      questions: [
        {
          id: 'pr_scenario',
          label: 'Pitch a startup to sponsor an AWS Cloud Community Day?',
          type: 'textarea',
          required: true,
        },
      ],
      sortOrder: 5,
      updatedAt: '2026-12-01T00:00:00Z',
    });
    expect(normalizedDomain.description).toBe('Manage AWS Student Community Day outreach');
    expect(normalizedDomain.questions[0].label).toBe(
      'Pitch a startup to sponsor an AWS Student Community Day?'
    );
  });
});

describe('Auth Redirect & Rate-Limit Helpers', () => {
  it('strips hashes and queries from redirect paths and blocks protocol-relative URLs', () => {
    expect(sanitizeRedirectPath('/community-day#book-ticket')).toBe('/community-day');
    expect(sanitizeRedirectPath('/admin?tab=events#top')).toBe('/admin');
    expect(sanitizeRedirectPath('https://evil.example.com/phish', '/community-day')).toBe(
      '/community-day'
    );
    expect(sanitizeRedirectPath('//evil.example.com', '/community-day')).toBe('/community-day');
  });

  it('detects Supabase auth callback params and extracts errors across search and double-hashed fragments', () => {
    expect(hasAuthCallbackParams({ search: '', hash: '#access_token=abc&refresh_token=xyz' })).toBe(
      true
    );
    expect(hasAuthCallbackParams({ search: '?code=pkce_123', hash: '' })).toBe(true);
    expect(hasAuthCallbackParams({ search: '', hash: '#book-ticket' })).toBe(false);

    const errMsg = extractAuthErrorFromLocation({
      search: '',
      hash: '#book-ticket#error=access_denied&error_description=User+denied+access',
    });
    expect(errMsg).toContain('Google sign-in was cancelled');
  });

  it('translates Request rate limit reached into actionable Google sign-in guidance', () => {
    const err = { status: 429, message: 'Request rate limit reached' };
    expect(isRateLimitAuthError(err)).toBe(true);
    expect(formatAuthErrorMessage(err)).toContain('Continue with VIT Bhopal Google');
  });

  it('validates shop catalog prices, combo savings, invalid IDs, and quantity edge cases', () => {
    expect(SHOP_ITEMS.some((i) => i.id === 'aws-tote-bag')).toBe(false);
    expect(SHOP_ITEMS.some((i) => i.id === 'aws-mouse-pad')).toBe(false);

    const priceById = Object.fromEntries(SHOP_ITEMS.map((i) => [i.id, i.priceInr]));
    expect(priceById['aws-pen']).toBe(20);
    expect(priceById['aws-keychain']).toBe(50);
    expect(priceById['aws-keychain-old']).toBe(25);
    expect(priceById['aws-event-notepad']).toBe(25);
    expect(priceById['aws-paper-bag']).toBe(25);
    expect(priceById['aws-desk-mat']).toBe(300);
    expect(priceById['aws-builder-combo']).toBe(399);

    // Individual sum of combo components (desk mat 300 + pen 20 + new keychain 50 + notepad 25 + paper bag 25) is 420, combo is 399 (saves 21)
    expect(COMBO_COMPONENT_IDS).toContain('aws-keychain');
    expect(COMBO_COMPONENT_IDS).not.toContain('aws-keychain-old');
    const individualCalc = calculateShopOrder(
      COMBO_COMPONENT_IDS.map((itemId) => ({ itemId, quantity: 1 }))
    );
    expect(individualCalc.totalInr).toBe(420);
    expect(individualCalc.invalidItemIds).toEqual([]);

    const comboCalc = calculateShopOrder([{ itemId: 'aws-builder-combo', quantity: 1 }]);
    expect(comboCalc.totalInr).toBe(399);
    expect(individualCalc.totalInr - comboCalc.totalInr).toBe(21);

    // Duplicate entries merge & cap at MAX_QTY_PER_ITEM; zero/negative/NaN skipped
    const edgeCalc = calculateShopOrder([
      { itemId: 'aws-pen', quantity: 6 },
      { itemId: 'aws-pen', quantity: 8 },
      { itemId: 'aws-paper-bag', quantity: 0 },
      { itemId: 'aws-event-notepad', quantity: -3 },
      { itemId: 'aws-desk-mat', quantity: 1.9 },
      { itemId: 'aws-tote-bag', quantity: 1 },
    ]);
    expect(edgeCalc.invalidItemIds).toEqual(['aws-tote-bag']);
    expect(edgeCalc.lines).toEqual([
      { itemId: 'aws-pen', itemName: 'AWS Pen', quantity: MAX_QTY_PER_ITEM, unitPriceInr: 20, lineTotalInr: 200 },
      { itemId: 'aws-desk-mat', itemName: 'AWS Desk Mat', quantity: 1, unitPriceInr: 300, lineTotalInr: 300 },
    ]);
    expect(edgeCalc.totalQuantity).toBe(11);
    expect(edgeCalc.totalInr).toBe(500);
    expect(formatInr(edgeCalc.totalInr)).toBe('₹500');
  });

  it('enforces per-item stock limits (combo 5, desk mat 10, new keychain 10) while leaving others unlimited', () => {
    const orders = [
      {
        status: 'pending',
        items: [
          { itemId: 'aws-builder-combo', quantity: 3 },
          { itemId: 'aws-desk-mat', quantity: 7 },
          { itemId: 'aws-keychain', quantity: 10 },
          { itemId: 'aws-pen', quantity: 25 },
        ],
      },
      {
        // Legacy single-item format
        status: 'confirmed',
        items: [],
        item_id: 'aws-builder-combo',
        quantity: 2,
      },
      {
        // Cancelled orders must NOT count against limits
        status: 'cancelled',
        items: [
          { itemId: 'aws-builder-combo', quantity: 4 },
          { itemId: 'aws-desk-mat', quantity: 5 },
          { itemId: 'aws-keychain', quantity: 5 },
        ],
      },
    ];

    const avail = calculateShopAvailability(orders);
    expect(avail['aws-builder-combo']).toEqual({ sold: 5, limit: 5, remaining: 0, soldOut: true });
    expect(avail['aws-desk-mat']).toEqual({ sold: 7, limit: 10, remaining: 3, soldOut: false });
    expect(avail['aws-keychain']).toEqual({ sold: 10, limit: 10, remaining: 0, soldOut: true });
    expect(avail['aws-pen']).toEqual({ sold: 25, limit: null, remaining: null, soldOut: false });
    expect(avail['aws-keychain-old']).toEqual({ sold: 0, limit: 0, remaining: 0, soldOut: true });

    expect(getMaxAllowedQtyForItem('aws-builder-combo', avail)).toBe(0);
    expect(getMaxAllowedQtyForItem('aws-desk-mat', avail)).toBe(3);
    expect(getMaxAllowedQtyForItem('aws-keychain', avail)).toBe(0);
    expect(getMaxAllowedQtyForItem('aws-keychain-old', avail)).toBe(0);
    expect(getMaxAllowedQtyForItem('aws-pen', avail)).toBe(MAX_QTY_PER_ITEM);
    expect(getMaxAllowedQtyForItem('aws-builder-combo', null)).toBe(5);

    expect(
      findStockLimitViolation(
        [{ itemId: 'aws-builder-combo', itemName: 'AWS Builder Combo', quantity: 1, unitPriceInr: 399, lineTotalInr: 399 }],
        avail
      )
    ).toContain('SOLD_OUT');
    expect(
      findStockLimitViolation(
        [{ itemId: 'aws-keychain-old', itemName: 'AWS Keychain (Old)', quantity: 1, unitPriceInr: 25, lineTotalInr: 25 }],
        avail
      )
    ).toContain('SOLD_OUT');
    expect(
      findStockLimitViolation(
        [{ itemId: 'aws-desk-mat', itemName: 'AWS Desk Mat', quantity: 4, unitPriceInr: 300, lineTotalInr: 1200 }],
        avail
      )
    ).toContain('Only 3');
    expect(
      findStockLimitViolation(
        [
          { itemId: 'aws-desk-mat', itemName: 'AWS Desk Mat', quantity: 3, unitPriceInr: 300, lineTotalInr: 900 },
          { itemId: 'aws-pen', itemName: 'AWS Pen', quantity: 10, unitPriceInr: 20, lineTotalInr: 200 },
        ],
        avail
      )
    ).toBeNull();
  });
});
