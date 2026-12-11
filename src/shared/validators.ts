import {
  ACTIVE_DOMAINS,
  ALLOWED_ROLES,
  COMMUNITY_DAY_EVENT_ID,
  COMMUNITY_DAY_FREE_CAP,
  COMMUNITY_DAY_MAX_CAPACITY,
  COMMUNITY_DAY_PAID_CAP,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  ORGANIZATIONAL_DOMAINS,
  PREMIUM_PASS_PRICE_INR,
  type ActiveDomain,
  type AnnouncementRecord,
  type AppRole,
  type ApplicationStatus,
  type EventRecord,
  type FinancePaymentMode,
  type FinanceType,
  type LeadDomain,
  type ParticipantDetails,
  type RecruitmentDomain,
  type RegistrationMode,
  type SponsorStatus,
  type SponsorTier,
} from './types.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return (email || '').trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(normalizeEmail(email));
}

export function isVitBhopalEmail(email: string): boolean {
  const norm = normalizeEmail(email);
  return EMAIL_RE.test(norm) && norm.endsWith('@vitbhopal.ac.in');
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function maskName(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Attendee';
  return parts
    .map((part) => (part.length <= 2 ? `${part[0]}*` : `${part.slice(0, 2)}${'*'.repeat(Math.min(4, part.length - 2))}`))
    .join(' ');
}

export function maskRegNumber(regNumber: string): string {
  const clean = (regNumber || '').trim().toUpperCase();
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 5)}${'*'.repeat(Math.max(2, clean.length - 5))}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

export function randomHex(bytes = 4): string {
  const arr = new Uint8Array(bytes);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function generateRegistrationCode(
  orgShort: string,
  category: string,
  mode: RegistrationMode
): string {
  const org = (orgShort || 'AWSSBG').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8);
  const cat = (category || 'EVT').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'EVT';
  const modeTag = mode === 'team' ? 'TEAM' : 'IND';
  return `${org}-${cat}-${modeTag}-${randomHex(3)}`;
}

export function generateApplicationCode(): string {
  return `APP-${randomHex(4)}`;
}

export function generateSponsorCode(): string {
  return `SPN-${randomHex(3)}`;
}

export function validateRoleAssignmentInput(input: {
  callerEmail: string;
  callerUid: string;
  targetEmail: string;
  targetUid?: string | null;
  role: string;
  leadDomain: string;
}): { ok: true; role: AppRole; leadDomain: LeadDomain; targetEmail: string } | { ok: false; error: string } {
  const callerEmail = normalizeEmail(input.callerEmail);
  const targetEmail = normalizeEmail(input.targetEmail);

  if (!isValidEmail(targetEmail)) {
    return { ok: false, error: 'Invalid target email address.' };
  }
  if (targetEmail === callerEmail || (input.targetUid && input.targetUid === input.callerUid)) {
    return {
      ok: false,
      error: 'Anti-self-escalation rule: super_admin cannot modify, promote, or demote their own role.',
    };
  }
  if (!ALLOWED_ROLES.includes(input.role as AppRole)) {
    return { ok: false, error: `Invalid role. Must be one of: ${ALLOWED_ROLES.join(', ')}` };
  }

  const role = input.role as AppRole;
  let leadDomain: LeadDomain = 'None';
  if (role === 'team_lead') {
    if (!ACTIVE_DOMAINS.includes(input.leadDomain as ActiveDomain)) {
      return {
        ok: false,
        error: `team_lead must be bound to an active domain (${ACTIVE_DOMAINS.join(', ')}).`,
      };
    }
    leadDomain = input.leadDomain as LeadDomain;
  }

  return { ok: true, role, leadDomain, targetEmail };
}

