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
import { EventsAdminTab } from './admin/EventsAdminTab';
import { RecruitmentAdminTab } from './admin/RecruitmentAdminTab';
import { RegistrationsAdminTab } from './admin/RegistrationsAdminTab';
import { SponsorsContactTab } from './admin/SponsorsContactTab';
import { apiClient } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import { downloadFinanceStatementPdf, downloadOversightDossierPdf, exportFinanceWorkbook } from '../lib/exports';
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
  type RegistrationRecord,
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
  | 'recruitment'
  | 'finance'
  | 'sponsors'
  | 'announcements_roles'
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
        const [regs, apps, fin, sp, msgs, anns, rl, logs, ov] = await Promise.all([
          apiClient.listRegistrations(),
          apiClient.listApplications(),
          apiClient.getFinanceData(),
          apiClient.listSponsors(),
          apiClient.listContactMessages(),
          apiClient.listAnnouncements(true),
          apiClient.listRoles(),
          apiClient.getAuditLogs(),
          apiClient.getOversight(),
        ]);
        setRegistrations(regs);
        setApplications(apps);
        setFinance(fin);
        setSponsors(sp);
        setContacts(msgs);
        setAnnouncements(anns);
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

  const refreshData = async () => {
    if (actor) await loadModuleData(actor);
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
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <p className="text-sm text-[#888]">Verifying identity session...</p>
      </div>
    );
  }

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
                      onClick={() => setActor(fallbackStore.demoSignIn(p.email))}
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
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <DockNavbar onNavigate={onNavigate} currentPage="admin" />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-8 max-w-7xl mx-auto w-full space-y-6">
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
            <button onClick={handleRefreshPermissions} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1a1a1a] hover:bg-[#2a2a2a] text-xs font-bold text-[#ccc] transition">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Claims
            </button>
            <button onClick={handleSignOut} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-xs font-bold text-red-300 transition">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                tab === t.id ? 'bg-[#8b5cf6] text-white' : 'bg-[#111] border border-[#1f1f1f] text-[#888] hover:text-white'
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

        {tab === 'oversight' && oversight && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                Institutional Oversight Dashboard
              </h2>
              <button
                onClick={() => downloadOversightDossierPdf({ oversight, events, sponsors, settings })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold uppercase tracking-wider transition"
              >
                <FileText className="w-4 h-4" /> Export Master Oversight Dossier PDF
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#111] border border-[#1f1f1f] p-5 rounded-xl">
                <p className="text-xs text-[#888] font-bold uppercase">Events</p>
                <p className="text-3xl font-black text-white mt-1">{oversight.events.total}</p>
                <p className="text-[11px] text-[#a78bfa] mt-1">{oversight.events.published} Published • {oversight.events.draft} Draft</p>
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
                <p className="text-[11px] text-emerald-400 mt-1">Selected: {oversight.recruitment.selected} • Interview: {oversight.recruitment.interview}</p>
              </div>
              <div className="bg-[#111] border border-[#1f1f1f] p-5 rounded-xl">
                <p className="text-xs text-[#888] font-bold uppercase">Net Treasury Reserve</p>
                <p className="text-3xl font-black text-[#a78bfa] mt-1">INR {oversight.finance.netBalance.toLocaleString('en-IN')}</p>
                <p className="text-[11px] text-[#888] mt-1">Sponsor Inquiries: {oversight.sponsors.total} ({oversight.sponsors.confirmed} Confirmed)</p>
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
            onRefresh={refreshData}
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
            onRefresh={refreshData}
            onEventsUpdated={onEventsUpdated}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

        {tab === 'recruitment' && (
          <RecruitmentAdminTab
            isSuperAdmin={isSuperAdmin}
            isReadOnly={isReadOnly}
            applications={applications}
            onRefresh={refreshData}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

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
                <button onClick={() => downloadFinanceStatementPdf(finance.summary, finance.sheets, finance.transactions, settings)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white">
                  <FileText className="w-3.5 h-3.5" /> Formal PDF Statement
                </button>
                <button onClick={() => exportFinanceWorkbook(finance.summary, finance.sheets, finance.transactions)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] text-xs font-bold text-white">
                  <Download className="w-3.5 h-3.5" /> Multi-Sheet XLSX
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={() => setActiveSheetId('all')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${activeSheetId === 'all' ? 'bg-[#8b5cf6] text-white' : 'bg-[#111] text-[#888]'}`}>
                All Sheets
              </button>
              {finance.sheets.map((s) => (
                <button key={s.sheetId} onClick={() => setActiveSheetId(s.sheetId)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${activeSheetId === s.sheetId ? 'bg-[#8b5cf6] text-white' : 'bg-[#111] text-[#888]'}`}>
                  {s.sheetName} (INR {s.netBalance.toLocaleString('en-IN')})
                </button>
              ))}
            </div>

            {isSuperAdmin && (
              <form onSubmit={handleAddTx} className="bg-[#111] border border-[#1f1f1f] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select value={newTx.type} onChange={(e) => { const t = e.target.value as FinanceType; setNewTx({ ...newTx, type: t, category: t === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0] }); }} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white">
                  <option value="income">Income (+)</option>
                  <option value="expense">Expense (-)</option>
                </select>
                <input required type="number" min={1} step="0.01" placeholder="Amount (INR) *" value={newTx.amount} onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
                <select value={newTx.category} onChange={(e) => setNewTx({ ...newTx, category: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white">
                  {(newTx.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={newTx.paymentMode} onChange={(e) => setNewTx({ ...newTx, paymentMode: e.target.value as FinancePaymentMode })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white">
                  {['UPI', 'Bank Transfer', 'Cash', 'Card', 'Requisition'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <input required type="date" value={newTx.transactionDate} onChange={(e) => setNewTx({ ...newTx, transactionDate: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
                <input placeholder="Transaction Ref / UTR" value={newTx.transactionRef} onChange={(e) => setNewTx({ ...newTx, transactionRef: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white" />
                <input required placeholder="Description *" value={newTx.description} onChange={(e) => setNewTx({ ...newTx, description: e.target.value })} className="px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white sm:col-span-2" />
                <label className="sm:col-span-2 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-[#ccc] cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5 text-[#8b5cf6]" />
                  <span>{invoiceFile ? invoiceFile.name : 'Attach Bill / Invoice (PDF/Image, max 5MB)'}</span>
                  <input type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => setInvoiceFile(e.target.files?.[0] || null)} />
                </label>
                <button type="submit" className="sm:col-span-2 py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-xs font-bold text-white uppercase">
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
                      <td className="p-3 text-white">
                        {tx.description}
                        {tx.attachmentUrl && <span className="ml-2 text-[10px] text-[#a78bfa]">[Invoice Attached]</span>}
                      </td>
                      <td className={`p-3 font-bold ${tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.type === 'income' ? '+' : '-'} INR {tx.amount.toLocaleString('en-IN')}
                      </td>
                      {isSuperAdmin && (
                        <td className="p-3">
                          <button
                            onClick={async () => {
                              await apiClient.deleteFinanceTransaction(tx.id);
                              setStatusMsg('Transaction deleted (audited).');
                              await refreshData();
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

        {tab === 'sponsors' && (
          <SponsorsContactTab
            isSuperAdmin={isSuperAdmin}
            sponsors={sponsors}
            contacts={contacts}
            onRefresh={refreshData}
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
            onSettingsUpdated={(s) => {
              onSettingsUpdated(s);
              refreshData();
            }}
            onRefresh={refreshData}
            onStatus={setStatusMsg}
            onError={setErrMsg}
          />
        )}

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
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h2 className="text-2xl text-white uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                  Immutable Audit Trail ({filteredAuditLogs.length})
                </h2>
                <input
                  placeholder="Filter by action, module, actor..."
                  value={auditFilter}
                  onChange={(e) => setAuditFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white w-64"
                />
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredAuditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-[#0a0a0a] border border-[#1f1f1f] text-xs flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <span className="font-mono text-[#a78bfa] font-bold">{log.actionType}</span>
                      <span className="text-[#888]"> • {log.targetModule} ({log.targetEntityId})</span>
                      <p className="text-[#ccc] mt-0.5">Actor: {log.actorEmail} ({log.actorRole})</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-[#666]">{new Date(log.timestamp).toLocaleString()}</span>
                      {isSuperAdmin && (
                        <button
                          onClick={async () => {
                            await apiClient.deleteAuditLog(log.id);
                            await refreshData();
                          }}
                          className="text-red-400 hover:text-red-300"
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
