import type {
  ActivityLog,
  AnnouncementRecord,
  ApplicationRecord,
  ContactMessage,
  EventRecord,
  FinanceTransaction,
  PremiumQueueRecord,
  RecruitmentDomain,
  RegistrationRecord,
  ShopOrderRecord,
  SponsorInquiry,
  SystemSettings,
  UserRoleRecord,
} from '../../src/shared/types.js';
import {
  normalizeAnnouncementCopy,
  normalizeEventPassPricing,
  normalizeRecruitmentDomainCopy,
  replaceLegacyCommunityDayCopy,
} from '../../src/shared/validators.js';

export function mapUserRoleRow(row: Record<string, any>): UserRoleRecord {
  return {
    id: row.id,
    userId: row.user_id ?? null,
    email: row.email,
    fullName: row.full_name ?? '',
    role: row.role,
    leadDomain: row.lead_domain ?? 'None',
    title: row.title ?? 'Member',
    isActive: Boolean(row.is_active),
    assignedByEmail: row.assigned_by_email ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    version: Number(row.version ?? 1),
  };
}

export function mapSystemSettingsRow(row: Record<string, any>): SystemSettings {
  return {
    id: 'global',
    organizationName: row.organization_name,
    organizationShort: row.organization_short,
    isHiringOpen: Boolean(row.is_hiring_open),
    hiringDeadline: row.hiring_deadline ?? null,
    showAnnouncement: Boolean(row.show_announcement),
    announcementHeadline: row.announcement_headline ?? '',
    announcementCtaLabel: row.announcement_cta_label ?? 'Explore',
    announcementCtaTarget: row.announcement_cta_target ?? 'events',
    contactEmail: row.contact_email ?? 'aws@vitbhopal.ac.in',
    paymentCurrency: row.payment_currency ?? 'INR',
    paymentQrUrl: row.payment_qr_url ?? '',
    paymentUpiId: row.payment_upi_id ?? '',
    paymentUpiName: row.payment_upi_name ?? 'AWS SBG VIT Bhopal',
    sponsorDeckUrl: row.sponsor_deck_url ?? '',
    premiumPassPrice: Number(row.premium_pass_price ?? 249),
    isPremiumPassOpen: Boolean(row.is_premium_pass_open ?? true),
    isFreePassOpen: Boolean(row.is_free_pass_open ?? true),
    isPremiumQueueOpen: Boolean(row.is_premium_queue_open ?? false),
    isShopOpen: Boolean(row.is_shop_open ?? false),
    updatedAt: row.updated_at,
    updatedByEmail: row.updated_by_email ?? null,
    version: Number(row.version ?? 1),
  };
}

export function mapEventRow(row: Record<string, any>): EventRecord {
  return normalizeEventPassPricing({
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline ?? '',
    category: row.category,
    status: row.status,
    domainScope: row.domain_scope ?? 'None',
    startDate: row.start_date,
    endDate: row.end_date,
    timeDisplay: row.time_display,
    venue: row.venue,
    mode: row.mode,
    speaker: row.speaker ?? '',
    speakersList: Array.isArray(row.speakers_list) ? row.speakers_list : [],
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    description: row.description,
    longBio: row.long_bio,
    maxCapacity: Number(row.max_capacity ?? 0),
    currentRegistrations: Number(row.current_registrations ?? 0),
    registrationDeadline: row.registration_deadline,
    isRegistrationOpen: Boolean(row.is_registration_open),
    externalRegistrationUrl: row.external_registration_url ?? null,
    registrationFee: Number(row.registration_fee ?? 0),
    posterUrl: row.poster_url ?? null,
    createdByUid: row.created_by_uid ?? null,
    createdByEmail: row.created_by_email,
    createdByName: row.created_by_name ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? null,
    archivedAt: row.archived_at ?? null,
    version: Number(row.version ?? 1),
  });
}

