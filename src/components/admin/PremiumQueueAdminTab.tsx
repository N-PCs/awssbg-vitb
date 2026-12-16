import React, { useMemo, useState } from 'react';
import { Download, ExternalLink, Play, Power, Search, Trash2, Users } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { isValidCloudinaryProofUrl } from '../../shared/validators';
import {
  COMMUNITY_DAY_PAID_CAP,
  type PremiumQueueRecord,
  type PremiumQueueStatus,
  type SystemSettings,
} from '../../shared/types';

interface PremiumQueueAdminTabProps {
  isSuperAdmin: boolean;
  isReadOnly: boolean;
  entries: PremiumQueueRecord[];
  settings: SystemSettings;
  onSettingsUpdated: (s: SystemSettings) => void;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

const STATUS_BADGE: Record<PremiumQueueStatus, string> = {
  waiting: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  invited: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  converted: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  removed: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
};

export const PremiumQueueAdminTab: React.FC<PremiumQueueAdminTabProps> = ({
  isSuperAdmin,
  isReadOnly,
  entries,
  settings,
  onSettingsUpdated,
  onRefresh,
  onStatus,
  onError,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PremiumQueueStatus>('all');
  const [toggling, setToggling] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isOpen = Boolean(settings.isPremiumQueueOpen);

  const activeEntries = useMemo(
    () => entries.filter((e) => e.status === 'waiting' || e.status === 'invited'),
    [entries]
  );

  const alreadyPaidActiveCount = useMemo(
    () => activeEntries.filter((e) => e.alreadyPaid).length,
    [activeEntries]
  );

  const readyToPayActiveCount = activeEntries.length - alreadyPaidActiveCount;

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.regNumber.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.transactionRef.toLowerCase().includes(q)
      );
    });
  }, [entries, search, statusFilter]);

  const handleToggleQueue = async () => {
    if (!isSuperAdmin || isReadOnly) return;
    setToggling(true);
    try {
      const updated = await apiClient.updateSettings({ isPremiumQueueOpen: !isOpen });
      onSettingsUpdated(updated);
      onStatus(
        updated.isPremiumQueueOpen
          ? 'Premium Pass Queue launched! Students can now join the queue.'
          : 'Premium Pass Queue closed.'
      );
    } catch (err: any) {
      onError(err?.message || 'Failed to toggle Premium Queue.');
    } finally {
      setToggling(false);
    }
  };

  const handleClearQueue = async () => {
    if (!isSuperAdmin || isReadOnly) return;
    const count = entries.length;
    if (count === 0) {
      onStatus('Queue is already empty.');
      return;
    }
    const confirmed = window.confirm(
      `This will permanently delete all ${count} queue entr${count === 1 ? 'y' : 'ies'}. This cannot be undone. Continue?`
    );
    if (!confirmed) return;
    setClearing(true);
    try {
      const eventId = entries[0]?.eventId || '11111111-1111-4111-8111-111111111101';
      const cleared = await apiClient.clearPremiumQueue(eventId);
      onStatus(`Cleared ${cleared} entr${cleared === 1 ? 'y' : 'ies'} from the Premium Queue.`);
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed to clear Premium Queue.');
    } finally {
      setClearing(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: PremiumQueueStatus) => {
    if (!isSuperAdmin || isReadOnly) return;
    setBusyId(id);
    try {
      await apiClient.updatePremiumQueueEntry(id, { status });
      onStatus(`Updated queue entry status to ${status}.`);
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed to update queue entry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!isSuperAdmin || isReadOnly) return;
    if (!window.confirm(`Remove ${name} from the Premium Queue?`)) return;
    setBusyId(id);
    try {
      await apiClient.deletePremiumQueueEntry(id);
      onStatus(`Removed ${name} from Premium Queue.`);
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed to delete queue entry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Position',
      'Full Name',
      'Reg Number',
      'Email',
      'Phone',
      'Branch',
      'Year/Semester',
      'Department',
      'Residence',
      'Already Paid',
      'UTR / Transaction Ref',
      'Payment Proof URL',
      'Status',
      'Notes',
      'Joined At',
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredEntries.map((e, idx) =>
      [
        idx + 1,
        e.fullName,
        e.regNumber,
        e.email,
        e.phone,
        e.branch,
        e.yearSemester,
        e.department,
        e.residenceType,
        e.alreadyPaid ? 'Yes' : 'No',
        e.transactionRef,
        e.paymentProofUrl,
        e.status,
        e.notes,
        e.createdAt,
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `premium-queue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Launch Control */}
      <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                isOpen
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30'
              }`}
            >
              {isOpen ? 'QUEUE LIVE' : 'QUEUE CLOSED'}
            </span>
            <span className="text-xs text-[#8A9EBC]">Separate from Registrations</span>
          </div>
          <h2
            className="text-2xl sm:text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            Premium Pass Queue
          </h2>
          <p className="text-xs text-[#232F3E]/75 dark:text-[#CBD5E1]/75">
            Launch this queue when Premium seats are full or closed. Entries are stored separately and do not count toward the {COMMUNITY_DAY_PAID_CAP}-seat registration cap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEntries.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] disabled:opacity-50 transition"
          >
            <Download className="w-3.5 h-3.5" /> Export Queue CSV
          </button>

          {isSuperAdmin && !isReadOnly && (
            <>
              <button
                type="button"
                disabled={clearing || entries.length === 0}
                onClick={handleClearQueue}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition bg-slate-600 hover:bg-slate-700 text-white disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {clearing ? 'Clearing...' : 'Clear Queue'}
              </button>
              <button
                type="button"
                disabled={toggling}
                onClick={handleToggleQueue}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition ${
                  isOpen
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                } disabled:opacity-50`}
              >
                {isOpen ? <Power className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {toggling
                  ? 'Updating...'
                  : isOpen
                  ? 'Close Premium Queue'
                  : 'Launch Premium Queue'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl shadow-sm">
          <p className="text-[11px] font-bold uppercase text-[#8A9EBC]">Active Queue</p>
          <p className="text-3xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">
            {activeEntries.length}
          </p>
          <p className="text-[11px] text-[#8A9EBC] mt-0.5">Waiting / Invited</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl shadow-sm">
          <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
            Already Paid
          </p>
          <p className="text-3xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {alreadyPaidActiveCount}
          </p>
          <p className="text-[11px] text-[#8A9EBC] mt-0.5">Submitted UTR / Proof</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl shadow-sm">
          <p className="text-[11px] font-bold uppercase text-[#2B5797] dark:text-[#60A5FA]">
            Ready to Pay
          </p>
          <p className="text-3xl font-black text-[#2B5797] dark:text-[#60A5FA] mt-1">
            {readyToPayActiveCount}
          </p>
          <p className="text-[11px] text-[#8A9EBC] mt-0.5">Waiting for slot</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl shadow-sm">
          <p className="text-[11px] font-bold uppercase text-[#8A9EBC]">Total Recorded</p>
          <p className="text-3xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">
            {entries.length}
          </p>
          <p className="text-[11px] text-[#8A9EBC] mt-0.5">All statuses</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#8A9EBC] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, reg no, email, phone, or UTR..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] focus:outline-none focus:border-[#2B5797]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'waiting', 'invited', 'converted', 'removed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition ${
                  statusFilter === s
                    ? 'bg-[#2B5797] text-white'
                    : 'bg-[#F8FAFD] dark:bg-[#0B1220] text-[#232F3E]/80 dark:text-[#CBD5E1] border border-[#D8E3F2] dark:border-[#334A6E]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Entries List */}
        {filteredEntries.length === 0 ? (
          <div className="py-12 text-center space-y-2 text-[#8A9EBC]">
            <Users className="w-8 h-8 mx-auto opacity-60" />
            <p className="text-sm font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
              No Premium Queue entries found
            </p>
            <p className="text-xs">
              {isOpen
                ? 'Queue is live. Students who join will appear here.'
                : 'Launch the Premium Queue above when you want students to join.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D8E3F2] dark:border-[#243554] text-[10px] uppercase tracking-wider text-[#8A9EBC]">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 pr-3">Student</th>
                  <th className="py-2.5 pr-3">Academic</th>
                  <th className="py-2.5 pr-3">Payment Status</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">Joined</th>
                  {isSuperAdmin && !isReadOnly && <th className="py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E3F2]/70 dark:divide-[#243554]">
                {filteredEntries.map((entry, idx) => (
                  <tr key={entry.id} className="align-top">
                    <td className="py-3 pr-3 font-mono font-bold text-[#2B5797] dark:text-[#60A5FA]">
                      #{idx + 1}
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{entry.fullName}</p>
                      <p className="text-[11px] font-mono text-[#2B5797] dark:text-[#93C5FD]">
                        {entry.regNumber}
                      </p>
                      <p className="text-[11px] text-[#232F3E]/75 dark:text-[#CBD5E1]/75">{entry.email}</p>
                      <p className="text-[11px] text-[#8A9EBC]">{entry.phone}</p>
                    </td>
                    <td className="py-3 pr-3 text-[11px] text-[#232F3E]/85 dark:text-[#CBD5E1]">
                      <p>{entry.branch || '—'} • {entry.yearSemester || '—'}</p>
                      <p className="text-[#8A9EBC]">{entry.department || '—'}</p>
                      <p className="text-[#8A9EBC]">{entry.residenceType}</p>
                    </td>
                    <td className="py-3 pr-3">
                      {entry.alreadyPaid ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                            Already Paid
                          </span>
                          {entry.transactionRef && (
                            <p className="text-[11px] font-mono text-[#1B2C4E] dark:text-[#E6EEF9]">
                              UTR: {entry.transactionRef}
                            </p>
                          )}
                          {isValidCloudinaryProofUrl(entry.paymentProofUrl) && (
                            <a
                              href={entry.paymentProofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2B5797] dark:text-[#60A5FA] hover:underline"
                            >
                              View Proof <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                          Ready to Pay
                        </span>
                      )}
                      {entry.notes && (
                        <p className="text-[11px] text-[#8A9EBC] mt-1 max-w-xs break-words">
                          Note: {entry.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      {isSuperAdmin && !isReadOnly ? (
                        <select
                          aria-label={`Queue status for ${entry.fullName}`}
                          value={entry.status}
                          disabled={busyId === entry.id}
                          onChange={(e) =>
                            handleUpdateStatus(entry.id, e.target.value as PremiumQueueStatus)
                          }
                          className={`px-2 py-1 rounded-lg border text-[11px] font-bold uppercase ${STATUS_BADGE[entry.status]} bg-transparent focus:outline-none`}
                        >
                          <option value="waiting">waiting</option>
                          <option value="invited">invited</option>
                          <option value="converted">converted</option>
                          <option value="removed">removed</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-bold uppercase ${STATUS_BADGE[entry.status]}`}
                        >
                          {entry.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-[11px] text-[#8A9EBC] whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    {isSuperAdmin && !isReadOnly && (
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          disabled={busyId === entry.id}
                          onClick={() => handleDelete(entry.id, entry.fullName)}
                          aria-label={`Delete ${entry.fullName}`}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10 disabled:opacity-50 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
