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
  ParticipantDetails,
  PassType,
  PremiumQueuePublicSummary,
  PremiumQueueRecord,
  PremiumQueueStatus,
  PublicTicketVerification,
  RecruitmentDomain,
  RegistrationMode,
  RegistrationRecord,
  ShopOrderRecord,
  ShopOrderStatus,
  SponsorInquiry,
  SponsorStatus,
  SponsorTier,
  SystemSettings,
  UserRoleRecord,
} from '../shared/types';
import type { ShopAvailabilityMap } from '../shared/shopCatalog';
import {
  isVitBhopalEmail,
  normalizeAnnouncementCopy,
  normalizeEmail,
  normalizeEventPassPricing,
  normalizeRecruitmentDomainCopy,
  replaceLegacyCommunityDayCopy,
} from '../shared/validators';
import { fallbackStore } from './fallbackStore';
import { getSupabaseClient, isSupabaseClientConfigured } from './supabaseClient';

const PUBLIC_CACHE_KEY = 'awssbg_public_bootstrap_v6';
const AUTH_RETURN_KEY = 'awssbg_auth_return_v1';
const AUTH_ERROR_KEY = 'awssbg_pending_auth_error_v1';
const PREFERRED_PASS_KEY = 'scd_preferred_pass';
const AUTH_RETURN_TTL_MS = 30 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 25000;

export function sanitizeRedirectPath(redirectPath: string, fallback = '/community-day'): string {
  const raw = (redirectPath || '').trim();
  const withoutHash = raw.split('#')[0] || '';
  const withoutQuery = withoutHash.split('?')[0] || '';
  if (withoutQuery.startsWith('/') && !withoutQuery.startsWith('//')) {
    return withoutQuery || fallback;
  }
  return fallback;
}

function writeDualStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage?.setItem(key, value);
  } catch {
    // ignore storage errors
  }
  try {
    window.localStorage?.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

function readDualStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const sess = window.sessionStorage?.getItem(key);
    if (sess) return sess;
  } catch {
    // ignore storage errors
  }
  try {
    return window.localStorage?.getItem(key) || null;
  } catch {
    return null;
  }
}

function removeDualStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage?.removeItem(key);
  } catch {
    // ignore storage errors
  }
  try {
    window.localStorage?.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function savePendingAuthReturn(path: string, scrollTarget?: string): void {
  const cleanPath = sanitizeRedirectPath(path);
  writeDualStorage(
    AUTH_RETURN_KEY,
    JSON.stringify({ path: cleanPath, scrollTarget: scrollTarget || undefined, ts: Date.now() })
  );
}

export function readPendingAuthReturn(): { path: string; scrollTarget?: string } | null {
  const raw = readDualStorage(AUTH_RETURN_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { path?: string; scrollTarget?: string; ts?: number };
    if (!parsed?.path || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > AUTH_RETURN_TTL_MS) {
      removeDualStorage(AUTH_RETURN_KEY);
      return null;
    }
    return {
      path: sanitizeRedirectPath(parsed.path),
      scrollTarget: parsed.scrollTarget || undefined,
    };
  } catch {
    return null;
  }
}

export function consumePendingAuthReturn(): { path: string; scrollTarget?: string } | null {
  const val = readPendingAuthReturn();
  removeDualStorage(AUTH_RETURN_KEY);
  return val;
}

export function clearPendingAuthReturn(): void {
  removeDualStorage(AUTH_RETURN_KEY);
}

export function savePreferredPass(pass: 'free' | 'premium'): void {
  writeDualStorage(PREFERRED_PASS_KEY, pass);
}

export function readPreferredPass(): 'free' | 'premium' | null {
  const raw = readDualStorage(PREFERRED_PASS_KEY);
  if (raw === 'free' || raw === 'premium') return raw;
  return null;
}

export function clearPreferredPass(): void {
  removeDualStorage(PREFERRED_PASS_KEY);
}

export function savePendingAuthError(message: string): void {
  if (typeof window === 'undefined' || !message) return;
  try {
    window.sessionStorage?.setItem(AUTH_ERROR_KEY, message);
  } catch {
    // ignore storage errors
  }
}

export function consumePendingAuthError(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage?.getItem(AUTH_ERROR_KEY) || null;
    if (val) window.sessionStorage?.removeItem(AUTH_ERROR_KEY);
    return val;
  } catch {
    return null;
  }
}