export function mapRegistrationRow(row: Record<string, any>): RegistrationRecord {
  return {
    id: row.id,
    registrationCode: row.registration_code,
    eventId: row.event_id,
    eventTitle: replaceLegacyCommunityDayCopy(row.event_title ?? ''),
    registrationMode: row.registration_mode,
    passType: row.pass_type === 'paid' ? 'paid' : 'free',
    passLabel: row.pass_label ?? (row.pass_type === 'paid' ? 'Premium Pass' : 'Free Pass'),
    teamName: row.team_name ?? null,
    teamSize: Number(row.team_size ?? 1),
    fullName: row.full_name,
    regNumber: row.reg_number,
    email: row.email,
    phone: row.phone,
    branch: row.branch,
    yearSemester: row.year_semester,
    department: row.department,
    residenceType: row.residence_type,
    teammates: Array.isArray(row.teammates) ? row.teammates : [],
    registrationStatus: row.registration_status,
    paymentStatus: row.payment_status,
    amountInr: Number(row.amount_inr ?? 0),
    paymentProofUrl: row.payment_proof_url ?? '',
    paymentProofPublicId: row.payment_proof_public_id ?? '',
    transactionRef: row.transaction_ref ?? '',
    adminNotes: row.admin_notes ?? '',
    checkedIn: Boolean(row.checked_in),
    checkedInAt: row.checked_in_at ?? null,
    checkedInBy: row.checked_in_by ?? null,
    confirmedAt: row.confirmed_at ?? null,
    paidAt: row.paid_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    version: Number(row.version ?? 1),
  };
}

export function mapRecruitmentDomainRow(row: Record<string, any>): RecruitmentDomain {
  return normalizeRecruitmentDomainCopy({
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    requiredSkills: Array.isArray(row.required_skills) ? row.required_skills : [],
    isOpen: Boolean(row.is_open),
    questions: Array.isArray(row.questions) ? row.questions : [],
    sortOrder: Number(row.sort_order ?? 0),
    updatedAt: row.updated_at,
  });
}

export function mapApplicationRow(row: Record<string, any>): ApplicationRecord {
  return {
    id: row.id,
    applicationCode: row.application_code,
    fullName: row.full_name,
    regNumber: row.reg_number,
    email: row.email,
    phone: row.phone,
    branch: row.branch,
    yearSemester: row.year_semester,
    primaryTeam: row.primary_team,
    secondaryTeam: row.secondary_team ?? null,
    teams: Array.isArray(row.teams) ? row.teams : [],
    portfolioUrl: row.portfolio_url ?? '',
    githubUrl: row.github_url ?? '',
    linkedinUrl: row.linkedin_url ?? '',
    statementOfPurpose: row.statement_of_purpose,
    resumeUrl: row.resume_url ?? '',
    resumePath: row.resume_path ?? '',
    domainAnswers: row.domain_answers ?? {},
    status: row.status,
    reviewerNotes: row.reviewer_notes ?? '',
    interviewNotes: row.interview_notes ?? '',
    evaluationScore: row.evaluation_score !== null && row.evaluation_score !== undefined ? Number(row.evaluation_score) : null,
    evaluatedByEmail: row.evaluated_by_email ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    version: Number(row.version ?? 1),
  };
}

export function mapFinanceRow(row: Record<string, any>): FinanceTransaction {
  return {
    id: row.id,
    sheetId: row.sheet_id,
    sheetName: replaceLegacyCommunityDayCopy(row.sheet_name ?? ''),
    eventId: row.event_id ?? null,
    type: row.type,
    amount: Number(row.amount),
    category: row.category,
    paymentMode: row.payment_mode,
    transactionRef: row.transaction_ref ?? '',
    transactionDate: row.transaction_date,
    description: replaceLegacyCommunityDayCopy(row.description ?? ''),
    addedByEmail: row.added_by_email,
    attachmentUrl: row.attachment_url ?? '',
    attachmentPath: row.attachment_path ?? '',
    sponsorInquiryId: row.sponsor_inquiry_id ?? null,
    createdAt: row.created_at,
  };
}

