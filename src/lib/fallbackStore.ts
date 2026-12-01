import {
  SEEDED_SUPER_ADMIN_EMAILS,
  type ActiveDomain,
  type ActivityLog,
  type AnnouncementRecord,
  type AppRole,
  type ApplicationRecord,
  type ApplicationStatus,
  type AuthenticatedActor,
  type ContactMessage,
  type EventRecord,
  type FinancePaymentMode,
  type FinanceTransaction,
  type FinanceType,
  type LeadDomain,
  type ParticipantDetails,
  type RecruitmentDomain,
  type RegistrationMode,
  type RegistrationRecord,
  type SponsorInquiry,
  type SponsorStatus,
  type SponsorTier,
  type SystemSettings,
  type UserRoleRecord,
} from '../shared/types';
import {
  canRoleTransitionApplication,
  generateApplicationCode,
  generateRegistrationCode,
  generateSponsorCode,
  normalizeEmail,
  slugify,
  validateApplicationSubmission,
  validateEventForPublish,
  validateFinanceTransactionInput,
  validateParticipant,
  validateRoleAssignmentInput,
  validateSponsorInquiry,
} from '../shared/validators';

const STORAGE_KEY = 'awssbg_vitb_fallback_v1';

interface FallbackDatabase {
  settings: SystemSettings;
  announcements: AnnouncementRecord[];
  userRoles: UserRoleRecord[];
  events: EventRecord[];
  registrations: RegistrationRecord[];
  recruitmentDomains: RecruitmentDomain[];
  applications: ApplicationRecord[];
  financeTransactions: FinanceTransaction[];
  sponsorInquiries: SponsorInquiry[];
  contactMessages: ContactMessage[];
  activityLogs: ActivityLog[];
  demoSessionEmail: string | null;
}