function getLocationParamSets(loc?: { search?: string; hash?: string }): URLSearchParams[] {
  const target =
    loc ?? (typeof window !== 'undefined' ? window.location : { search: '', hash: '' });
  const sets: URLSearchParams[] = [];
  if (target.search) {
    sets.push(new URLSearchParams(target.search.replace(/^\?/, '')));
  }
  if (target.hash) {
    const segments = target.hash.replace(/^#/, '').split('#');
    for (const seg of segments) {
      if (seg && seg.includes('=')) {
        sets.push(new URLSearchParams(seg));
      }
    }
  }
  return sets;
}

export function hasAuthCallbackParams(loc?: { search?: string; hash?: string }): boolean {
  const sets = getLocationParamSets(loc);
  const authKeys = [
    'access_token',
    'refresh_token',
    'code',
    'error',
    'error_description',
    'error_code',
    'token_hash',
  ];
  return sets.some((params) => authKeys.some((k) => params.has(k)));
}

export function isRateLimitAuthError(err: unknown): boolean {
  const raw =
    typeof err === 'string'
      ? err
      : (err as { message?: string; code?: string; status?: number } | null)?.message ||
        (err as { code?: string } | null)?.code ||
        '';
  const status = (err as { status?: number } | null)?.status;
  return (
    status === 429 ||
    /rate limit|over_request_rate_limit|over_email_send_rate_limit|too many requests/i.test(raw)
  );
}

export function formatAuthErrorMessage(err: unknown): string {
  const rawObj = err as { message?: string; error_description?: string; code?: string } | null;
  const raw =
    typeof err === 'string'
      ? err
      : rawObj?.message || rawObj?.error_description || rawObj?.code || '';
  const text = raw.trim();
  if (!text) return 'Sign-in could not be completed. Please try again.';

  if (isRateLimitAuthError(err)) {
    return 'Email/auth rate limit reached. Please click "Continue with VIT Bhopal Google" above to sign in instantly without waiting for an email, or wait a minute and retry.';
  }
  if (/access_denied|user denied|cancelled/i.test(text)) {
    return 'Google sign-in was cancelled. Click "Continue with VIT Bhopal Google" and select your @vitbhopal.ac.in account.';
  }
  if (/otp_expired|email link is invalid|has expired|token has expired/i.test(text)) {
    return 'This sign-in link has expired or was already used. Use "Continue with VIT Bhopal Google" above for instant login, or request a new link.';
  }
  if (/disallowed_useragent/i.test(text)) {
    return 'This in-app browser blocked Google Sign-In. Tap the browser menu (⋯) and choose "Open in Chrome / Safari", or use Email Sign-In below.';
  }
  if (/invalid_grant|refresh token not found/i.test(text)) {
    return 'Your previous sign-in session expired. Please sign in again with your @vitbhopal.ac.in account.';
  }
  return text;
}

export function extractAuthErrorFromLocation(loc?: { search?: string; hash?: string }): string | null {
  const sets = getLocationParamSets(loc);
  for (const params of sets) {
    const desc = params.get('error_description');
    const code = params.get('error_code');
    const err = params.get('error');
    if (desc || code || err) {
      return formatAuthErrorMessage(desc || code || err);
    }
  }
  return null;
}

export function cleanAuthParamsFromUrl(targetPath?: string): void {
  if (typeof window === 'undefined') return;
  const cleanPath = targetPath
    ? sanitizeRedirectPath(targetPath, window.location.pathname || '/')
    : window.location.pathname || '/';
  if (
    hasAuthCallbackParams(window.location) ||
    (targetPath && window.location.pathname !== cleanPath)
  ) {
    window.history.replaceState(window.history.state, '', cleanPath);
  }
}

export interface PublicBootstrapPayload {
  settings: SystemSettings;
  announcements: AnnouncementRecord[];
  events: EventRecord[];
  domains: RecruitmentDomain[];
}

export interface AdminDashboardPayload {
  events: EventRecord[];
  registrations: RegistrationRecord[];
  applications: ApplicationRecord[];
  finance: {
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
  };
  sponsors: SponsorInquiry[];
  contacts: ContactMessage[];
  announcements: AnnouncementRecord[];
  roles: UserRoleRecord[];
  auditLogs: ActivityLog[];
  oversight: ReturnType<typeof fallbackStore.getOversight>;
}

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

async function apiFetch<T>(
  url: string,
  init?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  hasRetriedAuth = false
): Promise<T> {
  const headers = await getAuthHeaders();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...init,
      signal: init?.signal || controller.signal,
      headers: {
        ...headers,
        ...(init?.headers || {}),
      },
    });
    if (res.status === 401 && !hasRetriedAuth && headers.Authorization) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.refreshSession();
        if (!error && data.session?.access_token) {
          clearTimeout(timer);
          return apiFetch<T>(url, init, timeoutMs, true);
        }
      }
    }
    const json = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
    if (!res.ok || json.ok === false) {
      throw new Error(json.error || `Request failed (${res.status})`);
    }
    return json as T;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('Server request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function readCachedPublicBootstrap(): PublicBootstrapPayload | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: PublicBootstrapPayload; savedAt: number };
    if (!parsed?.data?.settings || !Array.isArray(parsed?.data?.events)) return null;
    return {
      ...parsed.data,
      announcements: Array.isArray(parsed.data.announcements)
        ? parsed.data.announcements.map(normalizeAnnouncementCopy)
        : [],
      events: parsed.data.events.map(normalizeEventPassPricing),
      domains: Array.isArray(parsed.data.domains)
        ? parsed.data.domains.map(normalizeRecruitmentDomainCopy)
        : [],
    };
  } catch {
    return null;
  }
}

