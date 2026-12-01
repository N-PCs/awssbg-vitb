import type {
  ActivityLog,
  AnnouncementRecord,
  ApplicationRecord,
  ApplicationStatus,
  AuthenticatedActor,
  ContactMessage,
  EventRecord,
  FinancePaymentMode,
  FinanceTransaction,
  FinanceType,
  RecruitmentDomain,
  RegistrationMode,
  RegistrationRecord,
  ParticipantDetails,
  SponsorInquiry,
  SponsorStatus,
  SponsorTier,
  SystemSettings,
  UserRoleRecord,
} from '../shared/types';
import { fallbackStore } from './fallbackStore';
import { getSupabaseClient, isSupabaseClientConfigured } from './supabaseClient';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { 'Content-Type': 'application/json' };
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json as T;
}

export const apiClient = {
  isLiveBackend(): boolean {
    return isSupabaseClientConfigured();
  },

  async signInWithGoogle(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured; use Demo Sign-In below.');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  },

  async signInWithMagicLink(email: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured; use Demo Sign-In below.');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) throw error;
  },

  async signInWithPassword(email: string, password: string): Promise<AuthenticatedActor | null> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return fallbackStore.demoSignIn(email);
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
    return this.getCurrentActor();
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      fallbackStore.demoSignOut();
      return;
    }
    await supabase.auth.signOut();
  },

  async refreshPermissions(): Promise<AuthenticatedActor | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return fallbackStore.getCurrentActor();
    await supabase.auth.refreshSession();
    return this.getCurrentActor();
  },

  async getCurrentActor(): Promise<AuthenticatedActor | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return fallbackStore.getCurrentActor();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return null;
    const res = await apiFetch<{ ok: true; actor: AuthenticatedActor }>('/api/auth');
    return res.actor;
  },

  async getSettings(): Promise<SystemSettings> {
    if (!isSupabaseClientConfigured()) return fallbackStore.getSettings();
    const res = await apiFetch<{ ok: true; settings: SystemSettings }>('/api/settings');
    return res.settings;
  },

  async updateSettings(patch: Partial<SystemSettings>): Promise<SystemSettings> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updateSettings(fallbackStore.getCurrentActor()!, patch);
    }
    const res = await apiFetch<{ ok: true; settings: SystemSettings }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return res.settings;
  },

  async getEvents(): Promise<EventRecord[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.getEvents(fallbackStore.getCurrentActor());
    const res = await apiFetch<{ ok: true; events: EventRecord[] }>('/api/events');
    return res.events;
  },

  async createDraftEvent(payload: Partial<EventRecord>): Promise<EventRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.createDraftEvent(fallbackStore.getCurrentActor()!, payload);
    }
    const res = await apiFetch<{ ok: true; event: EventRecord }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.event;
  },

  async updateEventContent(id: string, patch: Partial<EventRecord>): Promise<EventRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updateEventContent(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; event: EventRecord }>('/api/events', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...patch }),
    });
    return res.event;
  },

  async transitionEventLifecycle(
    id: string,
    lifecycleAction: 'publish' | 'unpublish' | 'archive' | 'delete',
    expectedVersion?: number
  ): Promise<EventRecord | { deleted: true }> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.transitionEventLifecycle(
        fallbackStore.getCurrentActor()!,
        id,
        lifecycleAction
      );
    }
    if (lifecycleAction === 'delete') {
      return apiFetch<{ ok: true; result: { deleted: true } }>(`/api/events?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).then((r) => r.result);
    }
    const res = await apiFetch<{ ok: true; event: EventRecord }>('/api/events', {
      method: 'PATCH',
      body: JSON.stringify({ id, lifecycleAction, expectedVersion }),
    });
    return res.event;
  },

  async registerForEvent(payload: {
    eventId: string;
    registrationMode: RegistrationMode;
    teamName?: string;
    teamSize?: number;
    teammates?: ParticipantDetails[];
  } & ParticipantDetails) {
    if (!isSupabaseClientConfigured()) return fallbackStore.registerForEvent(payload);
    return apiFetch<{
      ok: true;
      paymentRequired: boolean;
      registration: RegistrationRecord;
      checkout?: {
        orderId: string;
        amountPaise: number;
        currency: string;
        keyId?: string;
        testMode: boolean;
        eventTitle: string;
      };
    }>('/api/registrations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyPayment(payload: {
    registrationId: string;
    orderId: string;
    paymentId: string;
    signature?: string;
    sandboxConfirm?: boolean;
  }) {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.confirmPaidRegistration(
        payload.registrationId,
        payload.orderId,
        payload.paymentId
      );
    }
    return apiFetch<{
      ok: true;
      alreadyConfirmed: boolean;
      registration: RegistrationRecord;
    }>('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async lookupRegistration(idOrCode: string): Promise<RegistrationRecord | null> {
    if (!isSupabaseClientConfigured()) return fallbackStore.lookupRegistration(idOrCode);
    const q = idOrCode.trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q);
    const param = isUuid ? `id=${encodeURIComponent(q)}` : `code=${encodeURIComponent(q)}`;
    const res = await apiFetch<{ ok: true; registration: RegistrationRecord }>(`/api/registrations?${param}`);
    return res.registration;
  },

  async listRegistrations(): Promise<RegistrationRecord[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.listRegistrations(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; registrations: RegistrationRecord[] }>('/api/registrations');
    return res.registrations;
  },

  async toggleCheckIn(id: string, checkedIn: boolean): Promise<RegistrationRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.toggleCheckIn(fallbackStore.getCurrentActor()!, id, checkedIn);
    }
    const res = await apiFetch<{ ok: true; registration: RegistrationRecord }>('/api/registrations', {
      method: 'PATCH',
      body: JSON.stringify({ id, action: 'checkin', checkedIn }),
    });
    return res.registration;
  },

  async cancelRegistration(id: string, reason?: string) {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.cancelAndPromoteWaitlist(fallbackStore.getCurrentActor()!, id, reason);
    }
    return apiFetch<{
      ok: true;
      registration: RegistrationRecord;
      promoted: RegistrationRecord | null;
    }>('/api/registrations', {
      method: 'PATCH',
      body: JSON.stringify({ id, action: 'cancel', reason }),
    });
  },

  async getRecruitmentDomains(): Promise<RecruitmentDomain[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.getRecruitmentDomains();
    const res = await apiFetch<{ ok: true; domains: RecruitmentDomain[] }>(
      '/api/recruitment?resource=domains'
    );
    return res.domains;
  },

  async uploadResume(file: File): Promise<{ path: string; url: string }> {
    if (!isSupabaseClientConfigured()) {
      return { path: `local/${file.name}`, url: `local-resume://${file.name}` };
    }
    const signed = await apiFetch<{ ok: true; path: string; signedUrl: string; token: string }>(
      '/api/recruitment',
      {
        method: 'POST',
        body: JSON.stringify({
          action: 'resume_upload_url',
          fileName: file.name,
          mimeType: file.type,
          fileSize: file.size,
        }),
      }
    );
    const putRes = await fetch(signed.signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/pdf' },
      body: file,
    });
    if (!putRes.ok) throw new Error('Resume upload failed.');
    return { path: signed.path, url: signed.path };
  },

  async submitApplication(payload: Record<string, any>): Promise<ApplicationRecord> {
    if (!isSupabaseClientConfigured()) return fallbackStore.submitApplication(payload);
    const res = await apiFetch<{ ok: true; application: ApplicationRecord }>('/api/recruitment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.application;
  },

  async listApplications(): Promise<ApplicationRecord[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.listApplications(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; applications: ApplicationRecord[] }>('/api/recruitment');
    return res.applications;
  },

  async evaluateApplication(
    id: string,
    patch: {
      status?: ApplicationStatus;
      reviewerNotes?: string;
      interviewNotes?: string;
      evaluationScore?: number | null;
    }
  ): Promise<ApplicationRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.evaluateApplication(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; application: ApplicationRecord }>('/api/recruitment', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...patch }),
    });
    return res.application;
  },

  async deleteApplication(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deleteApplication(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/recruitment?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async updateRecruitmentDomain(
    id: string,
    patch: Partial<RecruitmentDomain>
  ): Promise<RecruitmentDomain> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updateRecruitmentDomain(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; domain: RecruitmentDomain }>('/api/recruitment', {
      method: 'PATCH',
      body: JSON.stringify({ resource: 'domain', id, ...patch }),
    });
    return res.domain;
  },

  async overrideRegistration(
    id: string,
    patch: {
      registrationStatus?: RegistrationRecord['registrationStatus'];
      paymentStatus?: RegistrationRecord['paymentStatus'];
      reason?: string;
    }
  ): Promise<RegistrationRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.overrideRegistration(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; registration: RegistrationRecord }>('/api/registrations', {
      method: 'PATCH',
      body: JSON.stringify({ id, action: 'override', ...patch }),
    });
    return res.registration;
  },

  async uploadInvoice(file: File): Promise<{ path: string; url: string }> {
    if (!isSupabaseClientConfigured()) {
      return { path: `local-invoice/${file.name}`, url: `local-invoice://${file.name}` };
    }
    const signed = await apiFetch<{ ok: true; path: string; signedUrl: string; token: string }>(
      '/api/finance',
      {
        method: 'POST',
        body: JSON.stringify({
          action: 'invoice_upload_url',
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          fileSize: file.size,
        }),
      }
    );
    const putRes = await fetch(signed.signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/pdf' },
      body: file,
    });
    if (!putRes.ok) throw new Error('Invoice upload failed.');
    return { path: signed.path, url: signed.path };
  },

  async getFinanceData() {
    if (!isSupabaseClientConfigured()) return fallbackStore.getFinanceData(fallbackStore.getCurrentActor()!);
    return apiFetch<{
      ok: true;
      transactions: FinanceTransaction[];
      sheets: Array<{
        sheetId: string;
        sheetName: string;
        eventId: string | null;
        totalIncome: number;
        totalExpense: number;
        netBalance: number;
        count: number;
      }>;
      summary: { totalIncome: number; totalExpense: number; netBalance: number };
    }>('/api/finance');
  },

  async addFinanceTransaction(input: {
    sheetId: string;
    type: FinanceType;
    amount: number;
    category: string;
    paymentMode: FinancePaymentMode;
    transactionRef?: string;
    transactionDate: string;
    description: string;
    attachmentUrl?: string;
  }): Promise<FinanceTransaction> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.addFinanceTransaction(fallbackStore.getCurrentActor()!, input);
    }
    const res = await apiFetch<{ ok: true; transaction: FinanceTransaction }>('/api/finance', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.transaction;
  },

  async deleteFinanceTransaction(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deleteFinanceTransaction(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/finance?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async submitSponsorInquiry(input: {
    organizationName: string;
    contactName: string;
    email: string;
    phone?: string;
    websiteOrLinkedin?: string;
    tier: SponsorTier;
    budgetRange?: string;
    eventInterest?: string;
    message: string;
  }): Promise<SponsorInquiry> {
    if (!isSupabaseClientConfigured()) return fallbackStore.submitSponsorInquiry(input);
    const res = await apiFetch<{ ok: true; inquiry: SponsorInquiry }>('/api/sponsors', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.inquiry;
  },

  async listSponsors(): Promise<SponsorInquiry[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.listSponsors(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; sponsors: SponsorInquiry[] }>('/api/sponsors');
    return res.sponsors;
  },

  async updateSponsor(
    id: string,
    patch: {
      status?: SponsorStatus;
      internalNotes?: string;
      pledgedAmount?: number | null;
      syncToFinance?: boolean;
    }
  ): Promise<SponsorInquiry> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updateSponsor(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; inquiry: SponsorInquiry }>('/api/sponsors', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...patch }),
    });
    return res.inquiry;
  },

  async deleteSponsor(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deleteSponsor(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/sponsors?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async listAnnouncements(includeInactive = false): Promise<AnnouncementRecord[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.listAnnouncements(includeInactive);
    const res = await apiFetch<{ ok: true; announcements: AnnouncementRecord[] }>(
      '/api/settings?resource=announcements'
    );
    return res.announcements;
  },

  async createAnnouncement(
    input: Partial<AnnouncementRecord> & { title: string }
  ): Promise<AnnouncementRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.createAnnouncement(fallbackStore.getCurrentActor()!, input);
    }
    const res = await apiFetch<{ ok: true; announcement: AnnouncementRecord }>('/api/settings', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.announcement;
  },

  async updateAnnouncement(
    id: string,
    patch: Partial<AnnouncementRecord>
  ): Promise<AnnouncementRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updateAnnouncement(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; announcement: AnnouncementRecord }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify({ resource: 'announcement', id, ...patch }),
    });
    return res.announcement;
  },

  async deleteAnnouncement(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deleteAnnouncement(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/settings?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async updateContactStatus(
    id: string,
    status: ContactMessage['status']
  ): Promise<ContactMessage> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updateContactStatus(fallbackStore.getCurrentActor()!, id, status);
    }
    const res = await apiFetch<{ ok: true; contactMessage: ContactMessage }>('/api/contact', {
      method: 'PATCH',
      body: JSON.stringify({ id, status }),
    });
    return res.contactMessage;
  },

  async deleteContactMessage(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deleteContactMessage(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/contact?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async deleteAuditLog(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deleteAuditLog(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/admin?action=audit&id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async submitContactMessage(input: {
    fullName: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<ContactMessage> {
    if (!isSupabaseClientConfigured()) return fallbackStore.submitContactMessage(input);
    const res = await apiFetch<{ ok: true; contactMessage: ContactMessage }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.contactMessage;
  },

  async listContactMessages(): Promise<ContactMessage[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.listContactMessages(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; messages: ContactMessage[] }>('/api/contact');
    return res.messages;
  },

  async listRoles(): Promise<UserRoleRecord[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.listRoles(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; roles: UserRoleRecord[] }>('/api/auth?action=list');
    return res.roles;
  },

  async assignRole(input: {
    targetEmail: string;
    role: string;
    leadDomain: string;
    title?: string;
  }): Promise<UserRoleRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.assignRole(fallbackStore.getCurrentActor()!, input);
    }
    const res = await apiFetch<{ ok: true; userRole: UserRoleRecord }>('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'assign_role', ...input }),
    });
    return res.userRole;
  },

  async getAuditLogs(): Promise<ActivityLog[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.getAuditLogs(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; logs: ActivityLog[] }>('/api/admin?action=audit');
    return res.logs;
  },

  async getOversight() {
    if (!isSupabaseClientConfigured()) return fallbackStore.getOversight(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; oversight: ReturnType<typeof fallbackStore.getOversight> }>(
      '/api/admin?action=oversight'
    );
    return res.oversight;
  },

  async exportBackup() {
    if (!isSupabaseClientConfigured()) return fallbackStore.exportBackup(fallbackStore.getCurrentActor()!);
    const res = await apiFetch<{ ok: true; snapshot: ReturnType<typeof fallbackStore.exportBackup> }>(
      '/api/admin?action=backup'
    );
    return res.snapshot;
  },

  async restoreBackup(snapshot: { collections?: Record<string, any[]> }) {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.restoreBackup(fallbackStore.getCurrentActor()!, snapshot);
    }
    const res = await apiFetch<{
      ok: true;
      result: {
        restoredSettings: boolean;
        insertedFinance: number;
        skippedFinance: number;
        skippedProtectedCollections: string[];
      };
    }>('/api/admin?action=restore', {
      method: 'POST',
      body: JSON.stringify({ snapshot }),
    });
    return res.result;
  },
};