function uuid(): string {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function daysFromNow(days: number, extraHours = 0): string {
  return new Date(Date.now() + days * 86400000 + extraHours * 3600000).toISOString();
}

function createInitialDb(): FallbackDatabase {
  const now = new Date().toISOString();
  const adminRoles: UserRoleRecord[] = [
    {
      id: uuid(),
      userId: 'seed-admin-1',
      email: 'neelpandeyofficial@gmail.com',
      fullName: 'Neel Pandey',
      role: 'super_admin',
      leadDomain: 'None',
      title: 'Platform Super Admin',
      isActive: true,
      assignedByEmail: 'system@awssbg.vitb',
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
    {
      id: uuid(),
      userId: 'seed-admin-2',
      email: 'neel.24bce10303@vitbhopal.ac.in',
      fullName: 'Neel Pandey (VITB)',
      role: 'super_admin',
      leadDomain: 'None',
      title: 'Executive Super Admin',
      isActive: true,
      assignedByEmail: 'system@awssbg.vitb',
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
    {
      id: uuid(),
      userId: 'seed-admin-3',
      email: 'arsh.24bce10568@vitbhopal.ac.in',
      fullName: 'Arsh Bakshi',
      role: 'super_admin',
      leadDomain: 'None',
      title: 'Executive Super Admin',
      isActive: true,
      assignedByEmail: 'system@awssbg.vitb',
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
    {
      id: uuid(),
      userId: 'seed-admin-4',
      email: 'ayushman.24bce10404@vitbhopal.ac.in',
      fullName: 'Ayushman',
      role: 'super_admin',
      leadDomain: 'None',
      title: 'Executive Super Admin',
      isActive: true,
      assignedByEmail: 'system@awssbg.vitb',
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
    {
      id: uuid(),
      userId: 'seed-faculty-1',
      email: 'faculty.coordinator@vitbhopal.ac.in',
      fullName: 'Dr. Faculty Coordinator',
      role: 'faculty_coordinator',
      leadDomain: 'None',
      title: 'Institutional Oversight Coordinator',
      isActive: true,
      assignedByEmail: 'neelpandeyofficial@gmail.com',
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
    {
      id: uuid(),
      userId: 'seed-lead-1',
      email: 'tech.lead@vitbhopal.ac.in',
      fullName: 'Technical Domain Lead',
      role: 'team_lead',
      leadDomain: 'Technical',
      title: 'Technical Lead',
      isActive: true,
      assignedByEmail: 'neelpandeyofficial@gmail.com',
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
    {
      id: uuid(),
      userId: 'seed-member-1',
      email: 'student.member@vitbhopal.ac.in',
      fullName: 'General Club Member',
      role: 'member',
      leadDomain: 'None',
      title: 'Member',
      isActive: false,
      assignedByEmail: null,
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
  ];

  const events: EventRecord[] = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      slug: 'aws-student-community-day-vitb',
      title: 'AWS Student Community Day',
      tagline: 'Flagship Campus Cloud Summit with Global AWS Advocates',
      category: 'Community Day',
      status: 'published',
      domainScope: 'Technical',
      startDate: daysFromNow(21),
      endDate: daysFromNow(21, 4),
      timeDisplay: '10:00 AM - 2:00 PM IST',
      venue: 'VIT Bhopal Auditorium & Cloud Labs',
      mode: 'In-Person',
      speaker: 'Eric Hanchett, Eric Johnson, Nick Coult & Sheen Brisals',
      speakersList: [
        'Eric Hanchett – Sr. Developer Advocate, AWS',
        'Eric Johnson – Principal Developer Advocate, AWS',
        'Nick Coult – Director, Serverless, AWS',
        'Sheen Brisals – AWS Serverless Hero',
      ],
      highlights: [
        'Keynotes by global AWS Developer Advocates',
        'Hands-on cloud architecture booths & swag',
        'Networking with AWS Community Builders & Heroes',
      ],
      description:
        'Join students and professionals to learn the latest in AWS Cloud, with workshops, networking, and insights from global AWS experts.',
      longBio:
        'AWS Student Community Day VIT Bhopal brings together student builders, AWS Heroes, and Principal Developer Advocates for a full-spectrum cloud experience covering serverless architectures, generative AI, and cloud-native engineering.',
      maxCapacity: 350,
      currentRegistrations: 0,
      registrationDeadline: daysFromNow(19),
      isRegistrationOpen: true,
      externalRegistrationUrl: null,
      registrationFee: 0,
      posterUrl: null,
      createdByUid: 'seed-admin-1',
      createdByEmail: 'neelpandeyofficial@gmail.com',
      createdByName: 'Neel Pandey',
      createdAt: now,
      updatedAt: now,
      publishedAt: now,
      archivedAt: null,
      version: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      slug: 'serverless-architectures-with-lambda',
      title: 'Serverless Architectures with Lambda',
      tagline: 'Hands-On REST API Deployment with Lambda, API Gateway & DynamoDB',
      category: 'Workshop',
      status: 'published',
      domainScope: 'Technical',
      startDate: daysFromNow(30),
      endDate: daysFromNow(30, 3),
      timeDisplay: '2:00 PM - 5:00 PM IST',
      venue: 'AB-1 Seminar Hall 204, VIT Bhopal',
      mode: 'In-Person',
      speaker: 'AWS SBG Technical Lead Team',
      speakersList: ['AWS SBG Core Technical Leads'],
      highlights: [
        'Includes a live demo deploying a RESTful API in real-time and hands-on troubleshooting tips.',
        'Light refreshments will be provided. Attendees also receive exclusive access to a Lambda cheat sheet.',
      ],
      description:
        'Dive into building serverless applications using AWS Lambda, API Gateway, and DynamoDB with real-time deployment.',
      longBio:
        'This practical workshop guides participants from zero to production-ready serverless APIs using AWS Lambda, Amazon API Gateway, and Amazon DynamoDB, including IAM least-privilege roles, cold-start optimization, and CloudWatch observability.',
      maxCapacity: 120,
      currentRegistrations: 0,
      registrationDeadline: daysFromNow(28),
      isRegistrationOpen: true,
      externalRegistrationUrl: null,
      registrationFee: 0,
      posterUrl: null,
      createdByUid: 'seed-admin-1',
      createdByEmail: 'neelpandeyofficial@gmail.com',
      createdByName: 'Neel Pandey',
      createdAt: now,
      updatedAt: now,
      publishedAt: now,
      archivedAt: null,
      version: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      slug: 'aws-solutions-architect-study-group',
      title: 'AWS Solutions Architect Study Group',
      tagline: 'Weekly Guided Certification Track for SAA-C03',
      category: 'Study Group',
      status: 'published',
      domainScope: 'AI & Data Science',
      startDate: daysFromNow(38),
      endDate: daysFromNow(38, 2),
      timeDisplay: 'Weekly Saturdays | 5:00 PM IST',
      venue: 'Hybrid — VIT Bhopal & Virtual Discord',
      mode: 'Hybrid',
      speaker: 'Certified AWS Student Builders',
      speakersList: ['AWS Certified Solutions Architects (SBG Mentors)'],
      highlights: [
        'Access a shared repository of practice exams and study guides curated by certified architects.',
        'Virtual participation available with dedicated Q&A support between sessions.',
      ],
      description:
        'Prepare for the AWS Solutions Architect Associate certification with guided weekly study sessions and practice labs.',
      longBio:
        'A structured 6-week peer cohort designed to help students master VPC networking, IAM, S3, EC2 auto-scaling, high-availability databases, and AWS Well-Architected Framework principles toward earning the AWS SAA-C03 credential.',
      maxCapacity: 0,
      currentRegistrations: 0,
      registrationDeadline: daysFromNow(36),
      isRegistrationOpen: true,
      externalRegistrationUrl: null,
      registrationFee: 0,
      posterUrl: null,
      createdByUid: 'seed-admin-1',
      createdByEmail: 'neelpandeyofficial@gmail.com',
      createdByName: 'Neel Pandey',
      createdAt: now,
      updatedAt: now,
      publishedAt: now,
      archivedAt: null,
      version: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      slug: 'cloud-builders-genai-bootcamp',
      title: 'GenAI & Bedrock Cloud Bootcamp',
      tagline: 'Full-Day Paid Intensive Lab with Official Sandbox Credits & Certificate',
      category: 'Bootcamp',
      status: 'published',
      domainScope: 'AI & Data Science',
      startDate: daysFromNow(45),
      endDate: daysFromNow(45, 6),
      timeDisplay: '9:30 AM - 3:30 PM IST',
      venue: 'VIT Bhopal Innovation Lab',
      mode: 'In-Person',
      speaker: 'AWS AI & Cloud Mentors',
      speakersList: ['AWS SBG AI & Data Science Leads'],
      highlights: [
        'Dedicated AWS sandbox account credits included',
        'Build & deploy a production RAG chatbot on Amazon Bedrock',
        'Verified completion certificate & swags',
      ],
      description:
        'Build and deploy production Generative AI applications using Amazon Bedrock, Knowledge Bases, and serverless Python APIs.',
      longBio:
        'An intensive hands-on bootcamp covering foundation model orchestration on Amazon Bedrock, vector retrieval pipelines, guardrails, cost optimization, and live deployment on AWS Lambda + React.',
      maxCapacity: 80,
      currentRegistrations: 0,
      registrationDeadline: daysFromNow(42),
      isRegistrationOpen: true,
      externalRegistrationUrl: null,
      registrationFee: 199,
      posterUrl: null,
      createdByUid: 'seed-admin-1',
      createdByEmail: 'neelpandeyofficial@gmail.com',
      createdByName: 'Neel Pandey',
      createdAt: now,
      updatedAt: now,
      publishedAt: now,
      archivedAt: null,
      version: 1,
    },
  ];

  const recruitmentDomains: RecruitmentDomain[] = [
    {
      id: 'Technical',
      name: 'Technical',
      tagline: 'Cloud Infrastructure, Serverless, DevOps & Full-Stack',
      description:
        'Architect scalable AWS solutions, run hands-on cloud labs, build automation tools, and mentor peers on EC2, Lambda, Docker, and CI/CD.',
      requiredSkills: ['AWS Core Services', 'Linux / Git', 'Node.js / Python / TypeScript', 'Docker / CI-CD'],
      isOpen: true,
      questions: [
        {
          id: 'tech_project',
          label: 'Link or describe your best cloud/software project',
          type: 'textarea',
          required: true,
          placeholder: 'Describe architecture, AWS services or stack used...',
        },
        {
          id: 'tech_aws_exp',
          label: 'Which AWS services have you experimented with?',
          type: 'text',
          required: true,
          placeholder: 'e.g., EC2, S3, Lambda, DynamoDB',
        },
      ],
      sortOrder: 1,
      updatedAt: now,
    },
    {
      id: 'AI & Data Science',
      name: 'AI & Data Science',
      tagline: 'Amazon Bedrock, SageMaker, GenAI & MLOps',
      description:
        'Build Generative AI workflows, RAG pipelines, and ML models using Amazon SageMaker, Bedrock, and modern Python ML ecosystems.',
      requiredSkills: ['Python', 'PyTorch / Scikit-learn', 'LLMs & Prompt Engineering', 'AWS Bedrock / SageMaker'],
      isOpen: true,
      questions: [
        {
          id: 'ai_model',
          label: 'Describe an AI/ML problem or GenAI workflow you built or want to build',
          type: 'textarea',
          required: true,
        },
        {
          id: 'ai_notebook',
          label: 'Kaggle / HuggingFace / Colab Link (optional)',
          type: 'url',
          required: false,
        },
      ],
      sortOrder: 2,
      updatedAt: now,
    },
    {
      id: 'Design & Media',
      name: 'Design & Media',
      tagline: 'Visual Identity, Motion Graphics, UI/UX & Video',
      description:
        'Craft the comic-verse dark visual identity of AWS SBG VITB across event posters, reels, motion graphics, and digital product UI.',
      requiredSkills: ['Figma', 'Illustrator / Photoshop', 'Premiere Pro / After Effects', 'UI Systems'],
      isOpen: true,
      questions: [
        {
          id: 'design_portfolio',
          label: 'Behance / Dribbble / Figma / Drive Portfolio URL',
          type: 'url',
          required: true,
        },
        {
          id: 'design_tools',
          label: 'Primary design & editing tools you master',
          type: 'text',
          required: true,
        },
      ],
      sortOrder: 3,
      updatedAt: now,
    },
    {
      id: 'Content & Editorial',
      name: 'Content & Editorial',
      tagline: 'Technical Blogs, Documentation, Copy & Storytelling',
      description:
        'Author AWS deep-dive guides, speaker spotlights, social copy, newsletters, and crisp event narratives for the builder community.',
      requiredSkills: ['Technical Writing', 'Social Copywriting', 'Research', 'Editorial Strategy'],
      isOpen: true,
      questions: [
        {
          id: 'content_sample',
          label: 'Link to a blog post, Medium article, or writing sample',
          type: 'url',
          required: false,
        },
        {
          id: 'content_pitch',
          label: 'Write a 3-line promotional hook for an AWS Serverless Hackathon',
          type: 'textarea',
          required: true,
        },
      ],
      sortOrder: 4,
      updatedAt: now,
    },
    {
      id: 'Management & PR',
      name: 'Management & PR',
      tagline: 'Operations, Sponsorships, Speaker Relations & Community',
      description:
        'Lead event logistics, sponsor outreach, university coordination, and speaker hospitality for 500+ attendee flagship summits.',
      requiredSkills: ['Event Operations', 'Sponsorship Outreach', 'Public Speaking', 'Team Coordination'],
      isOpen: true,
      questions: [
        {
          id: 'pr_scenario',
          label: 'How would you pitch a tech startup to sponsor an AWS Student Community Day?',
          type: 'textarea',
          required: true,
        },
        {
          id: 'pr_experience',
          label: 'Prior event management or outreach experience',
          type: 'text',
          required: false,
        },
      ],
      sortOrder: 5,
      updatedAt: now,
    },
  ];

  const financeTransactions: FinanceTransaction[] = [
    {
      id: uuid(),
      sheetId: 'general',
      sheetName: 'General Club Treasury',
      eventId: null,
      type: 'income',
      amount: 25000,
      category: 'Grant',
      paymentMode: 'Bank Transfer',
      transactionRef: 'AWS-UG-GRANT-2026',
      transactionDate: now.slice(0, 10),
      description: 'AWS Cloud Club Annual Community Grant',
      addedByEmail: 'neelpandeyofficial@gmail.com',
      attachmentUrl: '',
      attachmentPath: '',
      sponsorInquiryId: null,
      createdAt: now,
    },
    {
      id: uuid(),
      sheetId: '11111111-1111-4111-8111-111111111101',
      sheetName: 'AWS Student Community Day',
      eventId: '11111111-1111-4111-8111-111111111101',
      type: 'expense',
      amount: 4500,
      category: 'Marketing',
      paymentMode: 'UPI',
      transactionRef: 'UPI-BANNER-8841',
      transactionDate: now.slice(0, 10),
      description: 'Stage backdrop & campus standees printing',
      addedByEmail: 'neelpandeyofficial@gmail.com',
      attachmentUrl: '',
      attachmentPath: '',
      sponsorInquiryId: null,
      createdAt: now,
    },
  ];

  return {
    settings: {
      id: 'global',
      organizationName: 'AWS Student Builder Group — VIT Bhopal',
      organizationShort: 'AWSSBG',
      isHiringOpen: true,
      hiringDeadline: daysFromNow(45),
      showAnnouncement: true,
      announcementHeadline: 'AWS SBG VIT Bhopal Core Recruitment & Upcoming Cloud Workshops are LIVE!',
      announcementCtaLabel: 'Apply / Register',
      announcementCtaTarget: 'recruitment',
      contactEmail: 'aws@vitbhopal.ac.in',
      paymentCurrency: 'INR',
      sponsorDeckUrl: '',
      updatedAt: now,
      updatedByEmail: 'neelpandeyofficial@gmail.com',
      version: 1,
    },
    announcements: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        title: 'AWS SBG VIT Bhopal Core Recruitment & Upcoming Cloud Workshops are LIVE!',
        body: 'Apply for Technical, AI & Data Science, Design, Content, or Management & PR teams before the deadline.',
        badge: 'LIVE',
        ctaLabel: 'Apply / Register',
        ctaTarget: 'recruitment',
        isActive: true,
        priority: 10,
        expiresAt: null,
        createdByEmail: 'neelpandeyofficial@gmail.com',
        createdAt: now,
        updatedAt: now,
      },
    ],
    userRoles: adminRoles,
    events,
    registrations: [],
    recruitmentDomains,
    applications: [],
    financeTransactions,
    sponsorInquiries: [],
    contactMessages: [],
    activityLogs: [
      {
        id: uuid(),
        timestamp: now,
        actorEmail: 'system@awssbg.vitb',
        actorName: 'System Bootstrap',
        actorRole: 'system',
        actionType: 'SEED_INITIAL_DATA',
        targetModule: 'system_settings',
        targetEntityId: 'global',
        details: { superAdminsSeeded: SEEDED_SUPER_ADMIN_EMAILS.length },
      },
    ],
    demoSessionEmail: null,
  };
}

let inMemoryDb: FallbackDatabase | null = null;

function loadDb(): FallbackDatabase {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FallbackDatabase;
        if (!Array.isArray(parsed.announcements)) {
          parsed.announcements = createInitialDb().announcements;
        }
        return parsed;
      }
    } catch {
      // fall back to in-memory
    }
  }
  if (!inMemoryDb) {
    inMemoryDb = createInitialDb();
    saveDb(inMemoryDb);
  }
  return inMemoryDb;
}

function saveDb(db: FallbackDatabase): void {
  inMemoryDb = db;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors
    }
  }
}

