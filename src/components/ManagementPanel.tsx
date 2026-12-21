import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileText,
  Landmark,
  Lock,
  LogOut,
  Paperclip,
  RefreshCw,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import DockNavbar from './DockNavbar';
import { AnnouncementsSettingsTab } from './admin/AnnouncementsSettingsTab';
import { AnalyticsAdminTab } from './admin/AnalyticsAdminTab';
import { EventsAdminTab } from './admin/EventsAdminTab';
import { PremiumQueueAdminTab } from './admin/PremiumQueueAdminTab';
import { RecruitmentAdminTab } from './admin/RecruitmentAdminTab';
import { RegistrationsAdminTab } from './admin/RegistrationsAdminTab';
import { ShopAdminTab } from './admin/ShopAdminTab';
import { SponsorsContactTab } from './admin/SponsorsContactTab';
import {
  apiClient,
  cleanAuthParamsFromUrl,
  consumePendingAuthError,
  extractAuthErrorFromLocation,
  formatAuthErrorMessage,
} from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import {
  downloadFinanceStatementPdf,
  downloadOversightDossierPdf,
  exportFinanceWorkbook,
} from '../lib/exports';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type ActivityLog,
  type AnnouncementRecord,
  type ApplicationRecord,
  type AuthenticatedActor,
  type ContactMessage,
  type EventRecord,
  type FinancePaymentMode,
  type FinanceTransaction,
  type FinanceType,
  type PremiumQueueRecord,
  type RegistrationRecord,
  type ShopOrderRecord,
  type SponsorInquiry,
  type SystemSettings,
  type UserRoleRecord,
} from '../shared/types';

interface ManagementPanelProps {
  settings: SystemSettings;
  onSettingsUpdated: (s: SystemSettings) => void;
  onEventsUpdated: () => void;
  onNavigate: (page: string) => void;
}

type AdminTab =
  | 'oversight'
  | 'events'
  | 'registrations'
  | 'analytics'
  | 'premium_queue'
  | 'shop'
  | 'recruitment'
  | 'finance'
  | 'sponsors'
  | 'announcements_roles'
  | 'audit_dr';

const inputCls =
  'px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] dark:focus:border-[#60A5FA] focus:outline-none';