export function validateEventForPublish(event: Partial<EventRecord>): { ok: true } | { ok: false; error: string } {
  const title = (event.title || '').trim();
  if (title.length < 5 || title.length > 120) {
    return { ok: false, error: 'Event title must be between 5 and 120 characters.' };
  }
  if (!event.category || event.category.trim().length < 2) {
    return { ok: false, error: 'Event category is required.' };
  }
  if (!event.domainScope || !ORGANIZATIONAL_DOMAINS.includes(event.domainScope)) {
    return { ok: false, error: 'Invalid domain scope.' };
  }
  if ((event.description || '').trim().length < 20) {
    return { ok: false, error: 'Event description must be at least 20 characters.' };
  }
  if ((event.longBio || '').trim().length < 50) {
    return { ok: false, error: 'Event longBio must be at least 50 characters.' };
  }
  if (!event.venue || event.venue.trim().length < 2) {
    return { ok: false, error: 'Venue is required.' };
  }
  if (!event.timeDisplay || event.timeDisplay.trim().length < 3) {
    return { ok: false, error: 'Time display is required.' };
  }
  const start = new Date(event.startDate || '').getTime();
  const end = new Date(event.endDate || '').getTime();
  const deadline = new Date(event.registrationDeadline || '').getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || Number.isNaN(deadline)) {
    return { ok: false, error: 'Valid startDate, endDate, and registrationDeadline ISO timestamps are required.' };
  }
  if (end < start) {
    return { ok: false, error: 'endDate cannot be earlier than startDate.' };
  }
  if (deadline > start) {
    return { ok: false, error: 'registrationDeadline must be on or before startDate.' };
  }
  const fee = Number(event.registrationFee ?? 0);
  if (!Number.isInteger(fee) || fee < 0 || fee > 100000) {
    return { ok: false, error: 'registrationFee must be a whole integer between 0 and 100000.' };
  }
  const cap = Number(event.maxCapacity ?? 0);
  if (!Number.isInteger(cap) || cap < 0) {
    return { ok: false, error: 'maxCapacity must be a non-negative integer (0 = unlimited).' };
  }
  if (isCommunityDayEvent(event) && (cap <= 0 || cap > COMMUNITY_DAY_MAX_CAPACITY)) {
    return {
      ok: false,
      error: `Community Day maximum seat capacity must be between 1 and ${COMMUNITY_DAY_MAX_CAPACITY} (${COMMUNITY_DAY_FREE_CAP} Free + ${COMMUNITY_DAY_PAID_CAP} Premium).`,
    };
  }
  if (event.externalRegistrationUrl && !isSafeHttpUrl(event.externalRegistrationUrl)) {
    return { ok: false, error: 'externalRegistrationUrl must be a valid HTTPS URL.' };
  }
  if (event.posterUrl && !isSafeHttpUrl(event.posterUrl)) {
    return { ok: false, error: 'posterUrl must be a valid HTTPS URL.' };
  }
  return { ok: true };
}

export function isValidCloudinaryProofUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('cloudinary.com');
  } catch {
    return false;
  }
}

export function validateParticipant(
  p: Partial<ParticipantDetails>,
  label = 'Participant',
  options?: { requireVitBhopal?: boolean }
): string | null {
  const fullName = (p.fullName || '').trim();
  const regNumber = (p.regNumber || '').trim();
  const email = normalizeEmail(p.email || '');
  const phone = (p.phone || '').trim();
  const branch = (p.branch || '').trim();
  const yearSemester = (p.yearSemester || '').trim();
  const department = (p.department || '').trim();

  if (fullName.length < 2 || fullName.length > 120) {
    return `${label} full name must be between 2 and 120 characters.`;
  }
  if (regNumber.length < 4 || regNumber.length > 32) {
    return `${label} registration/ID number must be between 4 and 32 characters.`;
  }
  if (!isValidEmail(email) || email.length > 160) {
    return `${label} valid official email is required.`;
  }
  if (options?.requireVitBhopal && !isVitBhopalEmail(email)) {
    return `${label} email must end with @vitbhopal.ac.in.`;
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return `${label} valid 10-digit phone number is required.`;
  }
  if (branch.length > 80) {
    return `${label} branch/major must be 80 characters or fewer.`;
  }
  if (yearSemester.length > 60) {
    return `${label} year/semester must be 60 characters or fewer.`;
  }
  if (department.length > 80) {
    return `${label} department must be 80 characters or fewer.`;
  }
  if (p.residenceType !== 'Hosteller' && p.residenceType !== 'Day Scholar') {
    return `${label} residence type must be Hosteller or Day Scholar.`;
  }
  return null;
}