export function mapSponsorRow(row: Record<string, any>): SponsorInquiry {
  return {
    id: row.id,
    inquiryCode: row.inquiry_code,
    organizationName: row.organization_name,
    contactName: row.contact_name,
    email: row.email,
    phone: row.phone ?? '',
    websiteOrLinkedin: row.website_or_linkedin ?? '',
    tier: row.tier,
    budgetRange: row.budget_range ?? '',
    eventInterest: row.event_interest ?? 'General Club Partnership',
    message: row.message,
    status: row.status,
    internalNotes: row.internal_notes ?? '',
    pledgedAmount: row.pledged_amount !== null && row.pledged_amount !== undefined ? Number(row.pledged_amount) : null,
    syncedFinanceTxId: row.synced_finance_tx_id ?? null,
    handledByEmail: row.handled_by_email ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    version: Number(row.version ?? 1),
  };
}

export function mapContactRow(row: Record<string, any>): ContactMessage {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    repliedByEmail: row.replied_by_email ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAuditRow(row: Record<string, any>): ActivityLog {
  return {
    id: row.id,
    timestamp: row.timestamp,
    actorEmail: row.actor_email,
    actorName: row.actor_name ?? '',
    actorRole: row.actor_role,
    actionType: row.action_type,
    targetModule: row.target_module,
    targetEntityId: row.target_entity_id,
    details: row.details ?? {},
  };
}

export function mapAnnouncementRow(row: Record<string, any>): AnnouncementRecord {
  return normalizeAnnouncementCopy({
    id: row.id,
    title: row.title,
    body: row.body ?? '',
    badge: row.badge ?? 'Announcement',
    ctaLabel: row.cta_label ?? 'Explore',
    ctaTarget: row.cta_target ?? 'events',
    isActive: Boolean(row.is_active),
    priority: Number(row.priority ?? 1),
    expiresAt: row.expires_at ?? null,
    createdByEmail: row.created_by_email ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export function mapPremiumQueueRow(row: Record<string, any>): PremiumQueueRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    fullName: row.full_name,
    regNumber: row.reg_number,
    email: row.email,
    phone: row.phone,
    branch: row.branch ?? '',
    yearSemester: row.year_semester ?? '',
    department: row.department ?? '',
    residenceType: row.residence_type ?? 'Hosteller',
    alreadyPaid: Boolean(row.already_paid),
    transactionRef: row.transaction_ref ?? '',
    paymentProofUrl: row.payment_proof_url ?? '',
    status: row.status ?? 'waiting',
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapShopOrderRow(row: Record<string, any>): ShopOrderRecord {
  const rawItems = Array.isArray(row.items) ? row.items : [];
  const items = rawItems
    .filter((entry: any) => entry && typeof entry === 'object')
    .map((entry: any) => ({
      itemId: String(entry.itemId ?? entry.item_id ?? ''),
      itemName: String(entry.itemName ?? entry.item_name ?? ''),
      quantity: Math.max(1, Number(entry.quantity ?? 1)),
      unitPriceInr: Math.max(0, Number(entry.unitPriceInr ?? entry.unit_price_inr ?? 0)),
      lineTotalInr: Math.max(0, Number(entry.lineTotalInr ?? entry.line_total_inr ?? 0)),
    }));
  return {
    id: row.id,
    orderCode: row.order_code,
    fullName: row.full_name,
    email: row.email,
    regNumber: row.reg_number,
    itemId: row.item_id,
    itemName: row.item_name,
    items,
    quantity: Number(row.quantity ?? 1),
    size: row.size ?? '',
    unitPriceInr: Number(row.unit_price_inr ?? 0),
    totalInr: Number(row.total_inr ?? 0),
    transactionRef: row.transaction_ref ?? '',
    paymentProofUrl: row.payment_proof_url ?? '',
    paymentProofPublicId: row.payment_proof_public_id ?? '',
    status: row.status ?? 'pending',
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