const ManagementPanel: React.FC<ManagementPanelProps> = ({
  settings,
  onSettingsUpdated,
  onEventsUpdated,
  onNavigate,
}) => {
  const [actor, setActor] = useState<AuthenticatedActor | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authErr, setAuthErr] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return consumePendingAuthError() || extractAuthErrorFromLocation(window.location);
  });

  const [tab, setTab] = useState<AdminTab>('oversight');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [premiumQueue, setPremiumQueue] = useState<PremiumQueueRecord[]>([]);
  const [shopOrders, setShopOrders] = useState<ShopOrderRecord[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [finance, setFinance] = useState<{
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
  }>({ transactions: [], sheets: [], summary: { totalIncome: 0, totalExpense: 0, netBalance: 0 } });
  const [sponsors, setSponsors] = useState<SponsorInquiry[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [roles, setRoles] = useState<UserRoleRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<ActivityLog[]>([]);
  const [auditFilter, setAuditFilter] = useState('');
  const [oversight, setOversight] = useState<ReturnType<typeof fallbackStore.getOversight> | null>(null);

  const [activeSheetId, setActiveSheetId] = useState('general');
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [newTx, setNewTx] = useState({
    type: 'income' as FinanceType,
    amount: '',
    category: 'Registration Fee',
    paymentMode: 'UPI' as FinancePaymentMode,
    transactionRef: '',
    transactionDate: new Date().toISOString().slice(0, 10),
    description: '',
  });

  const loadActor = async () => {
    setLoadingAuth(true);
    try {
      const a = await apiClient.getCurrentActor();
      setActor(a);
      if (a?.role === 'team_lead') setTab('events');
      else setTab('oversight');
      cleanAuthParamsFromUrl('/admin');
    } catch {
      setActor(null);
    } finally {
      setLoadingAuth(false);
    }
  };

  useEffect(() => {
    loadActor();
  }, []);

  const loadModuleData = async (currentActor: AuthenticatedActor) => {
    if (currentActor.role === 'member') return;
    setErrMsg(null);
    setLoadingData(true);
    try {
      if (currentActor.role === 'super_admin' || currentActor.role === 'faculty_coordinator') {
        const [dash, queueEntries, orders] = await Promise.all([
          apiClient.getAdminDashboard(),
          apiClient.listPremiumQueue().catch(() => [] as PremiumQueueRecord[]),
          apiClient.listShopOrders().catch(() => [] as ShopOrderRecord[]),
        ]);
        setEvents(dash.events);
        setRegistrations(dash.registrations);
        setPremiumQueue(queueEntries);
        setShopOrders(orders);
        setApplications(dash.applications);
        setFinance(dash.finance);
        setSponsors(dash.sponsors);
        setContacts(dash.contacts);
        setAnnouncements(dash.announcements);
        setRoles(dash.roles);
        setAuditLogs(dash.auditLogs);
        setOversight(dash.oversight);
      } else if (currentActor.role === 'team_lead') {
        const [evs, apps] = await Promise.all([
          apiClient.getEvents(),
          apiClient.listApplications(),
        ]);
        setEvents(evs);
        setApplications(apps);
      }
    } catch (err: any) {
      setErrMsg(err?.message || 'Failed loading panel data.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (actor && actor.role !== 'member') {
      loadModuleData(actor);
    }
  }, [actor]);

  const refreshData = async () => {
    if (actor) {
      await loadModuleData(actor);
      onEventsUpdated();
    }
  };

  const refreshEvents = async () => {
    const evs = await apiClient.getEvents();
    setEvents(evs);
    onEventsUpdated();
  };

  const refreshRegistrations = async () => {
    const [regs, evs] = await Promise.all([
      apiClient.listRegistrations(),
      apiClient.getEvents(),
    ]);
    setRegistrations(regs);
    setEvents(evs);
  };

  const refreshPremiumQueue = async () => {
    const queueEntries = await apiClient.listPremiumQueue().catch(() => [] as PremiumQueueRecord[]);
    setPremiumQueue(queueEntries);
  };

  const refreshShopOrders = async () => {
    const orders = await apiClient.listShopOrders().catch(() => [] as ShopOrderRecord[]);
    setShopOrders(orders);
  };

  const refreshApplications = async () => {
    const apps = await apiClient.listApplications();
    setApplications(apps);
  };

  const refreshSponsorsAndContacts = async () => {
    const [sp, ct] = await Promise.all([
      apiClient.listSponsors(),
      apiClient.listContactMessages(),
    ]);
    setSponsors(sp);
    setContacts(ct);
  };

  const refreshAnnouncementsAndRoles = async () => {
    const [ann, rl] = await Promise.all([
      apiClient.listAnnouncements(true),
      apiClient.listRoles(),
    ]);
    setAnnouncements(ann);
    setRoles(rl);
  };

  const handleRefreshPermissions = async () => {
    setAuthErr(null);
    const refreshed = await apiClient.refreshPermissions();
    setActor(refreshed);
    setStatusMsg('Permissions refreshed from signed identity claims.');
  };

  const handleSignOut = async () => {
    await apiClient.signOut();
    setActor(null);
  };

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    try {
      let attachmentUrl = '';
      if (invoiceFile) {
        const uploaded = await apiClient.uploadInvoice(invoiceFile);
        attachmentUrl = uploaded.url;
      }
      await apiClient.addFinanceTransaction({
        sheetId: activeSheetId === 'all' ? 'general' : activeSheetId,
        type: newTx.type,
        amount: Number(newTx.amount),
        category: newTx.category,
        paymentMode: newTx.paymentMode,
        transactionRef: newTx.transactionRef,
        transactionDate: newTx.transactionDate,
        description: newTx.description,
        attachmentUrl,
      });
      setNewTx({ ...newTx, amount: '', transactionRef: '', description: '' });
      setInvoiceFile(null);
      setStatusMsg('Transaction appended to immutable ledger.');
      await refreshData();
    } catch (err: any) {
      setErrMsg(err?.message || 'Failed adding transaction.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiClient.restoreBackup(parsed);
      setStatusMsg(
        `Restore complete: settings=${res.restoredSettings}, finance inserted=${res.insertedFinance}, skipped=${res.skippedFinance}. Protected collections skipped: ${res.skippedProtectedCollections.join(', ')}.`
      );
      await refreshData();
    } catch (err: any) {
      setErrMsg(err?.message || 'Backup restore failed.');
    }
  };

  const isReadOnly = actor?.role === 'faculty_coordinator';
  const isSuperAdmin = actor?.role === 'super_admin';
  const isTeamLead = actor?.role === 'team_lead';

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex items-center justify-center">
        <p className="text-sm text-[#2B5797] dark:text-[#60A5FA] font-semibold">Verifying identity session...</p>
      </div>
    );
  }

  if (!actor) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col">
        <DockNavbar onNavigate={onNavigate} currentPage="admin" />
        <main className="flex-1 flex items-center justify-center p-4 sm:p-6 pt-24">
          <div className="w-full max-w-md bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl shadow-[#1B2C4E]/10">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-[#D8E3F2] dark:bg-[#1E293B] border border-[#8A9EBC]/40 dark:border-[#334A6E] flex items-center justify-center mx-auto text-[#2B5797] dark:text-[#60A5FA]">
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Management Portal Sign-In
              </h1>
              <p className="text-xs text-[#232F3E]/75 dark:text-[#CBD5E1]/75">
                Signing in verifies identity only. Panel access requires an assigned RBAC role.
              </p>
            </div>

            {authErr && <p className="text-xs text-red-700 dark:text-red-300 bg-red-500/10 border border-red-500/30 p-3 rounded-lg">{authErr}</p>}
            {authMsg && <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-lg">{authMsg}</p>}

            {apiClient.isLiveBackend() ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() =>
                    apiClient
                      .signInWithGoogle('/admin')
                      .catch((e) => setAuthErr(formatAuthErrorMessage(e)))
                  }
                  className="w-full py-3 rounded-xl bg-[#1B2C4E] dark:bg-[#2B5797] text-[#F8FAFD] font-bold text-xs uppercase tracking-wider hover:bg-[#232F3E] transition"
                >
                  Continue with Google SSO
                </button>
                <div className="border-t border-[#D8E3F2] dark:border-[#243554] pt-4 space-y-2">
                  <input
                    type="email"
                    placeholder="Official Email for Magic Link"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className={`w-full ${inputCls}`}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      setAuthErr(null);
                      try {
                        await apiClient.signInWithMagicLink(authEmail, '/admin');
                        setAuthMsg('Magic sign-in link sent! Check your inbox.');
                      } catch (e: any) {
                        setAuthErr(formatAuthErrorMessage(e));
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                  >
                    Send Magic Sign-In Link
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300">
                  Offline / Local Fallback Mode active (Supabase env vars not set). Choose a test persona:
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { email: 'neelpandeyofficial@gmail.com', label: 'Super Admin (neelpandeyofficial@gmail.com)' },
                    { email: 'faculty.coordinator@vitbhopal.ac.in', label: 'Faculty Coordinator (Read-Only Oversight)' },
                    { email: 'tech.lead@vitbhopal.ac.in', label: 'Team Lead (Technical Scoped)' },
                    { email: 'student.member@vitbhopal.ac.in', label: 'General Member (Access Denied Test)' },
                  ].map((p) => (
                    <button
                      key={p.email}
                      type="button"
                      onClick={() => setActor(fallbackStore.demoSignIn(p.email))}
                      className="text-left px-3.5 py-2.5 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#243554] hover:border-[#2B5797] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] font-medium transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (actor.role === 'member') {
    return (
      <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col">
        <DockNavbar onNavigate={onNavigate} currentPage="admin" />
        <main className="flex-1 flex items-center justify-center p-4 sm:p-6 pt-24">
          <div className="w-full max-w-md bg-white dark:bg-[#111B2E] border border-red-500/35 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-xl shadow-[#1B2C4E]/10">
            <Lock className="w-12 h-12 text-red-600 dark:text-red-400 mx-auto" />
            <h1 className="text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Access Denied
            </h1>
            <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">
              You are signed in as <span className="text-[#1B2C4E] dark:text-white font-bold">{actor.email}</span> with the default{' '}
              <span className="font-mono text-[#2B5797] dark:text-[#60A5FA] font-bold">member</span> role. Management routes require an active role assigned by a Super Admin.
            </p>
            {statusMsg && <p className="text-xs text-[#2B5797] dark:text-[#60A5FA]">{statusMsg}</p>}
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={handleRefreshPermissions}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Permissions
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D8E3F2] dark:bg-[#1E293B] text-[#1B2C4E] dark:text-[#E6EEF9] text-xs font-bold transition"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const availableTabs: Array<{ id: AdminTab; label: string }> = [
    ...(!isTeamLead ? [{ id: 'oversight' as const, label: 'Oversight' }] : []),
    { id: 'events', label: 'Events' },
    ...(!isTeamLead ? [{ id: 'registrations' as const, label: `Registrations (${registrations.length})` }] : []),
    ...(!isTeamLead ? [{ id: 'analytics' as const, label: 'Data & Risk Analytics' }] : []),
    ...(!isTeamLead ? [{ id: 'premium_queue' as const, label: `Premium Queue (${premiumQueue.filter((q) => q.status === 'waiting' || q.status === 'invited').length})` }] : []),
    ...(!isTeamLead ? [{ id: 'shop' as const, label: `Merch Shop (${shopOrders.length})` }] : []),
    { id: 'recruitment', label: 'Recruitment' },
    ...(!isTeamLead ? [{ id: 'finance' as const, label: 'Finance' }] : []),
    ...(!isTeamLead ? [{ id: 'sponsors' as const, label: 'Sponsors & Inbox' }] : []),
    ...(!isTeamLead ? [{ id: 'announcements_roles' as const, label: 'Announcements & Roles' }] : []),
    ...(!isTeamLead ? [{ id: 'audit_dr' as const, label: 'Audit & Backup' }] : []),
  ];

  const visibleTransactions =
    activeSheetId === 'all'
      ? finance.transactions
      : finance.transactions.filter((t) => t.sheetId === activeSheetId);

  const filteredAuditLogs = auditLogs.filter((l) => {
    if (!auditFilter.trim()) return true;
    const q = auditFilter.toLowerCase();
    return (
      l.actionType.toLowerCase().includes(q) ||
      l.targetModule.toLowerCase().includes(q) ||
      l.actorEmail.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex flex-col">
      <DockNavbar onNavigate={onNavigate} currentPage="admin" />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="section-tag">{actor.role.replace('_', ' ')}</span>
              {actor.role === 'team_lead' && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#D8E3F2] dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] border border-[#8A9EBC]/40">
                  Domain: {actor.leadDomain}
                </span>
              )}
              {isReadOnly && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                  STRICT READ-ONLY OVERSIGHT
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] mt-2 tracking-wider uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              AWS SBG Operations Console
            </h1>
            <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80">
              Signed in as <span className="text-[#1B2C4E] dark:text-white font-semibold">{actor.email}</span> ({actor.title})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={refreshData} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] transition">
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button type="button" onClick={handleRefreshPermissions} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D8E3F2]/75 dark:bg-[#1E293B] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] transition">
              Claims
            </button>
            <button type="button" onClick={handleSignOut} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs font-bold text-red-700 dark:text-red-300 transition">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Scrollable Tabs for Mobile */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition ${
                tab === t.id
                  ? 'bg-[#2B5797] text-[#F8FAFD] shadow-sm'
                  : 'bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] text-[#232F3E]/80 dark:text-[#CBD5E1] hover:text-[#1B2C4E] dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-600/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-none" /> {statusMsg}
          </div>
        )}
        {errMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-none" /> {errMsg}
          </div>
        )}

        {tab === 'oversight' && oversight && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Institutional Oversight Dashboard
              </h2>
              <button
                type="button"
                onClick={() => downloadOversightDossierPdf({ oversight, events, sponsors, settings })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
              >
                <FileText className="w-4 h-4" /> Export Master Oversight Dossier PDF
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-5 rounded-xl shadow-sm">
                <p className="text-xs text-[#8A9EBC] font-bold uppercase">Events</p>
                <p className="text-3xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">{oversight.events.total}</p>
                <p className="text-[11px] text-[#2B5797] dark:text-[#60A5FA] font-semibold mt-1">{oversight.events.published} Published • {oversight.events.draft} Draft</p>
              </div>
              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-5 rounded-xl shadow-sm">
                <p className="text-xs text-[#8A9EBC] font-bold uppercase">Registrations &amp; Logistics</p>
                <p className="text-3xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">{oversight.registrations.confirmed}</p>
                <p className="text-[11px] text-[#232F3E]/80 dark:text-[#CBD5E1]/80 mt-1">
                  Hostellers: {oversight.registrations.hostellers} • Day Scholars: {oversight.registrations.dayScholars} • Teams: {oversight.registrations.teamCount}
                </p>
              </div>
              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-5 rounded-xl shadow-sm">
                <p className="text-xs text-[#8A9EBC] font-bold uppercase">Recruitment</p>
                <p className="text-3xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">{oversight.recruitment.total}</p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1">Selected: {oversight.recruitment.selected} • Interview: {oversight.recruitment.interview}</p>
              </div>
              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-5 rounded-xl shadow-sm">
                <p className="text-xs text-[#8A9EBC] font-bold uppercase">Net Treasury Reserve</p>
                <p className="text-3xl font-black text-[#2B5797] dark:text-[#60A5FA] mt-1">INR {oversight.finance.netBalance.toLocaleString('en-IN')}</p>
                <p className="text-[11px] text-[#232F3E]/75 dark:text-[#CBD5E1]/75 mt-1">Sponsor Inquiries: {oversight.sponsors.total} ({oversight.sponsors.confirmed} Confirmed)</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'events' && (
          <EventsAdminTab
            actor={actor}
            isSuperAdmin={isSuperAdmin}
            isTeamLead={isTeamLead}
            isReadOnly={isReadOnly}
            events={events}
            onRefresh={refreshEvents}
            onEventsUpdated={onEventsUpdated}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'registrations' && (
          <RegistrationsAdminTab
            isSuperAdmin={isSuperAdmin}
            isReadOnly={isReadOnly}
            events={events}
            registrations={registrations}
            settings={settings}
            onRefresh={refreshRegistrations}
            onEventsUpdated={onEventsUpdated}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'analytics' && (
          <AnalyticsAdminTab
            events={events}
            registrations={registrations}
            premiumQueue={premiumQueue}
            premiumPrice={settings.premiumPassPrice || 249}
          />
        )}

        {tab === 'premium_queue' && (
          <PremiumQueueAdminTab
            isSuperAdmin={isSuperAdmin}
            isReadOnly={isReadOnly}
            entries={premiumQueue}
            settings={settings}
            onSettingsUpdated={onSettingsUpdated}
            onRefresh={refreshPremiumQueue}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'shop' && (
          <ShopAdminTab
            isSuperAdmin={isSuperAdmin}
            isReadOnly={isReadOnly}
            settings={settings}
            orders={shopOrders}
            onSettingsUpdated={onSettingsUpdated}
            onRefresh={refreshShopOrders}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'recruitment' && (
          <RecruitmentAdminTab
            isSuperAdmin={isSuperAdmin}
            isReadOnly={isReadOnly}
            applications={applications}
            settings={settings}
            onSettingsUpdated={onSettingsUpdated}
            onRefresh={refreshApplications}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'finance' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Landmark className="w-5 h-5 text-[#2B5797] dark:text-[#60A5FA]" />
                <div>
                  <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                    Append-Only Treasury Ledger
                  </h2>
                  <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80">
                    Income: INR {finance.summary.totalIncome.toLocaleString('en-IN')} • Expense: INR{' '}
                    {finance.summary.totalExpense.toLocaleString('en-IN')} • Net:{' '}
                    <strong className="text-[#2B5797] dark:text-[#60A5FA]">INR {finance.summary.netBalance.toLocaleString('en-IN')}</strong>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => downloadFinanceStatementPdf(finance.summary, finance.sheets, finance.transactions, settings)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] transition">
                  <FileText className="w-3.5 h-3.5" /> Formal PDF Statement
                </button>
                <button type="button" onClick={() => exportFinanceWorkbook(finance.summary, finance.sheets, finance.transactions)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#334A6E] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] transition">
                  <Download className="w-3.5 h-3.5" /> Multi-Sheet XLSX
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setActiveSheetId('all')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${activeSheetId === 'all' ? 'bg-[#2B5797] text-[#F8FAFD]' : 'bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] text-[#232F3E]/80 dark:text-[#CBD5E1]'}`}>
                All Sheets
              </button>
              {finance.sheets.map((s) => (
                <button type="button" key={s.sheetId} onClick={() => setActiveSheetId(s.sheetId)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${activeSheetId === s.sheetId ? 'bg-[#2B5797] text-[#F8FAFD]' : 'bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] text-[#232F3E]/80 dark:text-[#CBD5E1]'}`}>
                  {s.sheetName} (INR {s.netBalance.toLocaleString('en-IN')})
                </button>
              ))}
            </div>

            {isSuperAdmin && (
              <form onSubmit={handleAddTx} className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 shadow-sm">
                <select value={newTx.type} onChange={(e) => { const t = e.target.value as FinanceType; setNewTx({ ...newTx, type: t, category: t === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0] }); }} className={inputCls}>
                  <option value="income">Income (+)</option>
                  <option value="expense">Expense (-)</option>
                </select>
                <input required type="number" min={1} step="0.01" placeholder="Amount (INR) *" value={newTx.amount} onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })} className={inputCls} />
                <select value={newTx.category} onChange={(e) => setNewTx({ ...newTx, category: e.target.value })} className={inputCls}>
                  {(newTx.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={newTx.paymentMode} onChange={(e) => setNewTx({ ...newTx, paymentMode: e.target.value as FinancePaymentMode })} className={inputCls}>
                  {['UPI', 'Bank Transfer', 'Cash', 'Card', 'Requisition'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <input required type="date" value={newTx.transactionDate} onChange={(e) => setNewTx({ ...newTx, transactionDate: e.target.value })} className={inputCls} />
                <input placeholder="Transaction Ref / UTR" value={newTx.transactionRef} onChange={(e) => setNewTx({ ...newTx, transactionRef: e.target.value })} className={inputCls} />
                <input required placeholder="Description *" value={newTx.description} onChange={(e) => setNewTx({ ...newTx, description: e.target.value })} className={`${inputCls} sm:col-span-2`} />
                <label className="sm:col-span-2 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] cursor-pointer hover:border-[#2B5797]">
                  <Paperclip className="w-3.5 h-3.5 text-[#2B5797] dark:text-[#60A5FA]" />
                  <span>{invoiceFile ? invoiceFile.name : 'Attach Bill / Invoice (PDF/Image, max 5MB)'}</span>
                  <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => setInvoiceFile(e.target.files?.[0] || null)} />
                </label>
                <button type="submit" className="sm:col-span-2 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] uppercase transition">
                  Append Transaction to {activeSheetId === 'all' ? 'General Treasury' : activeSheetId}
                </button>
              </form>
            )}

            <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl overflow-x-auto shadow-sm">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-[#D8E3F2]/60 dark:bg-[#162238] text-[#1B2C4E] dark:text-[#E6EEF9] border-b border-[#D8E3F2] dark:border-[#243554]">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Sheet</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Amount</th>
                    {isSuperAdmin && <th className="p-3">Delete</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8E3F2] dark:divide-[#243554]">
                  {visibleTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="p-3 text-[#232F3E]/75 dark:text-[#CBD5E1]/75">{tx.transactionDate}</td>
                      <td className="p-3 text-[#1B2C4E] dark:text-[#E6EEF9] font-medium">{tx.sheetName}</td>
                      <td className="p-3 text-[#232F3E]/85 dark:text-[#CBD5E1]">{tx.category} ({tx.paymentMode})</td>
                      <td className="p-3 text-[#1B2C4E] dark:text-[#E6EEF9]">
                        {tx.description}
                        {tx.attachmentUrl && <span className="ml-2 text-[10px] text-[#2B5797] dark:text-[#60A5FA] font-semibold">[Invoice Attached]</span>}
                      </td>
                      <td className={`p-3 font-bold ${tx.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        {tx.type === 'income' ? '+' : '-'} INR {tx.amount.toLocaleString('en-IN')}
                      </td>
                      {isSuperAdmin && (
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiClient.deleteFinanceTransaction(tx.id);
                              setStatusMsg('Transaction deleted (audited).');
                              setFinance(await apiClient.getFinanceData());
                            }}
                            className="text-red-600 dark:text-red-400 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'sponsors' && (
          <SponsorsContactTab
            isSuperAdmin={isSuperAdmin}
            sponsors={sponsors}
            contacts={contacts}
            onRefresh={refreshSponsorsAndContacts}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'announcements_roles' && (
          <AnnouncementsSettingsTab
            actor={actor}
            isSuperAdmin={isSuperAdmin}
            announcements={announcements}
            roles={roles}
            settings={settings}
            onSettingsUpdated={onSettingsUpdated}
            onRefresh={refreshAnnouncementsAndRoles}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'audit_dr' && (
          <div className="space-y-6">
            {isSuperAdmin && (
              <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-[#2B5797] dark:text-[#60A5FA]" />
                  <div>
                    <h3 className="text-lg font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">Disaster Recovery (Backup &amp; Safe Restore)</h3>
                    <p className="text-xs text-[#232F3E]/75 dark:text-[#CBD5E1]/75">
                      Restores system settings &amp; missing finance transactions while skipping server-protected collections.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const snap = await apiClient.exportBackup();
                      const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `awssbg-backup-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Export JSON Snapshot
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D8E3F2]/75 dark:bg-[#1E293B] border border-[#8A9EBC]/40 dark:border-[#334A6E] hover:border-[#2B5797] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" /> Safe Partial Restore
                    <input type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
                  </label>
                </div>
              </div>
            )}

            <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h2 className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Immutable Audit Trail ({filteredAuditLogs.length})
                </h2>
                <input
                  placeholder="Filter by action, module, actor..."
                  value={auditFilter}
                  onChange={(e) => setAuditFilter(e.target.value)}
                  className={`${inputCls} w-full sm:w-64`}
                />
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredAuditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#243554] text-xs flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <span className="font-mono text-[#2B5797] dark:text-[#60A5FA] font-bold">{log.actionType}</span>
                      <span className="text-[#8A9EBC] font-medium"> • {log.targetModule} ({log.targetEntityId})</span>
                      <p className="text-[#1B2C4E] dark:text-[#E6EEF9] mt-0.5">Actor: {log.actorEmail} ({log.actorRole})</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-[#8A9EBC]">{new Date(log.timestamp).toLocaleString()}</span>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiClient.deleteAuditLog(log.id);
                            setAuditLogs((prev) => prev.filter((item) => item.id !== log.id));
                          }}
                          className="text-red-600 dark:text-red-400 hover:text-red-700"
                          title="Delete audit log entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ManagementPanel;