export function validateApplicationSubmission(payload: Record<string, unknown>): { ok: true } | { ok: false; error: string } {
  // Security rule: explicitly reject any payload containing evaluation fields
  const forbiddenEvaluationKeys = [
    'reviewerNotes',
    'reviewer_notes',
    'interviewNotes',
    'interview_notes',
    'evaluationScore',
    'evaluation_score',
    'evaluatedByEmail',
    'evaluated_by_email',
  ];
  for (const key of forbiddenEvaluationKeys) {
    if (key in payload && payload[key] !== undefined && payload[key] !== null) {
      return { ok: false, error: `Security violation: evaluation field "${key}" cannot be supplied by applicant.` };
    }
  }
  if (payload.status && payload.status !== 'applied') {
    return { ok: false, error: 'Public applications must initialize with status "applied".' };
  }
  if (!isValidEmail(String(payload.email || ''))) {
    return { ok: false, error: 'Valid email is required.' };
  }
  if (!String(payload.fullName || '').trim()) {
    return { ok: false, error: 'Full name is required.' };
  }
  if (!String(payload.regNumber || '').trim()) {
    return { ok: false, error: 'Registration/ID number is required.' };
  }
  if (!ACTIVE_DOMAINS.includes(payload.primaryTeam as ActiveDomain)) {
    return { ok: false, error: 'Valid primary team is required.' };
  }
  if (
    payload.secondaryTeam &&
    !ACTIVE_DOMAINS.includes(payload.secondaryTeam as ActiveDomain)
  ) {
    return { ok: false, error: 'Invalid secondary team.' };
  }
  if (payload.secondaryTeam && payload.secondaryTeam === payload.primaryTeam) {
    return { ok: false, error: 'Secondary team must differ from primary team.' };
  }
  const sop = String(payload.statementOfPurpose || '').trim();
  if (sop.length < 20 || sop.length > 4000) {
    return { ok: false, error: 'Statement of purpose must be between 20 and 4000 characters.' };
  }
  for (const urlField of ['portfolioUrl', 'githubUrl', 'linkedinUrl', 'resumeUrl'] as const) {
    const val = String(payload[urlField] || '').trim();
    if (val && !isSafeHttpUrl(val)) {
      return { ok: false, error: `${urlField} must be a valid HTTPS URL.` };
    }
  }
  return { ok: true };
}

export function canRoleTransitionApplication(
  role: AppRole,
  nextStatus: ApplicationStatus
): boolean {
  if (role === 'super_admin') return true;
  if (role === 'team_lead') {
    return nextStatus === 'applied' || nextStatus === 'shortlisted' || nextStatus === 'interview';
  }
  return false;
}

export function validateFinanceTransactionInput(input: {
  type: FinanceType;
  amount: number;
  category: string;
  paymentMode: FinancePaymentMode;
  transactionDate: string;
  description: string;
}): string | null {
  if (input.type !== 'income' && input.type !== 'expense') {
    return 'Transaction type must be income or expense.';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return 'Transaction amount must be greater than 0.';
  }
  const allowedCats =
    input.type === 'income'
      ? (INCOME_CATEGORIES as readonly string[])
      : (EXPENSE_CATEGORIES as readonly string[]);
  if (!allowedCats.includes(input.category)) {
    return `Invalid ${input.type} category. Allowed: ${allowedCats.join(', ')}.`;
  }
  const allowedModes: FinancePaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Card', 'Requisition'];
  if (!allowedModes.includes(input.paymentMode)) {
    return 'Invalid payment mode.';
  }
  if (!input.transactionDate || Number.isNaN(new Date(input.transactionDate).getTime())) {
    return 'Valid transaction date is required.';
  }
  if (!input.description || input.description.trim().length < 3) {
    return 'Description must be at least 3 characters.';
  }
  return null;
}

export const SPONSOR_TIERS: readonly SponsorTier[] = [
  'Title Sponsor',
  'Track Partner',
  'Community Patron',
  'In-Kind / Swag Partner',
  'Custom Collaboration',
] as const;

export const SPONSOR_STATUSES: readonly SponsorStatus[] = [
  'new',
  'contacted',
  'negotiating',
  'confirmed',
  'declined',
] as const;

export function validateSponsorInquiry(input: {
  organizationName: string;
  contactName: string;
  email: string;
  tier: string;
  message: string;
}): string | null {
  if (!input.organizationName || input.organizationName.trim().length < 2) {
    return 'Organization / company name is required.';
  }
  if (!input.contactName || input.contactName.trim().length < 2) {
    return 'Contact person name is required.';
  }
  if (!isValidEmail(input.email)) {
    return 'Valid official email is required.';
  }
  if (!SPONSOR_TIERS.includes(input.tier as SponsorTier)) {
    return 'Invalid sponsorship tier.';
  }
  const msg = (input.message || '').trim();
  if (msg.length < 15 || msg.length > 4000) {
    return 'Please share between 15 and 4000 characters about how you would like to partner with us.';
  }
  return null;
}