function logAudit(
  db: FallbackDatabase,
  actor: { email: string; name: string; role: string },
  actionType: string,
  targetModule: string,
  targetEntityId: string,
  details: Record<string, unknown> = {}
) {
  db.activityLogs.unshift({
    id: uuid(),
    timestamp: new Date().toISOString(),
    actorEmail: normalizeEmail(actor.email),
    actorName: actor.name,
    actorRole: actor.role,
    actionType,
    targetModule,
    targetEntityId,
    details,
  });
}

export const fallbackStore = {
  reset(): void {
    const fresh = createInitialDb();
    saveDb(fresh);
  },

  demoSignIn(email: string): AuthenticatedActor {
    const db = loadDb();
    const norm = normalizeEmail(email);
    db.demoSessionEmail = norm;
    let roleRec = db.userRoles.find((r) => r.email === norm);
    if (!roleRec) {
      const isSeeded = SEEDED_SUPER_ADMIN_EMAILS.includes(norm);
      const now = new Date().toISOString();
      roleRec = {
        id: uuid(),
        userId: `demo-${norm}`,
        email: norm,
        fullName: norm.split('@')[0],
        role: isSeeded ? 'super_admin' : 'member',
        leadDomain: 'None',
        title: isSeeded ? 'Executive Super Admin' : 'Member',
        isActive: isSeeded,
        assignedByEmail: isSeeded ? 'system@awssbg.vitb' : null,
        createdAt: now,
        updatedAt: now,
        version: 1,
      };
      db.userRoles.push(roleRec);
    }
    saveDb(db);
    return this.getCurrentActor()!;
  },

  demoSignOut(): void {
    const db = loadDb();
    db.demoSessionEmail = null;
    saveDb(db);
  },

  getCurrentActor(): AuthenticatedActor | null {
    const db = loadDb();
    if (!db.demoSessionEmail) return null;
    const email = normalizeEmail(db.demoSessionEmail);
    const rec = db.userRoles.find((r) => r.email === email);
    const activeRole: AppRole = rec && rec.isActive ? rec.role : SEEDED_SUPER_ADMIN_EMAILS.includes(email) ? 'super_admin' : 'member';
    return {
      uid: rec?.userId || `demo-${email}`,
      email,
      name: rec?.fullName || email.split('@')[0],
      role: activeRole,
      leadDomain: activeRole === 'team_lead' ? rec?.leadDomain || 'None' : 'None',
      title: rec?.title || 'Member',
      claimsVerified: true,
    };
  },

  listRoles(actor: AuthenticatedActor): UserRoleRecord[] {
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      throw new Error('Forbidden: role roster requires super_admin or faculty_coordinator.');
    }
    return loadDb().userRoles;
  },

  assignRole(
    actor: AuthenticatedActor,
    input: { targetEmail: string; role: string; leadDomain: string; title?: string }
  ): UserRoleRecord {
    if (actor.role !== 'super_admin') throw new Error('Forbidden: only super_admin can assign roles.');
    const db = loadDb();
    const target = db.userRoles.find((r) => r.email === normalizeEmail(input.targetEmail));
    const check = validateRoleAssignmentInput({
      callerEmail: actor.email,
      callerUid: actor.uid,
      targetEmail: input.targetEmail,
      targetUid: target?.userId ?? null,
      role: input.role,
      leadDomain: input.leadDomain,
    });
    if (!check.ok) throw new Error(check.error);
    if (!target) {
      throw new Error('Target user must sign in at least once before role assignment.');
    }

    const now = new Date().toISOString();
    target.role = check.role;
    target.leadDomain = check.leadDomain;
    target.title = (input.title || '').trim() || check.role;
    target.isActive = check.role !== 'member';
    target.assignedByEmail = actor.email;
    target.updatedAt = now;
    target.version += 1;

    logAudit(
      db,
      actor,
      check.role === 'member' ? 'REVOKE_ROLE' : 'ASSIGN_ROLE',
      'user_roles',
      target.id,
      { targetEmail: target.email, role: target.role, leadDomain: target.leadDomain }
    );
    saveDb(db);
    return target;
  },

  getSettings(): SystemSettings {
    return loadDb().settings;
  },

  updateSettings(actor: AuthenticatedActor, patch: Partial<SystemSettings>): SystemSettings {
    if (actor.role !== 'super_admin') throw new Error('Forbidden: super_admin only.');
    const db = loadDb();
    db.settings = {
      ...db.settings,
      ...patch,
      id: 'global',
      updatedAt: new Date().toISOString(),
      updatedByEmail: actor.email,
      version: db.settings.version + 1,
    };
    logAudit(db, actor, 'UPDATE_SYSTEM_SETTINGS', 'system_settings', 'global', patch as Record<string, unknown>);
    saveDb(db);
    return db.settings;
  },

  getEvents(actor: AuthenticatedActor | null): EventRecord[] {
    const db = loadDb();
    if (!actor || actor.role === 'member') {
      return db.events.filter((e) => e.status === 'published');
    }
    if (actor.role === 'team_lead') {
      return db.events.filter(
        (e) => e.status === 'published' || (actor.leadDomain !== 'None' && e.domainScope === actor.leadDomain)
      );
    }
    return db.events;
  },

  createDraftEvent(actor: AuthenticatedActor, payload: Partial<EventRecord>): EventRecord {
    if (actor.role !== 'super_admin' && actor.role !== 'team_lead') {
      throw new Error('Forbidden: read-only / unauthorized.');
    }
    const domainScope = (payload.domainScope || actor.leadDomain || 'None') as LeadDomain;
    if (actor.role === 'team_lead' && (actor.leadDomain === 'None' || domainScope !== actor.leadDomain)) {
      throw new Error('team_lead can only create draft events in their own leadDomain.');
    }
    const check = validateEventForPublish({ ...payload, domainScope });
    if (!check.ok) throw new Error(check.error);

    const db = loadDb();
    const now = new Date().toISOString();
    const ev: EventRecord = {
      id: uuid(),
      slug: `${slugify(payload.title || 'event')}-${Math.random().toString(36).slice(2, 6)}`,
      title: String(payload.title).trim(),
      tagline: String(payload.tagline || '').trim(),
      category: String(payload.category || 'Workshop').trim(),
      status: 'draft',
      domainScope,
      startDate: String(payload.startDate),
      endDate: String(payload.endDate),
      timeDisplay: String(payload.timeDisplay || '10:00 AM IST'),
      venue: String(payload.venue || 'VIT Bhopal'),
      mode: payload.mode || 'In-Person',
      speaker: String(payload.speaker || ''),
      speakersList: payload.speakersList || [],
      highlights: payload.highlights || [],
      description: String(payload.description).trim(),
      longBio: String(payload.longBio).trim(),
      maxCapacity: Number(payload.maxCapacity ?? 0),
      currentRegistrations: 0,
      registrationDeadline: String(payload.registrationDeadline || payload.startDate),
      isRegistrationOpen: false,
      externalRegistrationUrl: payload.externalRegistrationUrl || null,
      registrationFee: Number(payload.registrationFee ?? 0),
      posterUrl: payload.posterUrl || null,
      createdByUid: actor.uid,
      createdByEmail: actor.email,
      createdByName: actor.name,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
      archivedAt: null,
      version: 1,
    };
    db.events.push(ev);
    logAudit(db, actor, 'CREATE_EVENT_DRAFT', 'events', ev.id, { title: ev.title });
    saveDb(db);
    return ev;
  },

  updateEventContent(
    actor: AuthenticatedActor,
    eventId: string,
    patch: Partial<EventRecord>
  ): EventRecord {
    if (actor.role !== 'super_admin' && actor.role !== 'team_lead') {
      throw new Error('Forbidden.');
    }
    const db = loadDb();
    const idx = db.events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw new Error('Event not found.');
    const existing = db.events[idx];

    if (actor.role === 'team_lead') {
      if (existing.domainScope !== actor.leadDomain || existing.status !== 'draft') {
        throw new Error('team_lead can only edit draft events in their own leadDomain.');
      }
    }

    // Strip immutable fields
    const {
      status: _s,
      createdByUid: _cu,
      createdByEmail: _ce,
      createdAt: _ca,
      currentRegistrations: _cr,
      publishedAt: _pa,
      archivedAt: _aa,
      ...allowed
    } = patch;

    const merged: EventRecord = {
      ...existing,
      ...allowed,
      domainScope: actor.role === 'super_admin' ? allowed.domainScope ?? existing.domainScope : existing.domainScope,
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
    };
    const check = validateEventForPublish(merged);
    if (!check.ok) throw new Error(check.error);

    db.events[idx] = merged;
    logAudit(db, actor, 'UPDATE_EVENT_CONTENT', 'events', eventId, { title: merged.title });
    saveDb(db);
    return merged;
  },

  transitionEventLifecycle(
    actor: AuthenticatedActor,
    eventId: string,
    action: 'publish' | 'unpublish' | 'archive' | 'delete'
  ): EventRecord | { deleted: true } {
    if (actor.role !== 'super_admin') {
      throw new Error('Forbidden: only super_admin can run lifecycle transitions.');
    }
    const db = loadDb();
    const idx = db.events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw new Error('Event not found.');
    const ev = db.events[idx];
    const now = new Date().toISOString();

    if (action === 'delete') {
      db.events.splice(idx, 1);
      logAudit(db, actor, 'DELETE_EVENT', 'events', eventId, { title: ev.title });
      saveDb(db);
      return { deleted: true };
    }
    if (action === 'publish') {
      const check = validateEventForPublish(ev);
      if (!check.ok) throw new Error(check.error);
      ev.status = 'published';
      ev.publishedAt = ev.publishedAt || now;
      ev.isRegistrationOpen = true;
    } else if (action === 'unpublish') {
      if (ev.status !== 'published') throw new Error('Unpublish only allowed from published.');
      ev.status = 'draft';
      ev.isRegistrationOpen = false;
    } else if (action === 'archive') {
      ev.status = 'archived';
      ev.archivedAt = now;
      ev.isRegistrationOpen = false;
    }
    ev.updatedAt = now;
    ev.version += 1;
    logAudit(db, actor, `${action.toUpperCase()}_EVENT`, 'events', eventId, { title: ev.title, status: ev.status });
    saveDb(db);
    return ev;
  },

  registerForEvent(payload: {
    eventId: string;
    registrationMode: RegistrationMode;
    teamName?: string;
    teamSize?: number;
    teammates?: ParticipantDetails[];
  } & ParticipantDetails): {
    paymentRequired: boolean;
    registration: RegistrationRecord;
    checkout?: { orderId: string; amountPaise: number; currency: string; testMode: boolean; eventTitle: string };
  } {
    const db = loadDb();
    const ev = db.events.find((e) => e.id === payload.eventId);
    if (!ev) throw new Error('Event not found.');
    if (ev.status !== 'published' || !ev.isRegistrationOpen) {
      throw new Error('Registrations are closed for this event.');
    }
    if (new Date(ev.registrationDeadline).getTime() < Date.now()) {
      throw new Error('Registration deadline has passed.');
    }

    const err = validateParticipant(payload, 'Leader');
    if (err) throw new Error(err);

    const email = normalizeEmail(payload.email);
    const dup = db.registrations.find(
      (r) =>
        r.eventId === ev.id &&
        r.email === email &&
        (r.registrationStatus === 'confirmed' || r.registrationStatus === 'waitlisted')
    );
    if (dup) throw new Error('This email is already registered for this event.');

    const mode = payload.registrationMode === 'team' ? 'team' : 'individual';
    const teammates = mode === 'team' ? payload.teammates || [] : [];
    const teamSize = mode === 'team' ? payload.teamSize || teammates.length + 1 : 1;
    if (mode === 'team') {
      if (!payload.teamName || payload.teamName.trim().length < 2) {
        throw new Error('Team name is required.');
      }
      for (let i = 0; i < teammates.length; i++) {
        const te = validateParticipant(teammates[i], `Teammate ${i + 1}`);
        if (te) throw new Error(te);
      }
    }

    const now = new Date().toISOString();
    const code = generateRegistrationCode(db.settings.organizationShort, ev.category, mode);

    if (ev.registrationFee === 0) {
      const hasSeat = ev.maxCapacity === 0 || ev.currentRegistrations < ev.maxCapacity;
      if (hasSeat) {
        ev.currentRegistrations += 1;
        ev.version += 1;
      }
      const reg: RegistrationRecord = {
        id: uuid(),
        registrationCode: code,
        eventId: ev.id,
        eventTitle: ev.title,
        registrationMode: mode,
        teamName: mode === 'team' ? payload.teamName!.trim() : null,
        teamSize,
        fullName: payload.fullName.trim(),
        regNumber: payload.regNumber.trim().toUpperCase(),
        email,
        phone: payload.phone.trim(),
        branch: payload.branch.trim(),
        yearSemester: payload.yearSemester.trim(),
        department: payload.department.trim(),
        residenceType: payload.residenceType,
        teammates,
        registrationStatus: hasSeat ? 'confirmed' : 'waitlisted',
        paymentStatus: 'free',
        amountInr: 0,
        gatewayOrderId: null,
        gatewayPaymentId: null,
        gatewaySignature: null,
        checkedIn: false,
        checkedInAt: null,
        checkedInBy: null,
        confirmedAt: hasSeat ? now : null,
        paidAt: null,
        createdAt: now,
        updatedAt: now,
        version: 1,
      };
      db.registrations.unshift(reg);
      saveDb(db);
      return { paymentRequired: false, registration: reg };
    }

    // Paid event
    if (ev.maxCapacity > 0 && ev.currentRegistrations >= ev.maxCapacity) {
      throw new Error('This paid event is at full capacity (waitlist disabled for paid events).');
    }

    const orderId = `order_sim_${Math.random().toString(16).slice(2, 10)}`;
    const reg: RegistrationRecord = {
      id: uuid(),
      registrationCode: code,
      eventId: ev.id,
      eventTitle: ev.title,
      registrationMode: mode,
      teamName: mode === 'team' ? payload.teamName!.trim() : null,
      teamSize,
      fullName: payload.fullName.trim(),
      regNumber: payload.regNumber.trim().toUpperCase(),
      email,
      phone: payload.phone.trim(),
      branch: payload.branch.trim(),
      yearSemester: payload.yearSemester.trim(),
      department: payload.department.trim(),
      residenceType: payload.residenceType,
      teammates,
      registrationStatus: 'pending_payment',
      paymentStatus: 'pending',
      amountInr: ev.registrationFee,
      gatewayOrderId: orderId,
      gatewayPaymentId: null,
      gatewaySignature: null,
      checkedIn: false,
      checkedInAt: null,
      checkedInBy: null,
      confirmedAt: null,
      paidAt: null,
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    db.registrations.unshift(reg);
    saveDb(db);
    return {
      paymentRequired: true,
      registration: reg,
      checkout: {
        orderId,
        amountPaise: ev.registrationFee * 100,
        currency: 'INR',
        testMode: true,
        eventTitle: ev.title,
      },
    };
  },

  confirmPaidRegistration(registrationId: string, orderId: string, paymentId: string): {
    alreadyConfirmed: boolean;
    registration: RegistrationRecord;
  } {
    const db = loadDb();
    const reg = db.registrations.find((r) => r.id === registrationId);
    if (!reg) throw new Error('Registration not found.');
    if (reg.gatewayOrderId !== orderId) throw new Error('Order ID mismatch.');
    if (reg.paymentStatus === 'paid' && reg.registrationStatus === 'confirmed') {
      return { alreadyConfirmed: true, registration: reg };
    }
    const now = new Date().toISOString();
    reg.paymentStatus = 'paid';
    reg.registrationStatus = 'confirmed';
    reg.gatewayPaymentId = paymentId;
    reg.gatewaySignature = 'sandbox_verified';
    reg.paidAt = now;
    reg.confirmedAt = now;
    reg.updatedAt = now;
    reg.version += 1;

    const ev = db.events.find((e) => e.id === reg.eventId);
    if (ev) {
      ev.currentRegistrations += 1;
      ev.version += 1;
    }
    logAudit(
      db,
      { email: reg.email, name: reg.fullName, role: 'member' },
      'CONFIRM_PAYMENT',
      'registrations',
      reg.id,
      { registrationCode: reg.registrationCode, amountInr: reg.amountInr }
    );
    saveDb(db);
    return { alreadyConfirmed: false, registration: reg };
  },

  lookupRegistration(idOrCode: string): RegistrationRecord | null {
    const db = loadDb();
    const q = idOrCode.trim();
    return (
      db.registrations.find(
        (r) => r.id === q || r.registrationCode.toUpperCase() === q.toUpperCase()
      ) || null
    );
  },

  listRegistrations(actor: AuthenticatedActor): RegistrationRecord[] {
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      throw new Error('Forbidden.');
    }
    return loadDb().registrations;
  },

  toggleCheckIn(actor: AuthenticatedActor, regId: string, checkedIn: boolean): RegistrationRecord {
    if (actor.role !== 'super_admin' && actor.role !== 'team_lead') throw new Error('Forbidden.');
    const db = loadDb();
    const reg = db.registrations.find((r) => r.id === regId);
    if (!reg) throw new Error('Registration not found.');
    reg.checkedIn = checkedIn;
    reg.checkedInAt = checkedIn ? new Date().toISOString() : null;
    reg.checkedInBy = checkedIn ? actor.email : null;
    logAudit(db, actor, checkedIn ? 'CHECKIN_ATTENDEE' : 'UNDO_CHECKIN', 'registrations', reg.id, {
      registrationCode: reg.registrationCode,
    });
    saveDb(db);
    return reg;
  },

  cancelAndPromoteWaitlist(
    actor: AuthenticatedActor,
    regId: string,
    reason?: string
  ): { registration: RegistrationRecord; promoted: RegistrationRecord | null } {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const reg = db.registrations.find((r) => r.id === regId);
    if (!reg) throw new Error('Registration not found.');
    const wasConfirmed = reg.registrationStatus === 'confirmed';
    reg.registrationStatus = 'cancelled';
    reg.updatedAt = new Date().toISOString();
    reg.version += 1;

    const ev = db.events.find((e) => e.id === reg.eventId);
    let promoted: RegistrationRecord | null = null;
    if (wasConfirmed && ev) {
      ev.currentRegistrations = Math.max(0, ev.currentRegistrations - 1);
      if (ev.registrationFee === 0) {
        const waitlisted = db.registrations
          .filter((r) => r.eventId === ev.id && r.registrationStatus === 'waitlisted')
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
        if (waitlisted) {
          waitlisted.registrationStatus = 'confirmed';
          waitlisted.confirmedAt = new Date().toISOString();
          waitlisted.version += 1;
          ev.currentRegistrations += 1;
          promoted = waitlisted;
          logAudit(db, actor, 'PROMOTE_WAITLIST', 'registrations', waitlisted.id, {
            registrationCode: waitlisted.registrationCode,
          });
        }
      }
    }
    logAudit(db, actor, 'CANCEL_REGISTRATION', 'registrations', reg.id, {
      registrationCode: reg.registrationCode,
      reason: reason || '',
    });
    saveDb(db);
    return { registration: reg, promoted };
  },

  getRecruitmentDomains(): RecruitmentDomain[] {
    return loadDb().recruitmentDomains;
  },

  submitApplication(payload: Record<string, any>): ApplicationRecord {
    const db = loadDb();
    if (!db.settings.isHiringOpen) throw new Error('Recruitment is currently closed.');
    const check = validateApplicationSubmission(payload);
    if (!check.ok) throw new Error(check.error);

    const email = normalizeEmail(payload.email);
    if (db.applications.some((a) => a.email === email)) {
      throw new Error('An application with this email already exists.');
    }

    const primaryTeam = payload.primaryTeam as ActiveDomain;
    const secondaryTeam = (payload.secondaryTeam || null) as ActiveDomain | null;
    const teams: ActiveDomain[] = secondaryTeam ? [primaryTeam, secondaryTeam] : [primaryTeam];
    const now = new Date().toISOString();
    const app: ApplicationRecord = {
      id: uuid(),
      applicationCode: generateApplicationCode(),
      fullName: String(payload.fullName).trim(),
      regNumber: String(payload.regNumber).trim().toUpperCase(),
      email,
      phone: String(payload.phone || '').trim(),
      branch: String(payload.branch || '').trim(),
      yearSemester: String(payload.yearSemester || '').trim(),
      primaryTeam,
      secondaryTeam,
      teams,
      portfolioUrl: String(payload.portfolioUrl || '').trim(),
      githubUrl: String(payload.githubUrl || '').trim(),
      linkedinUrl: String(payload.linkedinUrl || '').trim(),
      statementOfPurpose: String(payload.statementOfPurpose).trim(),
      resumeUrl: String(payload.resumeUrl || '').trim(),
      resumePath: String(payload.resumePath || '').trim(),
      domainAnswers: payload.domainAnswers || {},
      status: 'applied',
      reviewerNotes: '',
      interviewNotes: '',
      evaluationScore: null,
      evaluatedByEmail: null,
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    db.applications.unshift(app);
    saveDb(db);
    return app;
  },

  listApplications(actor: AuthenticatedActor): ApplicationRecord[] {
    if (actor.role === 'member') throw new Error('Forbidden.');
    const db = loadDb();
    if (actor.role === 'team_lead') {
      if (actor.leadDomain === 'None') return [];
      return db.applications.filter((a) => a.teams.includes(actor.leadDomain as ActiveDomain));
    }
    return db.applications;
  },

  evaluateApplication(
    actor: AuthenticatedActor,
    appId: string,
    patch: {
      status?: ApplicationStatus;
      reviewerNotes?: string;
      interviewNotes?: string;
      evaluationScore?: number | null;
    }
  ): ApplicationRecord {
    if (actor.role !== 'super_admin' && actor.role !== 'team_lead') throw new Error('Forbidden.');
    const db = loadDb();
    const app = db.applications.find((a) => a.id === appId);
    if (!app) throw new Error('Application not found.');
    if (actor.role === 'team_lead' && !app.teams.includes(actor.leadDomain as ActiveDomain)) {
      throw new Error('Forbidden: candidate is outside your leadDomain.');
    }
    if (patch.status && !canRoleTransitionApplication(actor.role, patch.status)) {
      throw new Error(`Forbidden: ${actor.role} cannot set status "${patch.status}".`);
    }

    if (typeof patch.reviewerNotes === 'string') app.reviewerNotes = patch.reviewerNotes;
    if (typeof patch.interviewNotes === 'string') app.interviewNotes = patch.interviewNotes;
    if (patch.evaluationScore !== undefined) app.evaluationScore = patch.evaluationScore;
    if (patch.status) app.status = patch.status;
    app.evaluatedByEmail = actor.email;
    app.updatedAt = new Date().toISOString();
    app.version += 1;

    logAudit(db, actor, 'EVALUATE_APPLICATION', 'applications', app.id, {
      applicationCode: app.applicationCode,
      status: app.status,
    });
    saveDb(db);
    return app;
  },

  getFinanceData(actor: AuthenticatedActor) {
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      throw new Error('Forbidden.');
    }
    const db = loadDb();
    const sheetMap = new Map<
      string,
      { sheetId: string; sheetName: string; eventId: string | null; totalIncome: number; totalExpense: number; netBalance: number; count: number }
    >();
    sheetMap.set('general', {
      sheetId: 'general',
      sheetName: 'General Club Treasury',
      eventId: null,
      totalIncome: 0,
      totalExpense: 0,
      netBalance: 0,
      count: 0,
    });
    for (const ev of db.events) {
      sheetMap.set(ev.id, {
        sheetId: ev.id,
        sheetName: ev.title,
        eventId: ev.id,
        totalIncome: 0,
        totalExpense: 0,
        netBalance: 0,
        count: 0,
      });
    }
    let totalIncome = 0;
    let totalExpense = 0;
    for (const tx of db.financeTransactions) {
      if (!sheetMap.has(tx.sheetId)) {
        sheetMap.set(tx.sheetId, {
          sheetId: tx.sheetId,
          sheetName: tx.sheetName,
          eventId: tx.eventId,
          totalIncome: 0,
          totalExpense: 0,
          netBalance: 0,
          count: 0,
        });
      }
      const s = sheetMap.get(tx.sheetId)!;
      if (tx.type === 'income') {
        s.totalIncome += tx.amount;
        totalIncome += tx.amount;
      } else {
        s.totalExpense += tx.amount;
        totalExpense += tx.amount;
      }
      s.netBalance = s.totalIncome - s.totalExpense;
      s.count += 1;
    }
    return {
      transactions: db.financeTransactions,
      sheets: Array.from(sheetMap.values()),
      summary: { totalIncome, totalExpense, netBalance: totalIncome - totalExpense },
    };
  },

  addFinanceTransaction(
    actor: AuthenticatedActor,
    input: {
      sheetId: string;
      type: FinanceType;
      amount: number;
      category: string;
      paymentMode: FinancePaymentMode;
      transactionRef?: string;
      transactionDate: string;
      description: string;
      attachmentUrl?: string;
      sponsorInquiryId?: string | null;
    }
  ): FinanceTransaction {
    if (actor.role !== 'super_admin') throw new Error('Forbidden: super_admin only.');
    const err = validateFinanceTransactionInput(input);
    if (err) throw new Error(err);

    const db = loadDb();
    const ev = input.sheetId !== 'general' ? db.events.find((e) => e.id === input.sheetId) : null;
    const tx: FinanceTransaction = {
      id: uuid(),
      sheetId: input.sheetId || 'general',
      sheetName: ev ? ev.title : 'General Club Treasury',
      eventId: ev ? ev.id : null,
      type: input.type,
      amount: Number(input.amount),
      category: input.category,
      paymentMode: input.paymentMode,
      transactionRef: (input.transactionRef || '').trim(),
      transactionDate: input.transactionDate.slice(0, 10),
      description: input.description.trim(),
      addedByEmail: actor.email,
      attachmentUrl: input.attachmentUrl || '',
      attachmentPath: '',
      sponsorInquiryId: input.sponsorInquiryId || null,
      createdAt: new Date().toISOString(),
    };
    db.financeTransactions.unshift(tx);
    logAudit(db, actor, 'ADD_FINANCE_TRANSACTION', 'finance', tx.id, {
      sheetName: tx.sheetName,
      type: tx.type,
      amount: tx.amount,
    });
    saveDb(db);
    return tx;
  },

  deleteFinanceTransaction(actor: AuthenticatedActor, txId: string): void {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const idx = db.financeTransactions.findIndex((t) => t.id === txId);
    if (idx === -1) throw new Error('Transaction not found.');
    const [removed] = db.financeTransactions.splice(idx, 1);
    logAudit(db, actor, 'DELETE_FINANCE_TRANSACTION', 'finance', txId, {
      amount: removed.amount,
      description: removed.description,
    });
    saveDb(db);
  },

  submitSponsorInquiry(input: {
    organizationName: string;
    contactName: string;
    email: string;
    phone?: string;
    websiteOrLinkedin?: string;
    tier: SponsorTier;
    budgetRange?: string;
    eventInterest?: string;
    message: string;
  }): SponsorInquiry {
    const err = validateSponsorInquiry(input);
    if (err) throw new Error(err);
    const db = loadDb();
    const now = new Date().toISOString();
    const inquiry: SponsorInquiry = {
      id: uuid(),
      inquiryCode: generateSponsorCode(),
      organizationName: input.organizationName.trim(),
      contactName: input.contactName.trim(),
      email: normalizeEmail(input.email),
      phone: (input.phone || '').trim(),
      websiteOrLinkedin: (input.websiteOrLinkedin || '').trim(),
      tier: input.tier,
      budgetRange: (input.budgetRange || '').trim(),
      eventInterest: (input.eventInterest || 'General Club Partnership').trim(),
      message: input.message.trim(),
      status: 'new',
      internalNotes: '',
      pledgedAmount: null,
      syncedFinanceTxId: null,
      handledByEmail: null,
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    db.sponsorInquiries.unshift(inquiry);
    saveDb(db);
    return inquiry;
  },

  listSponsors(actor: AuthenticatedActor): SponsorInquiry[] {
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') throw new Error('Forbidden.');
    return loadDb().sponsorInquiries;
  },

  updateSponsor(
    actor: AuthenticatedActor,
    id: string,
    patch: { status?: SponsorStatus; internalNotes?: string; pledgedAmount?: number | null; syncToFinance?: boolean }
  ): SponsorInquiry {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const sp = db.sponsorInquiries.find((s) => s.id === id);
    if (!sp) throw new Error('Sponsor inquiry not found.');

    if (patch.status) sp.status = patch.status;
    if (typeof patch.internalNotes === 'string') sp.internalNotes = patch.internalNotes;
    if (patch.pledgedAmount !== undefined) sp.pledgedAmount = patch.pledgedAmount;
    sp.handledByEmail = actor.email;
    sp.updatedAt = new Date().toISOString();
    sp.version += 1;

    if (patch.syncToFinance && !sp.syncedFinanceTxId) {
      if (!sp.pledgedAmount || sp.pledgedAmount <= 0) {
        throw new Error('Set a positive pledgedAmount before syncing to Finance.');
      }
      const tx = this.addFinanceTransaction(actor, {
        sheetId: 'general',
        type: 'income',
        amount: sp.pledgedAmount,
        category: 'Sponsorship',
        paymentMode: 'Bank Transfer',
        transactionRef: sp.inquiryCode,
        transactionDate: new Date().toISOString().slice(0, 10),
        description: `Sponsorship (${sp.tier}) — ${sp.organizationName}`,
        sponsorInquiryId: sp.id,
      });
      sp.syncedFinanceTxId = tx.id;
      sp.status = 'confirmed';
    }
    logAudit(db, actor, 'UPDATE_SPONSOR_INQUIRY', 'sponsors', sp.id, { status: sp.status });
    saveDb(db);
    return sp;
  },

  deleteSponsor(actor: AuthenticatedActor, id: string): void {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const idx = db.sponsorInquiries.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Sponsor inquiry not found.');
    const [removed] = db.sponsorInquiries.splice(idx, 1);
    logAudit(db, actor, 'DELETE_SPONSOR_INQUIRY', 'sponsors', id, { organizationName: removed.organizationName });
    saveDb(db);
  },

  listAnnouncements(includeInactive = false): AnnouncementRecord[] {
    const list = loadDb().announcements || [];
    return (includeInactive ? list : list.filter((a) => a.isActive))
      .slice()
      .sort((a, b) => b.priority - a.priority || b.createdAt.localeCompare(a.createdAt));
  },

  createAnnouncement(
    actor: AuthenticatedActor,
    input: Partial<AnnouncementRecord> & { title: string }
  ): AnnouncementRecord {
    if (actor.role !== 'super_admin') throw new Error('Forbidden: super_admin only.');
    const db = loadDb();
    const now = new Date().toISOString();
    const rec: AnnouncementRecord = {
      id: uuid(),
      title: input.title.trim(),
      body: (input.body || '').trim(),
      badge: (input.badge || 'Announcement').trim(),
      ctaLabel: (input.ctaLabel || 'Explore').trim(),
      ctaTarget: input.ctaTarget || 'events',
      isActive: input.isActive !== false,
      priority: Number(input.priority ?? 1),
      expiresAt: input.expiresAt || null,
      createdByEmail: actor.email,
      createdAt: now,
      updatedAt: now,
    };
    db.announcements.unshift(rec);
    logAudit(db, actor, 'CREATE_ANNOUNCEMENT', 'announcements', rec.id, { title: rec.title });
    saveDb(db);
    return rec;
  },

  updateAnnouncement(
    actor: AuthenticatedActor,
    id: string,
    patch: Partial<AnnouncementRecord>
  ): AnnouncementRecord {
    if (actor.role !== 'super_admin') throw new Error('Forbidden: super_admin only.');
    const db = loadDb();
    const item = db.announcements.find((a) => a.id === id);
    if (!item) throw new Error('Announcement not found.');
    Object.assign(item, patch, { updatedAt: new Date().toISOString() });
    logAudit(db, actor, 'UPDATE_ANNOUNCEMENT', 'announcements', id, patch as Record<string, unknown>);
    saveDb(db);
    return item;
  },

  deleteAnnouncement(actor: AuthenticatedActor, id: string): void {
    if (actor.role !== 'super_admin') throw new Error('Forbidden: super_admin only.');
    const db = loadDb();
    const idx = db.announcements.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Announcement not found.');
    const [removed] = db.announcements.splice(idx, 1);
    logAudit(db, actor, 'DELETE_ANNOUNCEMENT', 'announcements', id, { title: removed.title });
    saveDb(db);
  },

  overrideRegistration(
    actor: AuthenticatedActor,
    regId: string,
    patch: { registrationStatus?: RegistrationRecord['registrationStatus']; paymentStatus?: RegistrationRecord['paymentStatus']; reason?: string }
  ): RegistrationRecord {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const reg = db.registrations.find((r) => r.id === regId);
    if (!reg) throw new Error('Registration not found.');
    if (patch.registrationStatus) reg.registrationStatus = patch.registrationStatus;
    if (patch.paymentStatus) reg.paymentStatus = patch.paymentStatus;
    reg.updatedAt = new Date().toISOString();
    reg.version += 1;
    const ev = db.events.find((e) => e.id === reg.eventId);
    if (ev) {
      ev.currentRegistrations = db.registrations.filter(
        (r) => r.eventId === ev.id && r.registrationStatus === 'confirmed'
      ).length;
    }
    logAudit(db, actor, 'OVERRIDE_REGISTRATION_STATUS', 'registrations', regId, patch as Record<string, unknown>);
    saveDb(db);
    return reg;
  },

  deleteApplication(actor: AuthenticatedActor, appId: string): void {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const idx = db.applications.findIndex((a) => a.id === appId);
    if (idx === -1) throw new Error('Application not found.');
    const [removed] = db.applications.splice(idx, 1);
    logAudit(db, actor, 'DELETE_APPLICATION', 'applications', appId, { applicationCode: removed.applicationCode });
    saveDb(db);
  },

  updateRecruitmentDomain(
    actor: AuthenticatedActor,
    domainId: string,
    patch: Partial<RecruitmentDomain>
  ): RecruitmentDomain {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const dom = db.recruitmentDomains.find((d) => d.id === domainId);
    if (!dom) throw new Error('Domain not found.');
    Object.assign(dom, patch, { updatedAt: new Date().toISOString() });
    logAudit(db, actor, 'UPDATE_RECRUITMENT_DOMAIN', 'recruitment_domains', domainId, patch as Record<string, unknown>);
    saveDb(db);
    return dom;
  },

  updateContactStatus(
    actor: AuthenticatedActor,
    id: string,
    status: ContactMessage['status']
  ): ContactMessage {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const msg = db.contactMessages.find((m) => m.id === id);
    if (!msg) throw new Error('Message not found.');
    msg.status = status;
    msg.repliedByEmail = actor.email;
    msg.updatedAt = new Date().toISOString();
    logAudit(db, actor, 'UPDATE_CONTACT_STATUS', 'contact_messages', id, { status });
    saveDb(db);
    return msg;
  },

  deleteContactMessage(actor: AuthenticatedActor, id: string): void {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const idx = db.contactMessages.findIndex((m) => m.id === id);
    if (idx !== -1) {
      db.contactMessages.splice(idx, 1);
      logAudit(db, actor, 'DELETE_CONTACT_MESSAGE', 'contact_messages', id, {});
      saveDb(db);
    }
  },

  deleteAuditLog(actor: AuthenticatedActor, id: string): void {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    const idx = db.activityLogs.findIndex((l) => l.id === id);
    if (idx !== -1) {
      db.activityLogs.splice(idx, 1);
      saveDb(db);
    }
  },

  submitContactMessage(input: { fullName: string; email: string; subject: string; message: string }): ContactMessage {
    if (!input.fullName.trim() || !input.email.includes('@') || input.message.trim().length < 10) {
      throw new Error('Please fill valid name, email, subject, and message (10+ chars).');
    }
    const db = loadDb();
    const now = new Date().toISOString();
    const msg: ContactMessage = {
      id: uuid(),
      fullName: input.fullName.trim(),
      email: normalizeEmail(input.email),
      subject: input.subject.trim() || 'General Inquiry',
      message: input.message.trim(),
      status: 'unread',
      repliedByEmail: null,
      createdAt: now,
      updatedAt: now,
    };
    db.contactMessages.unshift(msg);
    saveDb(db);
    return msg;
  },

  listContactMessages(actor: AuthenticatedActor): ContactMessage[] {
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') throw new Error('Forbidden.');
    return loadDb().contactMessages;
  },

  getAuditLogs(actor: AuthenticatedActor): ActivityLog[] {
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') throw new Error('Forbidden.');
    return loadDb().activityLogs;
  },

  getOversight(actor: AuthenticatedActor) {
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') throw new Error('Forbidden.');
    const db = loadDb();
    let hostellers = 0;
    let dayScholars = 0;
    let teamCount = 0;
    let individualCount = 0;
    let checkedInCount = 0;
    for (const r of db.registrations) {
      if (r.registrationStatus === 'cancelled') continue;
      if (r.registrationMode === 'team') teamCount += 1;
      else individualCount += 1;
      if (r.checkedIn) checkedInCount += 1;
      if (r.residenceType === 'Hosteller') hostellers += 1;
      else dayScholars += 1;
      for (const m of r.teammates) {
        if (m.residenceType === 'Hosteller') hostellers += 1;
        else dayScholars += 1;
      }
    }
    const totalIncome = db.financeTransactions.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount, 0);
    const totalExpense = db.financeTransactions.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0);

    return {
      events: {
        total: db.events.length,
        published: db.events.filter((e) => e.status === 'published').length,
        draft: db.events.filter((e) => e.status === 'draft').length,
        archived: db.events.filter((e) => e.status === 'archived').length,
      },
      registrations: {
        total: db.registrations.length,
        confirmed: db.registrations.filter((r) => r.registrationStatus === 'confirmed').length,
        waitlisted: db.registrations.filter((r) => r.registrationStatus === 'waitlisted').length,
        teamCount,
        individualCount,
        hostellers,
        dayScholars,
        checkedInCount,
      },
      recruitment: {
        total: db.applications.length,
        applied: db.applications.filter((a) => a.status === 'applied').length,
        shortlisted: db.applications.filter((a) => a.status === 'shortlisted').length,
        interview: db.applications.filter((a) => a.status === 'interview').length,
        selected: db.applications.filter((a) => a.status === 'selected').length,
        rejected: db.applications.filter((a) => a.status === 'rejected').length,
      },
      finance: {
        totalIncome,
        totalExpense,
        netBalance: totalIncome - totalExpense,
        transactionCount: db.financeTransactions.length,
      },
      sponsors: {
        total: db.sponsorInquiries.length,
        confirmed: db.sponsorInquiries.filter((s) => s.status === 'confirmed').length,
        negotiating: db.sponsorInquiries.filter((s) => s.status === 'negotiating').length,
      },
      activeRoleHolders: db.userRoles.filter((r) => r.isActive).length,
    };
  },

  exportBackup(actor: AuthenticatedActor) {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const db = loadDb();
    logAudit(db, actor, 'EXPORT_BACKUP_SNAPSHOT', 'backup', 'snapshot', {});
    saveDb(db);
    return {
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      exportedBy: actor.email,
      collections: {
        systemSettings: [db.settings],
        userRoles: db.userRoles,
        events: db.events,
        registrations: db.registrations,
        recruitmentDomains: db.recruitmentDomains,
        applications: db.applications,
        financeTransactions: db.financeTransactions,
        sponsorInquiries: db.sponsorInquiries,
        contactMessages: db.contactMessages,
        activityLogs: db.activityLogs,
      },
    };
  },

  restoreBackup(actor: AuthenticatedActor, snapshot: { collections?: Record<string, any[]> }) {
    if (actor.role !== 'super_admin') throw new Error('Forbidden.');
    const cols = snapshot?.collections;
    if (!cols) throw new Error('Invalid snapshot.');
    const db = loadDb();
    let restoredSettings = false;
    let insertedFinance = 0;
    let skippedFinance = 0;
    if (Array.isArray(cols.systemSettings) && cols.systemSettings.length > 0) {
      db.settings = { ...db.settings, ...cols.systemSettings[0], id: 'global' };
      restoredSettings = true;
    }
    if (Array.isArray(cols.financeTransactions)) {
      const existingIds = new Set(db.financeTransactions.map((t) => t.id));
      for (const tx of cols.financeTransactions) {
        if (!tx.id || existingIds.has(tx.id)) {
          skippedFinance += 1;
          continue;
        }
        db.financeTransactions.push(tx);
        insertedFinance += 1;
      }
    }
    const skippedProtectedCollections = ['events', 'registrations', 'applications', 'userRoles'];
    logAudit(db, actor, 'RESTORE_BACKUP_SNAPSHOT', 'backup', 'snapshot', {
      restoredSettings,
      insertedFinance,
      skippedFinance,
      skippedProtectedCollections,
    });
    saveDb(db);
    return { restoredSettings, insertedFinance, skippedFinance, skippedProtectedCollections };
  },
};
