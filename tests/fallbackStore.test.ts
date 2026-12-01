import { beforeEach, describe, expect, it } from 'vitest';
import { fallbackStore } from '../src/lib/fallbackStore';

describe('End-to-End Operational Engine (Fallback & Business Rules)', () => {
  beforeEach(() => {
    fallbackStore.reset();
  });

  it('authenticates all 4 seeded super_admin emails automatically', () => {
    const admins = [
      'neelpandeyofficial@gmail.com',
      'neel.24bce10303@vitbhopal.ac.in',
      'arsh.24bce10568@vitbhopal.ac.in',
      'ayushman.24bce10404@vitbhopal.ac.in',
    ];
    for (const email of admins) {
      const actor = fallbackStore.demoSignIn(email);
      expect(actor.role).toBe('super_admin');
    }
  });

  it('enforces read-only faculty_coordinator and domain-scoped team_lead boundaries', () => {
    const faculty = fallbackStore.demoSignIn('faculty.coordinator@vitbhopal.ac.in');
    expect(faculty.role).toBe('faculty_coordinator');
    expect(() =>
      fallbackStore.addFinanceTransaction(faculty, {
        sheetId: 'general',
        type: 'income',
        amount: 500,
        category: 'Grant',
        paymentMode: 'UPI',
        transactionDate: '2026-12-01',
        description: 'Attempt by read-only faculty',
      })
    ).toThrow();

    const techLead = fallbackStore.demoSignIn('tech.lead@vitbhopal.ac.in');
    expect(techLead.role).toBe('team_lead');
    expect(techLead.leadDomain).toBe('Technical');
    expect(() => fallbackStore.getFinanceData(techLead)).toThrow();

    // team_lead can create draft in Technical, but cannot publish
    const draft = fallbackStore.createDraftEvent(techLead, {
      title: 'Docker & ECS Deep Dive',
      category: 'Workshop',
      domainScope: 'Technical',
      startDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      endDate: new Date(Date.now() + 86400000 * 5 + 7200000).toISOString(),
      registrationDeadline: new Date(Date.now() + 86400000 * 4).toISOString(),
      timeDisplay: '3:00 PM IST',
      venue: 'Lab 3',
      description: 'Hands-on container orchestration with Amazon ECS and Docker.',
      longBio:
        'Detailed technical hands-on workshop building and deploying containerized microservices onto Amazon ECS with Fargate and ALB.',
      maxCapacity: 50,
      registrationFee: 0,
    });
    expect(draft.status).toBe('draft');
    expect(() => fallbackStore.transitionEventLifecycle(techLead, draft.id, 'publish')).toThrow();
  });

  it('handles free capacity, waitlist, cancellation + automatic waitlist promotion, and duplicate prevention', () => {
    const admin = fallbackStore.demoSignIn('neelpandeyofficial@gmail.com');
    const ev = fallbackStore.createDraftEvent(admin, {
      title: 'Mini Cloud Lab',
      category: 'Workshop',
      domainScope: 'Technical',
      startDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      endDate: new Date(Date.now() + 86400000 * 5 + 7200000).toISOString(),
      registrationDeadline: new Date(Date.now() + 86400000 * 4).toISOString(),
      timeDisplay: '3:00 PM IST',
      venue: 'Lab 1',
      description: 'Hands-on AWS cloud lab with limited 1-seat test capacity.',
      longBio:
        'A tightly capped hands-on AWS cloud engineering lab demonstrating atomic seat reservation and waitlist auto-promotion.',
      maxCapacity: 1,
      registrationFee: 0,
    });
    fallbackStore.transitionEventLifecycle(admin, ev.id, 'publish');

    const r1 = fallbackStore.registerForEvent({
      eventId: ev.id,
      registrationMode: 'individual',
      fullName: 'First Student',
      regNumber: '24BCE10001',
      email: 'first@vitbhopal.ac.in',
      phone: '9876543210',
      branch: 'CSE',
      yearSemester: '2nd',
      department: 'SCSE',
      residenceType: 'Hosteller',
    });
    expect(r1.registration.registrationStatus).toBe('confirmed');

    // Duplicate email rejected
    expect(() =>
      fallbackStore.registerForEvent({
        eventId: ev.id,
        registrationMode: 'individual',
        fullName: 'First Student Dup',
        regNumber: '24BCE10001',
        email: 'first@vitbhopal.ac.in',
        phone: '9876543210',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      })
    ).toThrow();

    // Second student gets waitlisted
    const r2 = fallbackStore.registerForEvent({
      eventId: ev.id,
      registrationMode: 'individual',
      fullName: 'Second Student',
      regNumber: '24BCE10002',
      email: 'second@vitbhopal.ac.in',
      phone: '9876543211',
      branch: 'CSE',
      yearSemester: '2nd',
      department: 'SCSE',
      residenceType: 'Day Scholar',
    });
    expect(r2.registration.registrationStatus).toBe('waitlisted');

    // Cancel r1 -> automatically promotes r2!
    const cancelled = fallbackStore.cancelAndPromoteWaitlist(admin, r1.registration.id, 'Dropped');
    expect(cancelled.registration.registrationStatus).toBe('cancelled');
    expect(cancelled.promoted?.id).toBe(r2.registration.id);
    expect(cancelled.promoted?.registrationStatus).toBe('confirmed');
  });

  it('handles paid event idempotent confirmation and sponsor-to-finance sync', () => {
    const admin = fallbackStore.demoSignIn('neel.24bce10303@vitbhopal.ac.in');
    const paidEvent = fallbackStore
      .getEvents(admin)
      .find((e) => e.registrationFee > 0)!;

    const intake = fallbackStore.registerForEvent({
      eventId: paidEvent.id,
      registrationMode: 'team',
      teamName: 'Cloud Squad',
      teamSize: 2,
      fullName: 'Leader One',
      regNumber: '24BCE10100',
      email: 'leader1@vitbhopal.ac.in',
      phone: '9876543212',
      branch: 'CSE',
      yearSemester: '3rd',
      department: 'SCSE',
      residenceType: 'Hosteller',
      teammates: [
        {
          fullName: 'Mate Two',
          regNumber: '24BCE10101',
          email: 'mate2@vitbhopal.ac.in',
          phone: '9876543213',
          branch: 'CSE',
          yearSemester: '3rd',
          department: 'SCSE',
          residenceType: 'Day Scholar',
        },
      ],
    });
    expect(intake.paymentRequired).toBe(true);
    expect(intake.registration.registrationStatus).toBe('pending_payment');

    // First confirmation wins
    const c1 = fallbackStore.confirmPaidRegistration(
      intake.registration.id,
      intake.checkout!.orderId,
      'pay_001'
    );
    expect(c1.alreadyConfirmed).toBe(false);
    expect(c1.registration.registrationStatus).toBe('confirmed');

    // Concurrent duplicate confirmation is idempotent
    const c2 = fallbackStore.confirmPaidRegistration(
      intake.registration.id,
      intake.checkout!.orderId,
      'pay_001'
    );
    expect(c2.alreadyConfirmed).toBe(true);

    // Sponsor inquiry + sync to Finance
    const sp = fallbackStore.submitSponsorInquiry({
      organizationName: 'Serverless Labs',
      contactName: 'Priya',
      email: 'priya@serverlesslabs.io',
      tier: 'Title Sponsor',
      message: 'Sponsoring your annual AWS Student Community Day!',
    });
    const synced = fallbackStore.updateSponsor(admin, sp.id, {
      pledgedAmount: 50000,
      syncToFinance: true,
    });
    expect(synced.status).toBe('confirmed');
    expect(synced.syncedFinanceTxId).toBeTruthy();

    const fin = fallbackStore.getFinanceData(admin);
    expect(fin.transactions.some((t) => t.id === synced.syncedFinanceTxId)).toBe(true);
  });

  it('enforces safe partial restore without overwriting protected collections', () => {
    const admin = fallbackStore.demoSignIn('arsh.24bce10568@vitbhopal.ac.in');
    const snap = fallbackStore.exportBackup(admin);
    const restoreRes = fallbackStore.restoreBackup(admin, snap);
    expect(restoreRes.restoredSettings).toBe(true);
    expect(restoreRes.skippedProtectedCollections).toEqual([
      'events',
      'registrations',
      'applications',
      'userRoles',
    ]);
  });

  it('supports full Announcements CRUD, contact status/delete, sponsor delete, and domain updates', () => {
    const admin = fallbackStore.demoSignIn('ayushman.24bce10404@vitbhopal.ac.in');
    const created = fallbackStore.createAnnouncement(admin, {
      title: 'Hackathon Registration Closing Soon!',
      body: 'Submit teams before Friday.',
      badge: 'URGENT',
      ctaLabel: 'Register',
      ctaTarget: 'events',
      priority: 20,
    });
    expect(fallbackStore.listAnnouncements(true).some((a) => a.id === created.id)).toBe(true);

    const toggled = fallbackStore.updateAnnouncement(admin, created.id, { isActive: false });
    expect(toggled.isActive).toBe(false);
    expect(fallbackStore.listAnnouncements(false).some((a) => a.id === created.id)).toBe(false);

    fallbackStore.deleteAnnouncement(admin, created.id);
    expect(fallbackStore.listAnnouncements(true).some((a) => a.id === created.id)).toBe(false);

    const msg = fallbackStore.submitContactMessage({
      fullName: 'Student',
      email: 'stu@vitbhopal.ac.in',
      subject: 'Workshop Query',
      message: 'Where can I collect my AWS badge?',
    });
    const replied = fallbackStore.updateContactStatus(admin, msg.id, 'replied');
    expect(replied.status).toBe('replied');
    fallbackStore.deleteContactMessage(admin, msg.id);
    expect(fallbackStore.listContactMessages(admin).length).toBe(0);

    const dom = fallbackStore.updateRecruitmentDomain(admin, 'Technical', { isOpen: false });
    expect(dom.isOpen).toBe(false);
  });
});