function writeCachedPublicBootstrap(data: PublicBootstrapPayload): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // ignore storage quota errors
  }
}

export const apiClient = {
  isLiveBackend(): boolean {
    return isSupabaseClientConfigured();
  },

  async signInWithGoogle(redirectPath = '/admin'): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured; use Demo Sign-In below.');
    const safePath = sanitizeRedirectPath(redirectPath, '/admin');
    savePendingAuthReturn(safePath);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${safePath}` },
    });
    if (error) {
      clearPendingAuthReturn();
      throw error;
    }
  },

  async signInStudentWithGoogle(
    redirectPath = '/community-day',
    scrollTarget = 'book-ticket'
  ): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured.');
    const safePath = sanitizeRedirectPath(redirectPath, '/community-day');
    savePendingAuthReturn(safePath, scrollTarget);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${safePath}`,
        queryParams: { hd: 'vitbhopal.ac.in', prompt: 'select_account' },
      },
    });
    if (error) {
      clearPendingAuthReturn();
      throw error;
    }
  },

  async signInStudentWithMagicLink(
    email: string,
    redirectPath = '/community-day',
    scrollTarget = 'book-ticket'
  ): Promise<void> {
    const norm = normalizeEmail(email);
    if (!isVitBhopalEmail(norm)) {
      throw new Error('Only official @vitbhopal.ac.in student emails are allowed.');
    }
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured.');
    const safePath = sanitizeRedirectPath(redirectPath, '/community-day');
    savePendingAuthReturn(safePath, scrollTarget);
    const { error } = await supabase.auth.signInWithOtp({
      email: norm,
      options: { emailRedirectTo: `${window.location.origin}${safePath}` },
    });
    if (error) {
      clearPendingAuthReturn();
      throw error;
    }
  },

  async getStudentSession(): Promise<{ uid: string; email: string; name: string } | null> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const localActor = fallbackStore.getCurrentActor();
      if (localActor && isVitBhopalEmail(localActor.email)) {
        return { uid: localActor.uid, email: localActor.email, name: localActor.name };
      }
      return null;
    }
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user || !user.email) return null;
    const email = normalizeEmail(user.email);
    if (!isVitBhopalEmail(email)) {
      await supabase.auth.signOut();
      throw new Error(
        `Signed-in account (${email}) is not a @vitbhopal.ac.in email. Only @vitbhopal.ac.in student accounts are permitted.`
      );
    }
    const name = String(user.user_metadata?.full_name || user.user_metadata?.name || email.split('@')[0]);
    return { uid: user.id, email, name };
  },
  async signInWithMagicLink(email: string, redirectPath = '/admin'): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is not configured; use Demo Sign-In below.');
    const safePath = sanitizeRedirectPath(redirectPath, '/admin');
    savePendingAuthReturn(safePath);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}${safePath}` },
    });
    if (error) {
      clearPendingAuthReturn();
      throw error;
    }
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
    try {
      const res = await apiFetch<{ ok: true; actor: AuthenticatedActor }>('/api/auth');
      return res.actor;
    } catch {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (!refreshed.session) return null;
      const retry = await apiFetch<{ ok: true; actor: AuthenticatedActor }>('/api/auth');
      return retry.actor;
    }
  },

  async getPublicBootstrap(): Promise<PublicBootstrapPayload> {
    if (!isSupabaseClientConfigured()) {
      return {
        settings: fallbackStore.getSettings(),
        announcements: fallbackStore.listAnnouncements(false),
        events: fallbackStore.getEvents(null),
        domains: fallbackStore.getRecruitmentDomains(),
      };
    }
    const res = await apiFetch<{ ok: true } & PublicBootstrapPayload>('/api/settings?include=bootstrap');
    const payload: PublicBootstrapPayload = {
      settings: res.settings
        ? {
            ...res.settings,
            announcementHeadline: replaceLegacyCommunityDayCopy(res.settings.announcementHeadline || ''),
          }
        : res.settings,
      announcements: (res.announcements || []).map(normalizeAnnouncementCopy),
      events: (res.events || []).filter((e) => e.status === 'published').map(normalizeEventPassPricing),
      domains: (res.domains || []).map(normalizeRecruitmentDomainCopy),
    };
    writeCachedPublicBootstrap(payload);
    return payload;
  },

  async getAdminDashboard(): Promise<AdminDashboardPayload> {
    if (!isSupabaseClientConfigured()) {
      const actor = fallbackStore.getCurrentActor()!;
      return {
        events: fallbackStore.getEvents(actor),
        registrations: fallbackStore.listRegistrations(actor),
        applications: fallbackStore.listApplications(actor),
        finance: fallbackStore.getFinanceData(actor),
        sponsors: fallbackStore.listSponsors(actor),
        contacts: fallbackStore.listContactMessages(actor),
        announcements: fallbackStore.listAnnouncements(true),
        roles: fallbackStore.listRoles(actor),
        auditLogs: fallbackStore.getAuditLogs(actor),
        oversight: fallbackStore.getOversight(actor),
      };
    }
    const res = await apiFetch<{ ok: true; dashboard: AdminDashboardPayload }>(
      '/api/admin?action=dashboard',
      undefined,
      18000
    );
    return res.dashboard;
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
    // Clear bootstrap cache to force refresh of settings
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PUBLIC_CACHE_KEY);
    }
    return res.settings;
  },

  async getEvents(): Promise<EventRecord[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.getEvents(fallbackStore.getCurrentActor());
    const res = await apiFetch<{ ok: true; events: EventRecord[] }>('/api/events');
    return res.events.map(normalizeEventPassPricing);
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

  async uploadToCloudinary(
    file: File,
    folder = 'aws-scd-payments'
  ): Promise<{ url: string; publicId: string }> {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    const lowerName = (file.name || '').toLowerCase();
    const hasAllowedExt = /\.(png|jpe?g|webp)$/.test(lowerName);
    if (!allowed.includes(file.type) && !(file.type === '' && hasAllowedExt)) {
      throw new Error('Please upload a PNG, JPG, or WEBP image screenshot.');
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      throw new Error('Screenshot file size must be under 5 MB.');
    }

    const cloudName =
      (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined) || 'ozobucet';
    const uploadPreset =
      (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined) || 'aws_scd_payment_ss';

    if (!isSupabaseClientConfigured() && typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        url: `local-proof://${encodeURIComponent(file.name)}`,
        publicId: `local_${Date.now()}`,
      };
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', folder);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.secure_url) {
      throw new Error(json?.error?.message || 'Cloudinary screenshot upload failed. Please try again.');
    }
    return {
      url: String(json.secure_url),
      publicId: String(json.public_id || ''),
    };
  },

  async registerForEvent(payload: {
    eventId: string;
    registrationMode: RegistrationMode;
    passType: PassType;
    teamName?: string;
    teamSize?: number;
    teammates?: ParticipantDetails[];
    paymentProofUrl?: string;
    paymentProofPublicId?: string;
    transactionRef?: string;
  } & ParticipantDetails): Promise<{ registration: RegistrationRecord }> {
    if (!isSupabaseClientConfigured()) return fallbackStore.registerForEvent(payload);
    try {
      const res = await apiFetch<{
        ok: true;
        registration: RegistrationRecord;
      }>('/api/registrations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return { registration: res.registration };
    } catch (err: any) {
      if (typeof err?.message === 'string' && err.message.toLowerCase().includes('timed out')) {
        try {
          const mine = await this.getMyRegistrations();
          const recovered = mine.find((r) => r.eventId === payload.eventId);
          if (recovered) {
            return { registration: recovered };
          }
        } catch {
          // Fall through to original timeout error
        }
      }
      throw err;
    }
  },

  async verifyTicketByCode(code: string): Promise<{
    verification: PublicTicketVerification;
    registration?: RegistrationRecord;
  } | null> {
    const clean = code.trim().toUpperCase();
    if (!clean) return null;
    if (!isSupabaseClientConfigured()) {
      const verification = fallbackStore.verifyTicketByCode(clean);
      if (!verification) return null;
      const actor = fallbackStore.getCurrentActor();
      const full = fallbackStore.lookupRegistration(clean);
      const canSeeFull = Boolean(
        actor &&
          full &&
          (actor.role === 'super_admin' ||
            actor.role === 'faculty_coordinator' ||
            actor.email === full.email)
      );
      return {
        verification,
        ...(canSeeFull && full ? { registration: full } : {}),
      };
    }
    const res = await apiFetch<{
      ok: true;
      verification: PublicTicketVerification;
      registration?: RegistrationRecord;
    }>(`/api/registrations?code=${encodeURIComponent(clean)}`);
    return {
      verification: {
        ...res.verification,
        eventTitle: replaceLegacyCommunityDayCopy(res.verification.eventTitle || ''),
      },
      registration: res.registration
        ? {
            ...res.registration,
            eventTitle: replaceLegacyCommunityDayCopy(res.registration.eventTitle || ''),
          }
        : undefined,
    };
  },

  async getMyRegistrations(): Promise<RegistrationRecord[]> {
    if (!isSupabaseClientConfigured()) {
      const actor = fallbackStore.getCurrentActor();
      return actor ? fallbackStore.listMyRegistrations(actor.email) : [];
    }
    const res = await apiFetch<{ ok: true; registrations: RegistrationRecord[] }>(
      '/api/registrations?mine=1'
    );
    return res.registrations;
  },

  async lookupRegistration(idOrCodeOrEmail: string): Promise<RegistrationRecord | null> {
    if (!isSupabaseClientConfigured()) return fallbackStore.lookupRegistration(idOrCodeOrEmail);
    const q = idOrCodeOrEmail.trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q);
    const isEmail = q.includes('@');
    const param = isUuid
      ? `id=${encodeURIComponent(q)}`
      : isEmail
        ? `email=${encodeURIComponent(q)}`
        : `code=${encodeURIComponent(q)}`;
    const res = await apiFetch<{
      ok: true;
      registration?: RegistrationRecord;
    }>(`/api/registrations?${param}`);
    return res.registration || null;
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

  async manageRegistration(
    id: string,
    action: 'verify' | 'hold' | 'revoke' | 'remove',
    adminNotes = ''
  ): Promise<{ removed: boolean; registration?: RegistrationRecord }> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.manageRegistration(fallbackStore.getCurrentActor()!, id, action, adminNotes);
    }
    if (action === 'remove') {
      await apiFetch(`/api/registrations?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { removed: true };
    }
    const res = await apiFetch<{ ok: true; registration: RegistrationRecord }>('/api/registrations', {
      method: 'PATCH',
      body: JSON.stringify({ id, action, adminNotes }),
    });
    return { removed: false, registration: res.registration };
  },

  async getRecruitmentDomains(): Promise<RecruitmentDomain[]> {
    if (!isSupabaseClientConfigured()) return fallbackStore.getRecruitmentDomains();
    const res = await apiFetch<{ ok: true; domains: RecruitmentDomain[] }>(
      '/api/recruitment?resource=domains'
    );
    return res.domains.map(normalizeRecruitmentDomainCopy);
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
      adminNotes?: string;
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
    return res.announcements.map(normalizeAnnouncementCopy);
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

  async getPremiumQueueSummary(eventId: string): Promise<PremiumQueuePublicSummary> {
    if (!isSupabaseClientConfigured()) {
      const actor = fallbackStore.getCurrentActor();
      return fallbackStore.getPremiumQueueSummary(eventId, actor?.email ?? null);
    }
    const res = await apiFetch<{ ok: true; summary: PremiumQueuePublicSummary }>(
      `/api/premium-queue?eventId=${encodeURIComponent(eventId)}`
    );
    return res.summary;
  },

  async joinPremiumQueue(input: {
    eventId: string;
    fullName: string;
    regNumber: string;
    email: string;
    phone: string;
    branch: string;
    yearSemester: string;
    department: string;
    residenceType: string;
    alreadyPaid?: boolean;
    transactionRef?: string;
    paymentProofUrl?: string;
    notes?: string;
  }) {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.joinPremiumQueue(input);
    }
    return apiFetch<{
      ok: true;
      entry: PremiumQueueRecord;
      waitingCount: number;
      alreadyPaidCount: number;
      position: number;
    }>('/api/premium-queue', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async listPremiumQueue(eventId = 'all'): Promise<PremiumQueueRecord[]> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.listPremiumQueue(fallbackStore.getCurrentActor()!, eventId);
    }
    const res = await apiFetch<{ ok: true; entries: PremiumQueueRecord[] }>(
      `/api/premium-queue?scope=admin&eventId=${encodeURIComponent(eventId)}`
    );
    return res.entries;
  },

  async updatePremiumQueueEntry(
    id: string,
    patch: { status?: PremiumQueueStatus; notes?: string }
  ): Promise<PremiumQueueRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updatePremiumQueueEntry(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; entry: PremiumQueueRecord }>('/api/premium-queue', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...patch }),
    });
    return res.entry;
  },

  async deletePremiumQueueEntry(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deletePremiumQueueEntry(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/premium-queue?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async clearPremiumQueue(eventId: string): Promise<number> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.clearPremiumQueue(fallbackStore.getCurrentActor()!, eventId);
    }
    const res = await apiFetch<{ ok: true; cleared: number }>(
      `/api/premium-queue?action=clear&eventId=${encodeURIComponent(eventId)}`,
      { method: 'DELETE' }
    );
    return res.cleared;
  },

  async getShopAvailability(): Promise<ShopAvailabilityMap> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.getShopAvailability();
    }
    const res = await apiFetch<{ ok: true; availability: ShopAvailabilityMap }>(
      '/api/shop?availability=1'
    );
    return res.availability;
  },

  async listShopOrders(): Promise<ShopOrderRecord[]> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.listShopOrders(fallbackStore.getCurrentActor()!);
    }
    const res = await apiFetch<{ ok: true; orders: ShopOrderRecord[] }>('/api/shop');
    return res.orders;
  },

  async listMyShopOrders(email?: string): Promise<ShopOrderRecord[]> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.listMyShopOrders(email || fallbackStore.getCurrentActor()?.email || '');
    }
    const res = await apiFetch<{ ok: true; orders: ShopOrderRecord[] }>('/api/shop?mine=1');
    return res.orders;
  },

  async createShopOrder(input: {
    fullName: string;
    email: string;
    regNumber: string;
    items: Array<{ itemId: string; quantity: number }>;
    itemIds?: string[];
    itemNames?: string[];
    transactionRef: string;
    paymentProofUrl: string;
    paymentProofPublicId?: string;
  }): Promise<ShopOrderRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.createShopOrder(input);
    }
    const res = await apiFetch<{ ok: true; order: ShopOrderRecord }>('/api/shop', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.order;
  },

  async updateShopOrder(
    id: string,
    patch: { status?: ShopOrderStatus; notes?: string }
  ): Promise<ShopOrderRecord> {
    if (!isSupabaseClientConfigured()) {
      return fallbackStore.updateShopOrder(fallbackStore.getCurrentActor()!, id, patch);
    }
    const res = await apiFetch<{ ok: true; order: ShopOrderRecord }>('/api/shop', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...patch }),
    });
    return res.order;
  },

  async deleteShopOrder(id: string): Promise<void> {
    if (!isSupabaseClientConfigured()) {
      fallbackStore.deleteShopOrder(fallbackStore.getCurrentActor()!, id);
      return;
    }
    await apiFetch(`/api/shop?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
