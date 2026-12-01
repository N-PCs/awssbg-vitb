import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import {
  canRoleTransitionApplication,
  generateRegistrationCode,
  validateApplicationSubmission,
  validateEventForPublish,
  validateFinanceTransactionInput,
  validateRoleAssignmentInput,
  validateSponsorInquiry,
} from '../src/shared/validators';
import { SEEDED_SUPER_ADMIN_EMAILS } from '../src/shared/types';
import { verifyCheckoutSignature, verifyWebhookSignature } from '../api/_lib/razorpay';
import { verifyHs256Jwt } from '../api/_lib/auth';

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

describe('Payment HMAC & JWT Verification', () => {
  it('verifies checkout HMAC-SHA256 signatures and rejects tampered values', () => {
    const secret = 'test_rzp_secret_123';
    const orderId = 'order_ABC123';
    const paymentId = 'pay_XYZ789';
    const validSig = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(verifyCheckoutSignature({ orderId, paymentId, signature: validSig, secret })).toBe(true);
    expect(verifyCheckoutSignature({ orderId, paymentId, signature: 'bad_sig', secret })).toBe(false);
  });

  it('verifies raw-body webhook HMAC signatures', () => {
    const secret = 'whsec_test_999';
    const raw = Buffer.from('{"event":"payment.captured"}', 'utf8');
    const sig = crypto.createHmac('sha256', secret).update(raw).digest('hex');
    expect(verifyWebhookSignature(raw, sig, secret)).toBe(true);
    expect(verifyWebhookSignature(Buffer.from('tampered'), sig, secret)).toBe(false);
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
});
