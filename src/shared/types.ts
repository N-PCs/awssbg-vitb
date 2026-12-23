export type AppRole = 'super_admin' | 'faculty_coordinator' | 'team_lead' | 'member';

export const ALLOWED_ROLES: readonly AppRole[] = [
  'super_admin',
  'faculty_coordinator',
  'team_lead',
  'member',
] as const;

export type LeadDomain =
  | 'Technical'
  | 'AI & Data Science'
  | 'Design & Media'
  | 'Content & Editorial'
  | 'Management & PR'
  | 'None';

export const ORGANIZATIONAL_DOMAINS: readonly LeadDomain[] = [
  'Technical',
  'AI & Data Science',
  'Design & Media',
  'Content & Editorial',
  'Management & PR',
  'None',
] as const;

export const ACTIVE_DOMAINS = [
  'Technical',
  'AI & Data Science',
  'Design & Media',
  'Content & Editorial',
  'Management & PR',
] as const;

export type ActiveDomain = (typeof ACTIVE_DOMAINS)[number];

export const SEEDED_SUPER_ADMIN_EMAILS: readonly string[] = [
  'neelpandeyofficial@gmail.com',
  'neel.24bce10303@vitbhopal.ac.in',
  'arsh.24bce10568@vitbhopal.ac.in',
  'ayushman.24bce10404@vitbhopal.ac.in',
] as const;

export const COMMUNITY_DAY_EVENT_ID = '11111111-1111-4111-8111-111111111101';
export const COMMUNITY_DAY_MAX_CAPACITY = 350;
export const COMMUNITY_DAY_FREE_CAP = 200;
export const COMMUNITY_DAY_PAID_CAP = 150;
export const PREMIUM_PASS_PRICE_INR = 249;
export const DEFAULT_PAYMENT_QR_URL = '/qr.jpeg';
export const DEFAULT_PAYMENT_UPI_ID = 'awssbg1@indianbk';

export interface AuthenticatedActor {
  uid: string;
  email: string;
  name: string;
  role: AppRole;
  leadDomain: LeadDomain;
  title: string;
  claimsVerified: boolean;
}