/** Rewrites legacy AWS Cloud Community Day copy so UI & API never expose the old name. */
export function replaceLegacyCommunityDayCopy(text: string): string {
  return text
    .replace(/aws\s+cloud(?:\s+club)?\s+community\s+day/gi, 'AWS Student Community Day')
    .replace(/flagship\s+campus\s+cloud/gi, 'Flagship Campus Student');
}

function replaceLegacyPremiumPriceCopy(text: string): string {
  return text
    .replace(/INR\s*200/gi, `INR ${PREMIUM_PASS_PRICE_INR}`)
    .replace(/₹\s*200/g, `₹${PREMIUM_PASS_PRICE_INR}`);
}

export function isCommunityDayEvent(
  event?: Partial<Pick<EventRecord, 'id' | 'slug' | 'category'>> | null
): boolean {
  if (!event) return false;
  return (
    event.id === COMMUNITY_DAY_EVENT_ID ||
    event.category === 'Community Day' ||
    (typeof event.slug === 'string' && event.slug.includes('community-day'))
  );
}

export function resolvePremiumPassPrice(
  event?: Partial<Pick<EventRecord, 'id' | 'slug' | 'category' | 'registrationFee'>> | null
): number {
  const fee = Number(event?.registrationFee ?? 0);
  if (isCommunityDayEvent(event) && (fee <= 0 || fee === 200)) {
    return PREMIUM_PASS_PRICE_INR;
  }
  return fee > 0 ? fee : PREMIUM_PASS_PRICE_INR;
}

export function getEffectiveEventCapacity(
  event?: Partial<Pick<EventRecord, 'id' | 'slug' | 'category' | 'maxCapacity'>> | null
): number {
  const raw = Math.max(0, Number(event?.maxCapacity ?? 0));
  if (isCommunityDayEvent(event)) {
    return raw > 0 ? Math.min(raw, COMMUNITY_DAY_MAX_CAPACITY) : COMMUNITY_DAY_MAX_CAPACITY;
  }
  return raw;
}

export function normalizeEventPassPricing<T extends EventRecord>(event: T): T {
  const normalizedBase = {
    ...event,
    title: replaceLegacyCommunityDayCopy(event.title || ''),
    tagline: replaceLegacyCommunityDayCopy(event.tagline || ''),
    description: replaceLegacyCommunityDayCopy(event.description || ''),
    longBio: replaceLegacyCommunityDayCopy(event.longBio || ''),
    highlights: Array.isArray(event.highlights)
      ? event.highlights.map((h) => replaceLegacyCommunityDayCopy(h))
      : [],
  };
  if (!isCommunityDayEvent(normalizedBase)) return normalizedBase;
  const registrationFee = resolvePremiumPassPrice(normalizedBase);
  return {
    ...normalizedBase,
    maxCapacity: getEffectiveEventCapacity(normalizedBase),
    registrationFee,
    tagline: replaceLegacyPremiumPriceCopy(normalizedBase.tagline),
    highlights: normalizedBase.highlights.map((h) => replaceLegacyPremiumPriceCopy(h)),
  };
}

export function normalizeAnnouncementCopy<T extends AnnouncementRecord>(announcement: T): T {
  return {
    ...announcement,
    title: replaceLegacyCommunityDayCopy(announcement.title || ''),
    body: replaceLegacyCommunityDayCopy(announcement.body || ''),
  };
}

export function normalizeRecruitmentDomainCopy<T extends RecruitmentDomain>(domain: T): T {
  return {
    ...domain,
    tagline: replaceLegacyCommunityDayCopy(domain.tagline || ''),
    description: replaceLegacyCommunityDayCopy(domain.description || ''),
    questions: Array.isArray(domain.questions)
      ? domain.questions.map((q) => ({
          ...q,
          label: replaceLegacyCommunityDayCopy(q.label || ''),
          placeholder: q.placeholder ? replaceLegacyCommunityDayCopy(q.placeholder) : q.placeholder,
        }))
      : [],
  };
}
