import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Database,
  Download,
  FileText,
  Landmark,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import DockNavbar from './DockNavbar';
import { apiClient } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import {
  downloadFinanceStatementPdf,
  downloadOversightDossierPdf,
  exportApplicationsSheet,
  exportFinanceWorkbook,
  exportRegistrationsSheet,
} from '../lib/exports';
import {
  ALLOWED_ROLES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  ORGANIZATIONAL_DOMAINS,
  type ActivityLog,
  type AppRole,
  type ApplicationRecord,
  type ApplicationStatus,
  type AuthenticatedActor,
  type ContactMessage,
  type EventMode,
  type EventRecord,
  type FinancePaymentMode,
  type FinanceTransaction,
  type FinanceType,
  type LeadDomain,
  type RegistrationRecord,
  type SponsorInquiry,
  type SponsorStatus,
  type SystemSettings,
  type UserRoleRecord,
} from '../shared/types';
import { SPONSOR_STATUSES } from '../shared/validators';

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
  | 'recruitment'
  | 'finance'
  | 'sponsors'
  | 'roles_settings'
  | 'audit_dr';

const ManagementPanel: React.FC<ManagementPanelProps> = ({
  settings,
  onSettingsUpdated,
  onEventsUpdated,
  onNavigate,
}) => {
  const [actor, setActor] = useState<AuthenticatedActor | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authErr, setAuthErr] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('oversight');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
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
  const [roles, setRoles] = useState<UserRoleRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<ActivityLog[]>([]);
  const [oversight, setOversight] = useState<ReturnType<typeof fallbackStore.getOversight> | null>(null);

  // Forms state
  const [newEvent, setNewEvent] = useState({
    title: '',
    tagline: '',
    category: 'Workshop',
    domainScope: 'Technical' as LeadDomain,
    startDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 10 * 86400000 + 3 * 3600000).toISOString().slice(0, 16),
    registrationDeadline: new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 16),
    timeDisplay: '10:00 AM - 1:00 PM IST',
    venue: 'VIT Bhopal Campus',
    mode: 'In-Person' as EventMode,
    speaker: '',
    description: '',
    longBio: '',
    maxCapacity: 100,
    registrationFee: 0,
  });

  const [regSearch, setRegSearch] = useState('');
  const [regEventFilter, setRegEventFilter] = useState('');
  const [selectedRosterReg, setSelectedRosterReg] = useState<RegistrationRecord | null>(null);

  const [activeSheetId, setActiveSheetId] = useState('general');
  const [newTx, setNewTx] = useState({
    type: 'income' as FinanceType,
    amount: '',
    category: 'Registration Fee',
    paymentMode: 'UPI' as FinancePaymentMode,
    transactionRef: '',
    transactionDate: new Date().toISOString().slice(0, 10),
    description: '',
  });

  const [roleForm, setRoleForm] = useState({
    targetEmail: '',
    role: 'team_lead' as AppRole,
    leadDomain: 'Technical' as LeadDomain,
    title: '',
  });

  const [settingsForm, setSettingsForm] = useState(settings);
  useEffect(() => setSettingsForm(settings), [settings]);

  const loadActor = async () => {
    setLoadingAuth(true);
    try {
      const a = await apiClient.getCurrentActor();
      setActor(a);
      if (a?.role === 'team_lead') setTab('events');
      else setTab('oversight');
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
    try {
      const evs = await apiClient.getEvents();
      setEvents(evs);

      if (currentActor.role === 'super_admin' || currentActor.role === 'faculty_coordinator') {
        const [regs, apps, fin, sp, msgs, rl, logs, ov] = await Promise.all([
          apiClient.listRegistrations(),
          apiClient.listApplications(),
          apiClient.getFinanceData(),
          apiClient.listSponsors(),
          apiClient.listContactMessages(),
          apiClient.listRoles(),
          apiClient.getAuditLogs(),
          apiClient.getOversight(),
        ]);
        setRegistrations(regs);
        setApplications(apps);
        setFinance(fin);
        setSponsors(sp);
        setContacts(msgs);
        setRoles(rl);
        setAuditLogs(logs);
        setOversight(ov);
      } else if (currentActor.role === 'team_lead') {
        const apps = await apiClient.listApplications();
        setApplications(apps);
      }
    } catch (err: any) {
      setErrMsg(err?.message || 'Failed loading panel data.');
    }
  };

  useEffect(() => {
    if (actor && actor.role !== 'member') {
      loadModuleData(actor);
    }
  }, [actor]);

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

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setStatusMsg(null);
    try {
      await apiClient.createDraftEvent({
        ...newEvent,
        domainScope: actor?.role === 'team_lead' ? actor.leadDomain : newEvent.domainScope,
        startDate: new Date(newEvent.startDate).toISOString(),
        endDate: new Date(newEvent.endDate).toISOString(),
        registrationDeadline: new Date(newEvent.registrationDeadline).toISOString(),
      });
      setStatusMsg('Draft event created.');
      setNewEvent({ ...newEvent, title: '', tagline: '', description: '', longBio: '' });
      if (actor) await loadModuleData(actor);
      onEventsUpdated();
    } catch (err: any) {
      setErrMsg(err?.message || 'Failed creating event.');
    }
  };

  const handleLifecycle = async (
    ev: EventRecord,
    action: 'publish' | 'unpublish' | 'archive' | 'delete'
  ) => {
    setErrMsg(null);
    try {
      await apiClient.transitionEventLifecycle(ev.id, action, ev.version);
      setStatusMsg(`Event "${ev.title}" -> ${action} succeeded.`);
      if (actor) await loadModuleData(actor);
      onEventsUpdated();
    } catch (err: any) {
      setErrMsg(err?.message || 'Lifecycle transition failed.');
    }
  };

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    try {
      await apiClient.addFinanceTransaction({
        sheetId: activeSheetId,
        type: newTx.type,
        amount: Number(newTx.amount),
        category: newTx.category,
        paymentMode: newTx.paymentMode,
        transactionRef: newTx.transactionRef,
        transactionDate: newTx.transactionDate,
        description: newTx.description,
      });
      setNewTx({ ...newTx, amount: '', transactionRef: '', description: '' });
      setStatusMsg('Transaction appended to immutable ledger.');
      if (actor) await loadModuleData(actor);
    } catch (err: any) {
      setErrMsg(err?.message || 'Failed adding transaction.');
    }
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    try {
      await apiClient.assignRole({
        targetEmail: roleForm.targetEmail,
        role: roleForm.role,
        leadDomain: roleForm.role === 'team_lead' ? roleForm.leadDomain : 'None',
        title: roleForm.title,
      });
      setRoleForm({ targetEmail: '', role: 'team_lead', leadDomain: 'Technical', title: '' });
      setStatusMsg('Role assigned & synced to audit log.');
      if (actor) await loadModuleData(actor);
    } catch (err: any) {
      setErrMsg(err?.message || 'Role assignment failed.');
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
      if (actor) await loadModuleData(actor);
    } catch (err: any) {
      setErrMsg(err?.message || 'Backup restore failed.');
    }
  };

  const isReadOnly = actor?.role === 'faculty_coordinator';
  const isSuperAdmin = actor?.role === 'super_admin';
  const isTeamLead = actor?.role === 'team_lead';

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <p className="text-sm text-[#888]">Verifying identity session...</p>
      </div>
    );
  }

  // Unauthenticated Sign-In Screen
  if (!actor) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
        <DockNavbar onNavigate={onNavigate} currentPage="admin" />
        <main className="flex-1 flex items-center justify-center p-6 pt-24">
          <div className="w-full max-w-md bg-[#111] border border-[#1f1f1f] rounded-2xl p-8 space-y-6 shadow-2xl">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-[#8b5cf6]/15 border border-[#8b5cf6]/30 flex items-center justify-center mx-auto text-[#8b5cf6]">
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-3xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Management Portal Sign-In
              </h1>
              <p className="text-xs text-[#888]">
                Signing in verifies identity only. Panel access requires an assigned RBAC role.
              </p>
            </div>

            {authErr && <p className="text-xs text-red-400 bg-red-500/10 p-3 rounded-lg">{authErr}</p>}
            {authMsg && <p className="text-xs text-emerald-400 bg-emerald-500/10 p-3 rounded-lg">{authMsg}</p>}

            {apiClient.isLiveBackend() ? (
              <div className="space-y-4">
                <button
                  onClick={() => apiClient.signInWithGoogle().catch((e) => setAuthErr(e.message))}
                  className="w-full py-3 rounded-xl bg-white text-black font-bold text-xs uppercase tracking-wider hover:bg-[#eee] transition"
                >
                  Continue with Google SSO
                </button>
                <div className="border-t border-[#1f1f1f] pt-4 space-y-2">
                  <input
                    type="email"
                    placeholder="Official Email for Magic Link"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <button
                    onClick={async () => {
                      setAuthErr(null);
                      try {
                        await apiClient.signInWithMagicLink(authEmail);
                        setAuthMsg('Magic sign-in link sent! Check your inbox.');
                      } catch (e: any) {
                        setAuthErr(e.message);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold uppercase tracking-wider transition"
                  >
                    Send Magic Sign-In Link
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
                  Offline / Local Fallback Mode active (Supabase env vars not set). Choose a test persona or enter an email:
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
                      onClick={() => {
                        const a = fallbackStore.demoSignIn(p.email);
                        setActor(a);
                      }}
                      className="text-left px-3.5 py-2.5 rounded-xl bg-[#0a0a0a] border border-[#2a2a2a] hover:border-[#8b5cf6] text-xs text-white transition"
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

  // Explicit Access Denied Screen for 'member' role (SPEC §2.3)
  if (actor.role === 'member') {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
        <DockNavbar onNavigate={onNavigate} currentPage="admin" />
        <main className="flex-1 flex items-center justify-center p-6 pt-24">
          <div className="w-full max-w-md bg-[#111] border border-red-500/30 rounded-2xl p-8 text-center space-y-5">
            <Lock className="w-12 h-12 text-red-400 mx-auto" />
            <h1 className="text-3xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Access Denied
            </h1>
            <p className="text-xs text-[#aaa] leading-relaxed">
              You are signed in as <span className="text-white font-bold">{actor.email}</span> with the default{' '}
              <span className="font-mono text-[#a78bfa]">member</span> role. Management routes require an active role assigned by a Super Admin.
            </p>
            {statusMsg && <p className="text-xs text-[#a78bfa]">{statusMsg}</p>}
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={handleRefreshPermissions}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Permissions
              </button>
              <button
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1a1a1a] hover:bg-[#2a2a2a] text-[#ccc] text-xs font-bold transition"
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
    ...(!isTeamLead ? [{ id: 'registrations' as const, label: 'Registrations' }] : []),
    { id: 'recruitment', label: 'Recruitment' },
    ...(!isTeamLead ? [{ id: 'finance' as const, label: 'Finance' }] : []),
    ...(!isTeamLead ? [{ id: 'sponsors' as const, label: 'Sponsors & Inbox' }] : []),
    ...(!isTeamLead ? [{ id: 'roles_settings' as const, label: 'Roles & Settings' }] : []),
    ...(!isTeamLead ? [{ id: 'audit_dr' as const, label: 'Audit & Backup' }] : []),
  ];

  const filteredRegistrations = registrations.filter((r) => {
    if (regEventFilter && r.eventId !== regEventFilter) return false;
    if (!regSearch.trim()) return true;
    const q = regSearch.toLowerCase();
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.registrationCode.toLowerCase().includes(q) ||
      r.regNumber.toLowerCase().includes(q)
    );
  });

  const visibleTransactions =
    activeSheetId === 'all'
      ? finance.transactions
      : finance.transactions.filter((t) => t.sheetId === activeSheetId);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <DockNavbar onNavigate={onNavigate} currentPage="admin" />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Top Identity Bar */}
        <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="section-tag">{actor.role.replace('_', ' ')}</span>
              {actor.role === 'team_lead' && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#1a1a1a] text-[#a78bfa] border border-[#2a2a2a]">
                  Domain: {actor.leadDomain}
                </span>
              )}
              {isReadOnly && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  STRICT READ-ONLY OVERSIGHT
                </span>
              )}
            </div>
            <h1 className="text-3xl text-white mt-2 tracking-wider uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              AWS SBG Operations Console
            </h1>
            <p className="text-xs text-[#888]">
              Signed in as <span className="text-white font-semibold">{actor.email}</span> ({actor.title})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefreshPermissions}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1a1a1a] hover:bg-[#2a2a2a] text-xs font-bold text-[#ccc] transition"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Claims
            </button>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-xs font-bold text-red-300 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                tab === t.id
                  ? 'bg-[#8b5cf6] text-white'
                  : 'bg-[#111] border border-[#1f1f1f] text-[#888] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-none" /> {statusMsg}
          </div>
        )}
        {errMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-none" /> {errMsg}
          </div>
        )}

        {/* TAB: OVERSIGHT */}
        {tab === 'oversight' && oversight && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Institutional Oversight Dashboard
              </h2>
              <button
                onClick={() =>
                  downloadOversightDossierPdf({ oversight, events, sponsors, settings })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold uppercase tracking-wider transition"
              >
                <FileText className="w-4 h-4" /> Export Master Oversight Dossier PDF
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#111] border border-[#1f1f1f] p-5 rounded-xl">
                <p className="text-xs text-[#888] font-bold uppercase">Events</p>
                <p className="text-3xl font-black text-white mt-1">{oversight.events.total}</p>
                <p className="text-[11px] text-[#a78bfa] mt-1">
                  {oversight.events.published} Published • {oversight.events.draft} Draft
                </p>
              </div>
              <div className="bg-[#111] border border-[#1f1f1f] p-5 rounded-xl">
                <p className="text-xs text-[#888] font-bold uppercase">Registrations & Logistics</p>
                <p className="text-3xl font-black text-white mt-1">{oversight.registrations.confirmed}</p>
                <p className="text-[11px] text-[#aaa] mt-1">
                  Hostellers: {oversight.registrations.hostellers} • Day Scholars: {oversight.registrations.dayScholars} • Teams: {oversight.registrations.teamCount}
                </p>
              </div>
              <div className="bg-[#111] border border-[#1f1f1f] p-5 rounded-xl">
                <p className="text-xs text-[#888] font-bold uppercase">Recruitment</p>
                <p className="text-3xl font-black text-white mt-1">{oversight.recruitment.total}</p>
                <p className="text-[11px] text-emerald-400 mt-1">
                  Selected: {oversight.recruitment.selected} • Interview: {oversight.recruitment.interview}
                </p>
              </div>
              <div className="bg-[#111] border border-[#1f1f1f] p-5 rounded-xl">
                <p className="text-xs text-[#888] font-bold uppercase">Net Treasury Reserve</p>
                <p className="text-3xl font-black text-[#a78bfa] mt-1">
                  INR {oversight.finance.netBalance.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-[#888] mt-1">
                  Sponsor Inquiries: {oversight.sponsors.total} ({oversight.sponsors.confirmed} Confirmed)
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB: EVENTS */}
        {tab === 'events' && (
          <div className="space-y-6">
            {!isReadOnly && (
              <form onSubmit={handleCreateEvent} className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-4">
                <h2 className="text-xl text-white uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  <Plus className="w-4 h-4 text-[#8b5cf6]" /> Create Draft Event
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    minLength={5}
                    placeholder="Event Title (5-120 chars) *"
                    value={newEvent.title}
                    onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Tagline"
                    value={newEvent.tagline}
                    onChange={(e) => setNewEvent({ ...newEvent, tagline: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <select
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  >
                    {['Workshop', 'Hackathon', 'Bootcamp', 'Community Day', 'Study Group', 'Tech Talk'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    disabled={isTeamLead}
                    value={isTeamLead ? actor.leadDomain : newEvent.domainScope}
                    onChange={(e) => setNewEvent({ ...newEvent, domainScope: e.target.value as LeadDomain })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white disabled:opacity-60"
                  >
                    {ORGANIZATIONAL_DOMAINS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Venue *"
                    value={newEvent.venue}
                    onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    type="number"
                    min={0}
                    placeholder="Fee (0 = Free)"
                    value={newEvent.registrationFee}
                    onChange={(e) => setNewEvent({ ...newEvent, registrationFee: Number(e.target.value) })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    type="number"
                    min={0}
                    placeholder="Max Capacity (0 = Unlimited)"
                    value={newEvent.maxCapacity}
                    onChange={(e) => setNewEvent({ ...newEvent, maxCapacity: Number(e.target.value) })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    type="datetime-local"
                    value={newEvent.startDate}
                    onChange={(e) => setNewEvent({ ...newEvent, startDate: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <input
                    required
                    type="datetime-local"
                    value={newEvent.endDate}
                    onChange={(e) => setNewEvent({ ...newEvent, endDate: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                </div>
                <textarea
                  required
                  minLength={20}
                  rows={2}
                  placeholder="Short Description (20+ chars) *"
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />
                <textarea
                  required
                  minLength={50}
                  rows={2}
                  placeholder="Detailed Long Bio (50+ chars) *"
                  value={newEvent.longBio}
                  onChange={(e) => setNewEvent({ ...newEvent, longBio: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold uppercase"
                >
                  Save as Draft
                </button>
              </form>
            )}

            <div className="space-y-3">
              {events.map((ev) => (
                <div key={ev.id} className="bg-[#111] border border-[#1f1f1f] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        ev.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : ev.status === 'draft'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-[#222] text-[#999]'
                      }`}>
                        {ev.status}
                      </span>
                      <span className="text-[11px] text-[#888]">{ev.domainScope} • {ev.category}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white mt-1">{ev.title}</h3>
                    <p className="text-xs text-[#888]">
                      Seats: {ev.currentRegistrations}/{ev.maxCapacity || '∞'} • Fee: INR {ev.registrationFee} • v{ev.version}
                    </p>
                  </div>

                  {isSuperAdmin && (
                    <div className="flex flex-wrap gap-2">
                      {ev.status !== 'published' && (
                        <button
                          onClick={() => handleLifecycle(ev, 'publish')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                        >
                          Publish
                        </button>
                      )}
                      {ev.status === 'published' && (
                        <button
                          onClick={() => handleLifecycle(ev, 'unpublish')}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
                        >
                          Unpublish
                        </button>
                      )}
                      {ev.status !== 'archived' && (
                        <button
                          onClick={() => handleLifecycle(ev, 'archive')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#222] hover:bg-[#333] text-xs font-bold text-[#ccc]"
                        >
                          <Archive className="w-3.5 h-3.5" /> Archive
                        </button>
                      )}
                      <button
                        onClick={() => handleLifecycle(ev, 'delete')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-bold text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: REGISTRATIONS */}
        {tab === 'registrations' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <input
                  placeholder="Search name, email, code, reg no..."
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#111] border border-[#2a2a2a] text-xs text-white w-64"
                />
                <select
                  value={regEventFilter}
                  onChange={(e) => setRegEventFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#111] border border-[#2a2a2a] text-xs text-white"
                >
                  <option value="">All Events</option>
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => exportRegistrationsSheet(filteredRegistrations)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white"
              >
                <Download className="w-3.5 h-3.5" /> Export XLSX
              </button>
            </div>

            <div className="overflow-x-auto bg-[#111] border border-[#1f1f1f] rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0a0a0a] text-[#888] uppercase border-b border-[#1f1f1f]">
                  <tr>
                    <th className="p-3">Code</th>
                    <th className="p-3">Participant</th>
                    <th className="p-3">Event</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Check-In</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f1f1f]">
                  {filteredRegistrations.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3 font-mono text-[#a78bfa]">{r.registrationCode}</td>
                      <td className="p-3">
                        <p className="font-bold text-white">{r.fullName}</p>
                        <p className="text-[11px] text-[#888]">{r.email} • {r.residenceType}</p>
                      </td>
                      <td className="p-3 text-[#ccc]">
                        {r.eventTitle} ({r.registrationMode})
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-[#1a1a1a] text-[10px] font-bold uppercase text-white">
                          {r.registrationStatus} / {r.paymentStatus}
                        </span>
                      </td>
                      <td className="p-3">
                        {!isReadOnly ? (
                          <button
                            onClick={async () => {
                              await apiClient.toggleCheckIn(r.id, !r.checkedIn);
                              if (actor) await loadModuleData(actor);
                            }}
                            className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                              r.checkedIn ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#222] text-[#999]'
                            }`}
                          >
                            {r.checkedIn ? 'Checked In' : 'Mark Check-In'}
                          </button>
                        ) : (
                          <span>{r.checkedIn ? 'Yes' : 'No'}</span>
                        )}
                      </td>
                      <td className="p-3 flex gap-2">
                        {r.teammates.length > 0 && (
                          <button
                            onClick={() => setSelectedRosterReg(r)}
                            className="px-2.5 py-1 rounded bg-[#1a1a1a] text-[#a78bfa] text-[10px] font-bold"
                          >
                            Roster ({r.teamSize})
                          </button>
                        )}
                        {isSuperAdmin && r.registrationStatus !== 'cancelled' && (
                          <button
                            onClick={async () => {
                              const res = await apiClient.cancelRegistration(r.id, 'Super admin cancel');
                              setStatusMsg(
                                res.promoted
                                  ? `Cancelled ${r.registrationCode}; promoted waitlisted ${res.promoted.registrationCode}!`
                                  : `Cancelled ${r.registrationCode}.`
                              );
                              if (actor) await loadModuleData(actor);
                              onEventsUpdated();
                            }}
                            className="px-2.5 py-1 rounded bg-red-500/15 text-red-300 text-[10px] font-bold"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredRegistrations.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-[#777]">
                        No registrations matching filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {selectedRosterReg && (
              <div className="bg-[#111] border border-[#8b5cf6] rounded-xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="text-sm font-bold text-white">
                    Team Roster: {selectedRosterReg.teamName} ({selectedRosterReg.registrationCode})
                  </h4>
                  <button onClick={() => setSelectedRosterReg(null)} className="text-xs text-[#888]">
                    Close
                  </button>
                </div>
                {selectedRosterReg.teammates.map((m, i) => (
                  <p key={i} className="text-xs text-[#ccc]">
                    {i + 1}. {m.fullName} ({m.regNumber}) — {m.email} • {m.residenceType}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: RECRUITMENT */}
        {tab === 'recruitment' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Candidate Pipeline ({applications.length})
              </h2>
              <button
                onClick={() => exportApplicationsSheet(applications)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white"
              >
                <Download className="w-3.5 h-3.5" /> Export Candidates XLSX
              </button>
            </div>

            <div className="space-y-3">
              {applications.map((app) => (
                <div key={app.id} className="bg-[#111] border border-[#1f1f1f] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs text-[#a78bfa]">{app.applicationCode}</span>
                      <h3 className="text-base font-bold text-white">{app.fullName} ({app.regNumber})</h3>
                      <p className="text-xs text-[#888]">
                        {app.email} • Teams: {app.teams.join(', ')} • Status: <strong className="text-white">{app.status}</strong>
                      </p>
                    </div>

                    {!isReadOnly && (
                      <div className="flex flex-wrap gap-1.5 items-center">
                        {(isSuperAdmin
                          ? (['applied', 'shortlisted', 'interview', 'selected', 'rejected'] as ApplicationStatus[])
                          : (['applied', 'shortlisted', 'interview'] as ApplicationStatus[])
                        ).map((st) => (
                          <button
                            key={st}
                            onClick={async () => {
                              try {
                                await apiClient.evaluateApplication(app.id, { status: st });
                                if (actor) await loadModuleData(actor);
                              } catch (e: any) {
                                setErrMsg(e.message);
                              }
                            }}
                            className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase ${
                              app.status === st
                                ? 'bg-[#8b5cf6] text-white'
                                : 'bg-[#1a1a1a] text-[#888] hover:text-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#bbb]">{app.statementOfPurpose}</p>
                </div>
              ))}
              {applications.length === 0 && (
                <div className="p-8 bg-[#111] border border-[#1f1f1f] rounded-xl text-center text-xs text-[#777]">
                  No candidate applications in your scope yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: FINANCE */}
        {tab === 'finance' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Landmark className="w-5 h-5 text-[#8b5cf6]" />
                <div>
                  <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                    Append-Only Treasury Ledger
                  </h2>
                  <p className="text-xs text-[#888]">
                    Income: INR {finance.summary.totalIncome.toLocaleString('en-IN')} • Expense: INR{' '}
                    {finance.summary.totalExpense.toLocaleString('en-IN')} • Net:{' '}
                    <strong className="text-[#a78bfa]">INR {finance.summary.netBalance.toLocaleString('en-IN')}</strong>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    downloadFinanceStatementPdf(
                      finance.summary,
                      finance.sheets,
                      finance.transactions,
                      settings
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white"
                >
                  <FileText className="w-3.5 h-3.5" /> Formal PDF Statement
                </button>
                <button
                  onClick={() =>
                    exportFinanceWorkbook(finance.summary, finance.sheets, finance.transactions)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] text-xs font-bold text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Multi-Sheet XLSX
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveSheetId('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  activeSheetId === 'all' ? 'bg-[#8b5cf6] text-white' : 'bg-[#111] text-[#888]'
                }`}
              >
                All Sheets
              </button>
              {finance.sheets.map((s) => (
                <button
                  key={s.sheetId}
                  onClick={() => setActiveSheetId(s.sheetId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    activeSheetId === s.sheetId ? 'bg-[#8b5cf6] text-white' : 'bg-[#111] text-[#888]'
                  }`}
                >
                  {s.sheetName} (INR {s.netBalance.toLocaleString('en-IN')})
                </button>
              ))}
            </div>

            {isSuperAdmin && (
              <form onSubmit={handleAddTx} className="bg-[#111] border border-[#1f1f1f] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={newTx.type}
                  onChange={(e) => {
                    const t = e.target.value as FinanceType;
                    setNewTx({
                      ...newTx,
                      type: t,
                      category: t === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
                    });
                  }}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                >
                  <option value="income">Income (+)</option>
                  <option value="expense">Expense (-)</option>
                </select>
                <input
                  required
                  type="number"
                  min={1}
                  step="0.01"
                  placeholder="Amount (INR) *"
                  value={newTx.amount}
                  onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />
                <select
                  value={newTx.category}
                  onChange={(e) => setNewTx({ ...newTx, category: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                >
                  {(newTx.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={newTx.paymentMode}
                  onChange={(e) => setNewTx({ ...newTx, paymentMode: e.target.value as FinancePaymentMode })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                >
                  {['UPI', 'Bank Transfer', 'Cash', 'Card', 'Requisition'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <input
                  required
                  type="date"
                  value={newTx.transactionDate}
                  onChange={(e) => setNewTx({ ...newTx, transactionDate: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />
                <input
                  placeholder="Transaction Ref / UTR"
                  value={newTx.transactionRef}
                  onChange={(e) => setNewTx({ ...newTx, transactionRef: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />
                <input
                  required
                  placeholder="Description *"
                  value={newTx.description}
                  onChange={(e) => setNewTx({ ...newTx, description: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white sm:col-span-2"
                />
                <button
                  type="submit"
                  className="sm:col-span-4 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white uppercase"
                >
                  Append Transaction to {activeSheetId === 'all' ? 'General Treasury' : activeSheetId}
                </button>
              </form>
            )}

            <div className="bg-[#111] border border-[#1f1f1f] rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0a0a0a] text-[#888] border-b border-[#1f1f1f]">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Sheet</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Amount</th>
                    {isSuperAdmin && <th className="p-3">Delete</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f1f1f]">
                  {visibleTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="p-3 text-[#aaa]">{tx.transactionDate}</td>
                      <td className="p-3 text-[#ccc]">{tx.sheetName}</td>
                      <td className="p-3">{tx.category} ({tx.paymentMode})</td>
                      <td className="p-3 text-white">{tx.description}</td>
                      <td className={`p-3 font-bold ${tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.type === 'income' ? '+' : '-'} INR {tx.amount.toLocaleString('en-IN')}
                      </td>
                      {isSuperAdmin && (
                        <td className="p-3">
                          <button
                            onClick={async () => {
                              await apiClient.deleteFinanceTransaction(tx.id);
                              if (actor) await loadModuleData(actor);
                            }}
                            className="text-red-400 hover:text-red-300"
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

        {/* TAB: SPONSORS & INBOX */}
        {tab === 'sponsors' && (
          <div className="space-y-6">
            <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Sponsor Pipeline ({sponsors.length})
            </h2>
            <div className="space-y-3">
              {sponsors.map((sp) => (
                <div key={sp.id} className="bg-[#111] border border-[#1f1f1f] rounded-xl p-4 flex flex-wrap justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <span className="font-mono text-xs text-[#a78bfa]">{sp.inquiryCode} • {sp.tier}</span>
                    <h3 className="text-base font-bold text-white">{sp.organizationName} ({sp.contactName})</h3>
                    <p className="text-xs text-[#888]">{sp.email} • {sp.phone} • {sp.eventInterest}</p>
                    <p className="text-xs text-[#bbb]">{sp.message}</p>
                  </div>
                  {isSuperAdmin && (
                    <div className="flex flex-col gap-2 items-end">
                      <select
                        value={sp.status}
                        onChange={async (e) => {
                          await apiClient.updateSponsor(sp.id, { status: e.target.value as SponsorStatus });
                          if (actor) await loadModuleData(actor);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                      >
                        {SPONSOR_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      {!sp.syncedFinanceTxId && (
                        <button
                          onClick={async () => {
                            const amtStr = window.prompt('Confirmed sponsorship amount (INR):', '25000');
                            if (!amtStr) return;
                            try {
                              await apiClient.updateSponsor(sp.id, {
                                pledgedAmount: Number(amtStr),
                                syncToFinance: true,
                              });
                              setStatusMsg('Synced confirmed sponsorship to Finance income ledger!');
                              if (actor) await loadModuleData(actor);
                            } catch (err: any) {
                              setErrMsg(err.message);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                        >
                          Sync to Finance Income
                        </button>
                      )}
                      {sp.syncedFinanceTxId && (
                        <span className="text-[10px] text-emerald-400 font-bold">Synced to Treasury</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {sponsors.length === 0 && (
                <p className="text-xs text-[#777]">No sponsor inquiries submitted yet.</p>
              )}
            </div>

            <h2 className="text-2xl text-white uppercase tracking-wider pt-4" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Contact Messages ({contacts.length})
            </h2>
            <div className="space-y-2">
              {contacts.map((m) => (
                <div key={m.id} className="bg-[#111] border border-[#1f1f1f] rounded-xl p-4">
                  <p className="text-xs font-bold text-white">{m.subject} — {m.fullName} ({m.email})</p>
                  <p className="text-xs text-[#aaa] mt-1">{m.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: ROLES & SETTINGS */}
        {tab === 'roles_settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-4">
              <h2 className="text-2xl text-white uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                <Users className="w-5 h-5 text-[#8b5cf6]" /> RBAC Role Roster
              </h2>

              {isSuperAdmin && (
                <form onSubmit={handleAssignRole} className="space-y-3 border-b border-[#1f1f1f] pb-4">
                  <input
                    required
                    type="email"
                    placeholder="Target User Email (must have signed in once)"
                    value={roleForm.targetEmail}
                    onChange={(e) => setRoleForm({ ...roleForm, targetEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={roleForm.role}
                      onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value as AppRole })}
                      className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                    >
                      {ALLOWED_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                    <select
                      disabled={roleForm.role !== 'team_lead'}
                      value={roleForm.role === 'team_lead' ? roleForm.leadDomain : 'None'}
                      onChange={(e) => setRoleForm({ ...roleForm, leadDomain: e.target.value as LeadDomain })}
                      className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white disabled:opacity-50"
                    >
                      {ORGANIZATIONAL_DOMAINS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    placeholder="Custom Title (optional)"
                    value={roleForm.title}
                    onChange={(e) => setRoleForm({ ...roleForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white uppercase"
                  >
                    Assign / Update Role
                  </button>
                </form>
              )}

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {roles.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-[#0a0a0a] border border-[#1f1f1f] flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-white">{r.email}</p>
                      <p className="text-[#888]">{r.title} • Domain: {r.leadDomain}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#8b5cf6]/20 text-[#a78bfa] font-bold uppercase text-[10px]">
                      {r.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-4">
              <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Global System Settings
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!isSuperAdmin) return;
                  const updated = await apiClient.updateSettings(settingsForm);
                  onSettingsUpdated(updated);
                  setStatusMsg('Global system settings updated.');
                }}
                className="space-y-3"
              >
                <label className="flex items-center gap-2 text-xs text-white">
                  <input
                    type="checkbox"
                    disabled={!isSuperAdmin}
                    checked={settingsForm.isHiringOpen}
                    onChange={(e) => setSettingsForm({ ...settingsForm, isHiringOpen: e.target.checked })}
                  />
                  Recruitment Hiring Open
                </label>
                <label className="flex items-center gap-2 text-xs text-white">
                  <input
                    type="checkbox"
                    disabled={!isSuperAdmin}
                    checked={settingsForm.showAnnouncement}
                    onChange={(e) => setSettingsForm({ ...settingsForm, showAnnouncement: e.target.checked })}
                  />
                  Show Public Announcement Banner
                </label>
                <input
                  disabled={!isSuperAdmin}
                  value={settingsForm.announcementHeadline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, announcementHeadline: e.target.value })}
                  placeholder="Announcement Headline"
                  className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />
                <input
                  disabled={!isSuperAdmin}
                  value={settingsForm.contactEmail}
                  onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
                  placeholder="Contact Email"
                  className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                />
                {isSuperAdmin && (
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white uppercase"
                  >
                    Save Global Settings
                  </button>
                )}
              </form>
            </div>
          </div>
        )}

        {/* TAB: AUDIT & DISASTER RECOVERY */}
        {tab === 'audit_dr' && (
          <div className="space-y-6">
            {isSuperAdmin && (
              <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-[#8b5cf6]" />
                  <div>
                    <h3 className="text-lg font-bold text-white">Disaster Recovery (Backup & Safe Restore)</h3>
                    <p className="text-xs text-[#888]">
                      Restores system settings & missing finance transactions while skipping server-protected collections.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white"
                  >
                    <Download className="w-3.5 h-3.5" /> Export JSON Snapshot
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] text-xs font-bold text-white cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Safe Partial Restore
                    <input type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
                  </label>
                </div>
              </div>
            )}

            <div className="bg-[#111] border border-[#1f1f1f] rounded-2xl p-6 space-y-3">
              <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Immutable Audit Trail ({auditLogs.length})
              </h2>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-[#0a0a0a] border border-[#1f1f1f] text-xs flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-mono text-[#a78bfa] font-bold">{log.actionType}</span>
                      <span className="text-[#888]"> • {log.targetModule} ({log.targetEntityId})</span>
                      <p className="text-[#ccc] mt-0.5">
                        Actor: {log.actorEmail} ({log.actorRole})
                      </p>
                    </div>
                    <span className="text-[11px] text-[#666]">{new Date(log.timestamp).toLocaleString()}</span>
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
