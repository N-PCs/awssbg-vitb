import { describe, expect, it } from 'vitest';
import { computeRegistrantAnalytics, scoreRegistrationAnomalies } from '../src/lib/analyticsEngine';
import type { EventRecord, RegistrationRecord } from '../src/shared/types';

function makeReg(overrides: Partial<RegistrationRecord>): RegistrationRecord {
  return {
    id: 'reg-1',
    eventId: 'evt-1',
    registrationCode: 'CD-001',
    registrationMode: 'individual',
    passType: 'free',
    teamName: '',
    teamSize: 1,
    fullName: 'Test Student',
    regNumber: '24BCE10303',
    email: 'test.24bce10303@vitbhopal.ac.in',
    phone: '9876543210',
    branch: 'CSE',
    yearSemester: '2nd Year',
    department: 'SCSE',
    residenceType: 'Hosteller',
    teammates: [],
    paymentStatus: 'free',
    registrationStatus: 'confirmed',
    paymentProofUrl: '',
    paymentProofPublicId: '',
    transactionRef: '',
    adminNotes: '',
    verifiedByEmail: '',
    verifiedAt: null,
    checkedIn: false,
    checkedInAt: null,
    createdAt: '2026-12-16T10:00:00.000Z',
    ...overrides,
  };
}

const sampleEvent: EventRecord = {
  id: 'evt-1',
  slug: 'aws-student-community-day',
  title: 'AWS Student Community Day',
  tagline: 'Cloud Builders',
  category: 'Community Day',
  status: 'published',
  domainScope: 'None',
  startDate: '2026-12-20',
  endDate: '2026-12-20',
  timeDisplay: '10:00 AM',
  venue: 'Auditorium',
  description: 'Event',
  maxCapacity: 350,
  currentRegistrations: 4,
  passPriceInr: 249,
  isPaid: true,
  bannerImageUrl: '',
  bannerPublicId: '',
  createdByUid: null,
  createdByEmail: '',
  version: 1,
};

describe('analyticsEngine', () => {
  it('flags duplicate UTRs and email/regNumber mismatches as medium/high risk', () => {
    const regs: RegistrationRecord[] = [
      makeReg({
        id: 'r1',
        passType: 'paid',
        paymentStatus: 'paid',
        transactionRef: 'UTR123456789',
        phone: '9998887771',
      }),
      makeReg({
        id: 'r2',
        passType: 'paid',
        paymentStatus: 'paid',
        transactionRef: 'utr123456789',
        email: 'other.24bce99999@vitbhopal.ac.in',
        regNumber: '24BCE10303',
        phone: '9998887772',
      }),
      makeReg({
        id: 'r3',
        passType: 'free',
        phone: '9998887773',
      }),
    ];

    const scores = scoreRegistrationAnomalies(regs);
    expect(scores.get('r1')?.level).toBe('high');
    expect(scores.get('r2')?.level).toBe('high');
    expect(scores.get('r2')?.reasons.length).toBeGreaterThanOrEqual(2);
    expect(scores.get('r3')?.level).toBe('low');
    expect(scores.get('r3')?.score).toBe(0);
  });

  it('computes cohorts, velocity, and OLS sellout forecast', () => {
    const regs: RegistrationRecord[] = [
      makeReg({ id: 'r1', branch: 'CSE', checkedIn: true, createdAt: '2026-12-16T10:00:00.000Z' }),
      makeReg({ id: 'r2', branch: 'CSE', checkedIn: false, createdAt: '2026-12-16T10:30:00.000Z' }),
      makeReg({
        id: 'r3',
        branch: 'ECE',
        passType: 'paid',
        residenceType: 'Day Scholar',
        createdAt: '2026-12-16T11:15:00.000Z',
      }),
      makeReg({
        id: 'r4',
        branch: 'CSE',
        registrationStatus: 'on_hold',
        createdAt: '2026-12-16T12:15:00.000Z',
      }),
    ];

    const summary = computeRegistrantAnalytics(regs, [sampleEvent], [], undefined, 249);
    expect(summary.activeSeats).toBe(4);
    expect(summary.confirmedCount).toBe(3);
    expect(summary.onHoldCount).toBe(1);
    expect(summary.checkedInCount).toBe(1);
    expect(summary.checkInRatePct).toBe(33);
    expect(summary.byBranch[0].label).toBe('CSE');
    expect(summary.byBranch[0].total).toBe(3);
    expect(summary.byBranch[0].confirmed).toBe(2);
    expect(summary.byBranch[0].onHold).toBe(1);
    expect(summary.byDepartment[0].label).toBe('SCSE');
    expect(summary.velocitySeries.length).toBe(3);
    expect(summary.velocitySeries[0].predicted).toBeGreaterThanOrEqual(0);
    expect(summary.dailySeries.length).toBe(1);
    expect(summary.dailySeries[0].count).toBe(4);
    expect(summary.hourOfDayDistribution.length).toBe(24);
    expect(summary.tierBreakdown.free.total).toBe(3);
    expect(summary.tierBreakdown.paid.total).toBe(1);
    expect(summary.revenue.confirmedRevenueInr).toBe(249);
    expect(summary.revenue.realizationPct).toBe(100);
    expect(summary.dataQuality.validVitbEmails).toBe(4);
    expect(summary.riskHistogram.reduce((sum, b) => sum + b.count, 0)).toBe(4);
    expect(summary.forecast.velocityPerHour).toBeGreaterThan(0);
    expect(summary.forecast.estimatedHoursToSellout).not.toBeNull();
  });
});
