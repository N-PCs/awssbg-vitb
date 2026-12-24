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

  it('handles Free Pass confirmation, shared capacity enforcement, and duplicate prevention', () => {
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
      description: 'Hands-on AWS cloud lab with limited 1-seat shared capacity.',
      longBio:
        'A tightly capped hands-on AWS cloud engineering lab demonstrating atomic seat reservation across Free and Premium passes.',
      maxCapacity: 1,
      registrationFee: 200,
    });
    fallbackStore.transitionEventLifecycle(admin, ev.id, 'publish');

    const r1 = fallbackStore.registerForEvent({
      eventId: ev.id,
      registrationMode: 'individual',
      passType: 'free',
      fullName: 'First Student',
      regNumber: '24BCE10001',
      email: 'first@vitbhopal.ac.in',
      phone: '9876543210',
      branch: 'CSE',
      yearSemester: '2nd',
      department: 'SCSE',
      residenceType: 'Hosteller',
    });
    expect(r1.registration.registrationStatus).toBe('on_hold');
    expect(r1.registration.confirmedAt).toBeNull();
    expect(r1.registration.paymentStatus).toBe('free');
    expect(r1.registration.passType).toBe('free');

    // Non-@vitbhopal.ac.in email rejected
    expect(() =>
      fallbackStore.registerForEvent({
        eventId: ev.id,
        registrationMode: 'individual',
        passType: 'free',
        fullName: 'External User',
        regNumber: '24BCE99999',
        email: 'external@gmail.com',
        phone: '9876543210',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      })
    ).toThrow(/@vitbhopal\.ac\.in/);

    // Duplicate email rejected
    expect(() =>
      fallbackStore.registerForEvent({
        eventId: ev.id,
        registrationMode: 'individual',
        passType: 'free',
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

    // Second student rejected because shared capacity (1) is exhausted
    expect(() =>
      fallbackStore.registerForEvent({
        eventId: ev.id,
        registrationMode: 'individual',
        passType: 'paid',
        paymentProofUrl: 'https://res.cloudinary.com/ozobucet/image/upload/v1/sample.png',
        fullName: 'Second Student',
        regNumber: '24BCE10002',
        email: 'second@vitbhopal.ac.in',
        phone: '9876543211',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Day Scholar',
      })
    ).toThrow(/All available seats/i);

    // Revoke frees seat, then admin can remove
    const revoked = fallbackStore.manageRegistration(admin, r1.registration.id, 'revoke', 'Dropped');
    expect(revoked.registration?.registrationStatus).toBe('revoked');
    const updatedEv = fallbackStore.getEvents(admin).find((e) => e.id === ev.id)!;
    expect(updatedEv.currentRegistrations).toBe(0);
  });

  it('handles Premium Pass QR + Cloudinary verification flow, hold/verify/remove, and sponsor-to-finance sync', () => {
    const admin = fallbackStore.demoSignIn('neel.24bce10303@vitbhopal.ac.in');
    const paidEvent = fallbackStore
      .getEvents(admin)
      .find((e) => e.registrationFee > 0)!;
    expect(paidEvent.registrationFee).toBe(249);

    const intake = fallbackStore.registerForEvent({
      eventId: paidEvent.id,
      registrationMode: 'team',
      passType: 'paid',
      paymentProofUrl: 'https://res.cloudinary.com/ozobucet/image/upload/v1/receipt.png',
      paymentProofPublicId: 'receipt_1',
      transactionRef: 'UTR987654321',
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
    expect(intake.registration.registrationStatus).toBe('on_hold');
    expect(intake.registration.confirmedAt).toBeNull();
    expect(intake.registration.passType).toBe('paid');
    expect(intake.registration.paymentProofUrl).toContain('res.cloudinary.com/ozobucet');

    const maskedCheck = fallbackStore.verifyTicketByCode(intake.registration.registrationCode);
    expect(maskedCheck?.registrationStatus).toBe('on_hold');
    expect(maskedCheck?.maskedName).toBe('Le**** On*');

    // Hold -> Verify -> Lookup by email -> Remove
    const held = fallbackStore.manageRegistration(
      admin,
      intake.registration.id,
      'hold',
      'Awaiting screenshot check'
    );
    expect(held.registration?.registrationStatus).toBe('on_hold');

    const verified = fallbackStore.manageRegistration(
      admin,
      intake.registration.id,
      'verify',
      'Payment matched UTR987654321'
    );
    expect(verified.registration?.registrationStatus).toBe('confirmed');
    expect(verified.registration?.paymentStatus).toBe('paid');
    expect(verified.registration?.amountInr).toBe(paidEvent.registrationFee);

    const lookedUp = fallbackStore.lookupRegistration('leader1@vitbhopal.ac.in');
    expect(lookedUp?.registrationCode).toBe(intake.registration.registrationCode);

    const removed = fallbackStore.manageRegistration(admin, intake.registration.id, 'remove');
    expect(removed.removed).toBe(true);
    expect(fallbackStore.lookupRegistration(intake.registration.registrationCode)).toBeNull();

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

  it('strictly enforces 350 total Community Day seats (200 Free + 150 Premium) and rejects #351', () => {
    const admin = fallbackStore.demoSignIn('neelpandeyofficial@gmail.com');
    const scd = fallbackStore
      .getEvents(admin)
      .find((e) => e.id === '11111111-1111-4111-8111-111111111101')!;
    expect(scd.maxCapacity).toBe(350);

    // Admin cannot raise Community Day capacity above 350 or set to unlimited (0)
    expect(() => fallbackStore.updateEventContent(admin, scd.id, { maxCapacity: 351 })).toThrow(/350/);
    expect(() => fallbackStore.updateEventContent(admin, scd.id, { maxCapacity: 0 })).toThrow(/350/);

    for (let i = 1; i <= 200; i++) {
      fallbackStore.registerForEvent({
        eventId: scd.id,
        registrationMode: 'individual',
        passType: 'free',
        fullName: `Free Student ${i}`,
        regNumber: `24BCE${String(10000 + i)}`,
        email: `free.student.${i}@vitbhopal.ac.in`,
        phone: '9876543210',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      });
    }

    // 201st Free Pass must be rejected
    expect(() =>
      fallbackStore.registerForEvent({
        eventId: scd.id,
        registrationMode: 'individual',
        passType: 'free',
        fullName: 'Free Student 201',
        regNumber: '24BCE10999',
        email: 'free.student.201@vitbhopal.ac.in',
        phone: '9876543210',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      })
    ).toThrow(/200 Free Passes/i);

    // Missing UTR on paid pass must be rejected
    expect(() =>
      fallbackStore.registerForEvent({
        eventId: scd.id,
        registrationMode: 'individual',
        passType: 'paid',
        paymentProofUrl: 'https://res.cloudinary.com/ozobucet/image/upload/v1/proof.png',
        fullName: 'Missing UTR Student',
        regNumber: '24BCE20000',
        email: 'missing.utr@vitbhopal.ac.in',
        phone: '9876543211',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Day Scholar',
      })
    ).toThrow(/UTR/i);

    for (let i = 1; i <= 150; i++) {
      const paid = fallbackStore.registerForEvent({
        eventId: scd.id,
        registrationMode: 'individual',
        passType: 'paid',
        paymentProofUrl: 'https://res.cloudinary.com/ozobucet/image/upload/v1/proof.png',
        transactionRef: `UTR2026${String(i).padStart(4, '0')}`,
        fullName: `Premium Student ${i}`,
        regNumber: `24BCE${String(20000 + i)}`,
        email: `premium.student.${i}@vitbhopal.ac.in`,
        phone: '9876543211',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Day Scholar',
      });
      expect(paid.registration.amountInr).toBe(249);
    }

    const updated = fallbackStore.getEvents(admin).find((e) => e.id === scd.id)!;
    expect(updated.currentRegistrations).toBe(350);

    // 351st registration (151st Premium) must be rejected strictly
    expect(() =>
      fallbackStore.registerForEvent({
        eventId: scd.id,
        registrationMode: 'individual',
        passType: 'paid',
        paymentProofUrl: 'https://res.cloudinary.com/ozobucet/image/upload/v1/proof.png',
        transactionRef: 'UTR20269999',
        fullName: 'Overflow Student 351',
        regNumber: '24BCE20999',
        email: 'overflow.351@vitbhopal.ac.in',
        phone: '9876543212',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      })
    ).toThrow(/350/);
  });

  it('supports separate Premium Pass Queue toggle, joining, duplicate prevention, and admin management', () => {
    const admin = fallbackStore.demoSignIn('neel.24bce10303@vitbhopal.ac.in');
    const scd = fallbackStore.getEvents(admin).find((e) => e.category === 'Community Day')!;

    // Closed by default
    expect(() =>
      fallbackStore.joinPremiumQueue({
        eventId: scd.id,
        fullName: 'Queue Student',
        regNumber: '24BCE30001',
        email: 'queue1@vitbhopal.ac.in',
        phone: '9876543210',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      })
    ).toThrow(/closed/i);

    // Admin launches Premium Queue
    const updatedSettings = fallbackStore.updateSettings(admin, {
      isPremiumPassOpen: false,
      isPremiumQueueOpen: true,
    });
    expect(updatedSettings.isPremiumQueueOpen).toBe(true);

    // Two students join (one ready to pay, one already paid)
    const j1 = fallbackStore.joinPremiumQueue({
      eventId: scd.id,
      fullName: 'Ready Student',
      regNumber: '24BCE30001',
      email: 'queue1@vitbhopal.ac.in',
      phone: '9876543210',
      branch: 'CSE',
      yearSemester: '2nd',
      department: 'SCSE',
      residenceType: 'Hosteller',
    });
    expect(j1.position).toBe(1);

    const j2 = fallbackStore.joinPremiumQueue({
      eventId: scd.id,
      fullName: 'Already Paid Student',
      regNumber: '24BCE30002',
      email: 'queue2@vitbhopal.ac.in',
      phone: '9876543211',
      branch: 'CSE',
      yearSemester: '2nd',
      department: 'SCSE',
      residenceType: 'Day Scholar',
      alreadyPaid: true,
      transactionRef: 'UTR99887766',
    });
    expect(j2.position).toBe(2);
    expect(j2.waitingCount).toBe(2);
    expect(j2.alreadyPaidCount).toBe(1);

    // Duplicate email rejected
    expect(() =>
      fallbackStore.joinPremiumQueue({
        eventId: scd.id,
        fullName: 'Ready Student',
        regNumber: '24BCE30001',
        email: 'queue1@vitbhopal.ac.in',
        phone: '9876543210',
        branch: 'CSE',
        yearSemester: '2nd',
        department: 'SCSE',
        residenceType: 'Hosteller',
      })
    ).toThrow(/already in the Premium Pass Queue/i);

    // Completely separate from registrations
    expect(fallbackStore.listRegistrations(admin)).toHaveLength(0);
    expect(fallbackStore.listPremiumQueue(admin)).toHaveLength(2);

    // Admin updates status & deletes
    const invited = fallbackStore.updatePremiumQueueEntry(admin, j1.entry.id, { status: 'invited' });
    expect(invited.status).toBe('invited');
    fallbackStore.deletePremiumQueueEntry(admin, j2.entry.id);
    expect(fallbackStore.listPremiumQueue(admin)).toHaveLength(1);
  });

  it('computes multi-item shop order totals server/store-side and excludes tote bag', () => {
    const admin = fallbackStore.demoSignIn('neelpandeyofficial@gmail.com');
    fallbackStore.updateSettings(admin, { isShopOpen: true });

    // Tote bag is removed from shop catalog and rejected
    expect(() =>
      fallbackStore.createShopOrder({
        fullName: 'Test Buyer',
        email: 'buyer@vitbhopal.ac.in',
        regNumber: '24BCE10303',
        items: [{ itemId: 'aws-tote-bag', quantity: 1 }],
        transactionRef: 'UTR11111111',
        paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
      })
    ).toThrow(/valid merchandise item/i);

    // Old keychain is sold out and rejected
    expect(() =>
      fallbackStore.createShopOrder({
        fullName: 'Old Keychain Buyer',
        email: 'oldkc@vitbhopal.ac.in',
        regNumber: '24BCE10309',
        items: [{ itemId: 'aws-keychain-old', quantity: 1 }],
        transactionRef: 'UTR00000099',
        paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
      })
    ).toThrow(/SOLD_OUT/i);

    // Multi-item order: 1 combo (399) + 2 pens (40) + 1 new keychain (50) = 489
    const order = fallbackStore.createShopOrder({
      fullName: 'Test Buyer',
      email: 'buyer@vitbhopal.ac.in',
      regNumber: '24BCE10303',
      items: [
        { itemId: 'aws-builder-combo', quantity: 1 },
        { itemId: 'aws-pen', quantity: 2 },
        { itemId: 'aws-keychain', quantity: 1 },
      ],
      transactionRef: 'UTR22222222',
      paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
    });
    expect(order.totalInr).toBe(489);
    expect(order.quantity).toBe(4);
    expect(order.items).toHaveLength(3);
    expect(order.itemName).toContain('AWS Builder Combo');
    expect(order.itemName).toContain('AWS Pen ×2');
    expect(order.itemName).toContain('AWS Keychain (New)');

    // Duplicate active UTR rejected
    expect(() =>
      fallbackStore.createShopOrder({
        fullName: 'Another Buyer',
        email: 'buyer2@vitbhopal.ac.in',
        regNumber: '24BCE10304',
        items: [{ itemId: 'aws-pen', quantity: 1 }],
        transactionRef: 'utr22222222',
        paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
      })
    ).toThrow(/already been submitted/i);

    // Cancel order frees combo stock; restoring after stock is full must be blocked
    fallbackStore.updateShopOrder(admin, order.id, { status: 'cancelled' });
    const fullComboOrder = fallbackStore.createShopOrder({
      fullName: 'Combo Buyer',
      email: 'buyer3@vitbhopal.ac.in',
      regNumber: '24BCE10305',
      items: [{ itemId: 'aws-builder-combo', quantity: 5 }],
      transactionRef: 'UTR33333333',
      paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
    });
    expect(fullComboOrder.totalInr).toBe(399 * 5);
    expect(fallbackStore.getShopAvailability()['aws-builder-combo'].soldOut).toBe(true);

    // Next combo order rejected
    expect(() =>
      fallbackStore.createShopOrder({
        fullName: 'Late Combo Buyer',
        email: 'buyer4@vitbhopal.ac.in',
        regNumber: '24BCE10306',
        items: [{ itemId: 'aws-builder-combo', quantity: 1 }],
        transactionRef: 'UTR44444444',
        paymentProofUrl: 'https://res.cloudinary.com/demo/image/upload/proof.png',
      })
    ).toThrow(/SOLD_OUT/i);

    // Restoring the cancelled combo order must be rejected
    expect(() =>
      fallbackStore.updateShopOrder(admin, order.id, { status: 'confirmed' })
    ).toThrow(/SOLD_OUT/i);
  });
});