export interface UserRoleRecord {
  id: string;
  userId: string | null;
  email: string;
  fullName: string;
  role: AppRole;
  leadDomain: LeadDomain;
  title: string;
  isActive: boolean;
  assignedByEmail: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface SystemSettings {
  id: 'global';
  organizationName: string;
  organizationShort: string;
  isHiringOpen: boolean;
  hiringDeadline: string | null;
  showAnnouncement: boolean;
  announcementHeadline: string;
  announcementCtaLabel: string;
  announcementCtaTarget: string;
  contactEmail: string;
  paymentCurrency: string;
  paymentQrUrl: string;
  paymentUpiId: string;
  paymentUpiName: string;
  sponsorDeckUrl: string;
  premiumPassPrice: number;
  isPremiumPassOpen: boolean;
  isFreePassOpen: boolean;
  isPremiumQueueOpen: boolean;
  isShopOpen: boolean;
  updatedAt: string;
  updatedByEmail: string | null;
  version: number;
}

export type AnnouncementTarget = 'events' | 'community-day' | 'recruitment' | 'sponsors' | 'contact' | 'about' | 'home';

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  badge: string;
  ctaLabel: string;
  ctaTarget: AnnouncementTarget;
  isActive: boolean;
  priority: number;
  expiresAt: string | null;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export type EventStatus = 'draft' | 'published' | 'archived';
export type EventMode = 'In-Person' | 'Online' | 'Hybrid';

export interface EventRecord {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  category: string;
  status: EventStatus;
  domainScope: LeadDomain;
  startDate: string;
  endDate: string;
  timeDisplay: string;
  venue: string;
  mode: EventMode;
  speaker: string;
  speakersList: string[];
  highlights: string[];
  description: string;
  longBio: string;
  maxCapacity: number;
  currentRegistrations: number;
  registrationDeadline: string;
  isRegistrationOpen: boolean;
  externalRegistrationUrl: string | null;
  registrationFee: number;
  posterUrl: string | null;
  createdByUid: string | null;
  createdByEmail: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  archivedAt: string | null;
  version: number;
}

export type RegistrationMode = 'individual' | 'team';
export type PassType = 'free' | 'paid';
export type RegistrationStatus =
  | 'confirmed'
  | 'pending_verification'
  | 'on_hold'
  | 'revoked'
  | 'waitlisted'
  | 'cancelled';
export type PaymentStatus = 'free' | 'pending' | 'paid' | 'failed' | 'refunded';
export type ResidenceType = 'Hosteller' | 'Day Scholar';

export interface ParticipantDetails {
  fullName: string;
  regNumber: string;
  email: string;
  phone: string;
  branch: string;
  yearSemester: string;
  department: string;
  residenceType: ResidenceType;
}

export interface RegistrationRecord extends ParticipantDetails {
  id: string;
  registrationCode: string;
  eventId: string;
  eventTitle: string;
  registrationMode: RegistrationMode;
  passType: PassType;
  passLabel: string;
  teamName: string | null;
  teamSize: number;
  teammates: ParticipantDetails[];
  registrationStatus: RegistrationStatus;
  paymentStatus: PaymentStatus;
  amountInr: number;
  paymentProofUrl: string;
  paymentProofPublicId: string;
  transactionRef: string;
  adminNotes: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  checkedInBy: string | null;
  confirmedAt: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface PublicTicketVerification {
  registrationCode: string;
  eventTitle: string;
  passType: PassType;
  passLabel: string;
  registrationMode: RegistrationMode;
  registrationStatus: RegistrationStatus;
  paymentStatus: PaymentStatus;
  maskedName: string;
  maskedRegNumber: string;
  checkedIn: boolean;
  confirmedAt: string | null;
  createdAt: string;
}

export interface DomainQuestion {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'url';
  required: boolean;
  placeholder?: string;
}

export interface RecruitmentDomain {
  id: ActiveDomain;
  name: string;
  tagline: string;
  description: string;
  requiredSkills: string[];
  isOpen: boolean;
  questions: DomainQuestion[];
  sortOrder: number;
  updatedAt: string;
}

export type ApplicationStatus = 'applied' | 'shortlisted' | 'interview' | 'selected' | 'rejected';

export interface ApplicationRecord {
  id: string;
  applicationCode: string;
  fullName: string;
  regNumber: string;
  email: string;
  phone: string;
  branch: string;
  yearSemester: string;
  primaryTeam: ActiveDomain;
  secondaryTeam: ActiveDomain | null;
  teams: ActiveDomain[];
  portfolioUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  statementOfPurpose: string;
  resumeUrl: string;
  resumePath: string;
  domainAnswers: Record<string, string>;
  status: ApplicationStatus;
  reviewerNotes: string;
  interviewNotes: string;
  evaluationScore: number | null;
  evaluatedByEmail: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export type FinanceType = 'income' | 'expense';
export type FinancePaymentMode = 'UPI' | 'Bank Transfer' | 'Cash' | 'Card' | 'Requisition';

export const INCOME_CATEGORIES = [
  'Registration Fee',
  'Sponsorship',
  'Grant',
  'Merchandise',
  'Other',
] as const;

export const EXPENSE_CATEGORIES = [
  'Venue',
  'Food',
  'Prizes',
  'Marketing',
  'Logistics',
  'Misc',
] as const;

export interface FinanceTransaction {
  id: string;
  sheetId: string;
  sheetName: string;
  eventId: string | null;
  type: FinanceType;
  amount: number;
  category: string;
  paymentMode: FinancePaymentMode;
  transactionRef: string;
  transactionDate: string;
  description: string;
  addedByEmail: string;
  attachmentUrl: string;
  attachmentPath: string;
  sponsorInquiryId: string | null;
  createdAt: string;
}

export type SponsorTier =
  | 'Title Sponsor'
  | 'Track Partner'
  | 'Community Patron'
  | 'In-Kind / Swag Partner'
  | 'Custom Collaboration';

export type SponsorStatus = 'new' | 'contacted' | 'negotiating' | 'confirmed' | 'declined';

export interface SponsorInquiry {
  id: string;
  inquiryCode: string;
  organizationName: string;
  contactName: string;
  email: string;
  phone: string;
  websiteOrLinkedin: string;
  tier: SponsorTier;
  budgetRange: string;
  eventInterest: string;
  message: string;
  status: SponsorStatus;
  internalNotes: string;
  pledgedAmount: number | null;
  syncedFinanceTxId: string | null;
  handledByEmail: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'replied' | 'archived';
  repliedByEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actorEmail: string;
  actorName: string;
  actorRole: string;
  actionType: string;
  targetModule: string;
  targetEntityId: string;
  details: Record<string, unknown>;
}

export type PremiumQueueStatus = 'waiting' | 'invited' | 'converted' | 'removed';

export interface PremiumQueueRecord {
  id: string;
  eventId: string;
  fullName: string;
  regNumber: string;
  email: string;
  phone: string;
  branch: string;
  yearSemester: string;
  department: string;
  residenceType: string;
  alreadyPaid: boolean;
  transactionRef: string;
  paymentProofUrl: string;
  status: PremiumQueueStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PremiumQueuePublicSummary {
  isOpen: boolean;
  waitingCount: number;
  alreadyPaidCount: number;
  myEntry: {
    id: string;
    status: PremiumQueueStatus;
    position: number | null;
    alreadyPaid: boolean;
    transactionRef: string;
    createdAt: string;
  } | null;
}

export type ShopOrderStatus = 'pending' | 'confirmed' | 'collected' | 'cancelled';

export interface ShopOrderItemEntry {
  itemId: string;
  itemName: string;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export interface ShopOrderRecord {
  id: string;
  orderCode: string;
  fullName: string;
  email: string;
  regNumber: string;
  itemId: string;
  itemName: string;
  items: ShopOrderItemEntry[];
  quantity: number;
  size: string;
  unitPriceInr: number;
  totalInr: number;
  transactionRef: string;
  paymentProofUrl: string;
  paymentProofPublicId: string;
  status: ShopOrderStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
