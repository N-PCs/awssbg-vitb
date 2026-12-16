import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  PauseCircle,
  Sliders,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { downloadRegistrationPassPdf, exportRegistrationsSheet } from '../../lib/exports';
import { scoreRegistrationAnomalies } from '../../lib/analyticsEngine';
import { isValidCloudinaryProofUrl } from '../../shared/validators';
import {
  COMMUNITY_DAY_MAX_CAPACITY,
  type EventRecord,
  type PaymentStatus,
  type RegistrationRecord,
  type RegistrationStatus,
  type SystemSettings,
} from '../../shared/types';
import { isCommunityDayEvent } from '../../shared/validators';

interface Props {
  isSuperAdmin: boolean;
  isReadOnly: boolean;
  events: EventRecord[];
  registrations: RegistrationRecord[];
  settings: SystemSettings;
  onRefresh: () => Promise<void>;
  onEventsUpdated: () => void;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

const badgeClsForStatus = (status: RegistrationStatus) => {
  switch (status) {
    case 'confirmed':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'pending_verification':
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
    case 'on_hold':
      return 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30';
    default:
      return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30';
  }
};

export const RegistrationsAdminTab: React.FC<Props> = ({
  isSuperAdmin,
  isReadOnly,
  events,
  registrations,
  settings,
  onRefresh,
  onEventsUpdated,
  onStatus,
  onError,
}) => {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [passFilter, setPassFilter] = useState('');
  const [rosterReg, setRosterReg] = useState<RegistrationRecord | null>(null);
  const [proofPreviewReg, setProofPreviewReg] = useState<RegistrationRecord | null>(null);
  const [overrideReg, setOverrideReg] = useState<RegistrationRecord | null>(null);
  const [overrideStatus, setOverrideStatus] = useState<RegistrationStatus>('confirmed');
  const [overridePayment, setOverridePayment] = useState<PaymentStatus>('paid');
  const [overrideReason, setOverrideReason] = useState('');

  // Shared seat pool editor state
  const primaryEvent = events.find((e) => e.id === eventFilter) || events[0] || null;
  const [seatInput, setSeatInput] = useState<string>(() =>
    primaryEvent ? String(primaryEvent.maxCapacity) : String(COMMUNITY_DAY_MAX_CAPACITY)
  );
  const [savingSeats, setSavingSeats] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [optimisticRegs, setOptimisticRegs] = useState<RegistrationRecord[]>(registrations);

  useEffect(() => {
    setOptimisticRegs(registrations);
  }, [registrations]);

  const anomalyMap = useMemo(
    () => scoreRegistrationAnomalies(optimisticRegs),
    [optimisticRegs]
  );

  const filtered = optimisticRegs.filter((r) => {
    if (eventFilter && r.eventId !== eventFilter) return false;
    if (statusFilter && r.registrationStatus !== statusFilter) return false;
    if (passFilter && r.passType !== passFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.registrationCode.toLowerCase().includes(q) ||
      r.regNumber.toLowerCase().includes(q) ||
      (r.transactionRef || '').toLowerCase().includes(q)
    );
  });

  const freeCount = optimisticRegs.filter((r) => r.passType === 'free').length;
  const paidCount = optimisticRegs.filter((r) => r.passType === 'paid').length;
  const verifiedCount = optimisticRegs.filter((r) => r.registrationStatus === 'confirmed').length;
  const pendingCount = optimisticRegs.filter((r) => r.registrationStatus === 'pending_verification').length;
  const holdCount = optimisticRegs.filter((r) => r.registrationStatus === 'on_hold').length;

  const handleSetSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryEvent || !isSuperAdmin) return;
    const nextCap = Math.max(0, Number.parseInt(seatInput, 10) || 0);
    if (isCommunityDayEvent(primaryEvent) && (nextCap <= 0 || nextCap > COMMUNITY_DAY_MAX_CAPACITY)) {
      onError(`Community Day maximum seat capacity must be between 1 and ${COMMUNITY_DAY_MAX_CAPACITY}.`);
      return;
    }
    setSavingSeats(true);
    try {
      await apiClient.updateEventContent(primaryEvent.id, {
        maxCapacity: nextCap,
        version: primaryEvent.version,
      });
      onStatus(
        `Updated total available seats for "${primaryEvent.title}" to ${nextCap === 0 ? 'Unlimited' : nextCap} (shared across Free & Premium passes).`
      );
      await onRefresh();
      onEventsUpdated();
    } catch (err: any) {
      onError(err?.message || 'Failed updating seat pool.');
    } finally {
      setSavingSeats(false);
    }
  };

  const handleQuickAction = async (
    reg: RegistrationRecord,
    action: 'verify' | 'hold' | 'revoke' | 'remove'
  ) => {
    setBusyId(reg.id);
    try {
      let note = '';
      if (action === 'hold' || action === 'revoke') {
        note = window.prompt(`Optional note/reason for ${action} (${reg.registrationCode}):`, reg.adminNotes || '') || '';
      }
      if (action === 'remove') {
        const ok = window.confirm(`Permanently remove registration ${reg.registrationCode} (${reg.fullName})?`);
        if (!ok) {
          setBusyId(null);
          return;
        }
      }
      const result = await apiClient.manageRegistration(reg.id, action, note);
      if (action === 'remove' || result.removed) {
        setOptimisticRegs((prev) => prev.filter((item) => item.id !== reg.id));
      } else if (result.registration) {
        const nextReg = result.registration;
        setOptimisticRegs((prev) => prev.map((item) => (item.id === reg.id ? nextReg : item)));
      }
      onStatus(
        action === 'verify'
          ? `Verified ${reg.registrationCode} — Verified Ticket is now active!`
          : action === 'hold'
            ? `Placed ${reg.registrationCode} on hold.`
            : action === 'revoke'
              ? `Revoked ${reg.registrationCode} and freed seat.`
              : `Removed ${reg.registrationCode} permanently.`
      );
      onEventsUpdated();
    } catch (err: any) {
      onError(err?.message || `Failed to ${action} registration.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideReg) return;
    try {
      await apiClient.overrideRegistration(overrideReg.id, {
        registrationStatus: overrideStatus,
        paymentStatus: overridePayment,
        reason: overrideReason,
        adminNotes: overrideReason,
      });
      setOverrideReg(null);
      setOverrideReason('');
      onStatus(`Overrode status for ${overrideReg.registrationCode}.`);
      await onRefresh();
      onEventsUpdated();
    } catch (err: any) {
      onError(err?.message || 'Override failed.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Shared Seat Pool & KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC]">Total Pool</p>
          <p className="text-xl font-black text-[#1B2C4E] dark:text-[#E6EEF9]">
            {primaryEvent ? `${primaryEvent.currentRegistrations}/${primaryEvent.maxCapacity || '∞'}` : registrations.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC]">Free Passes</p>
          <p className="text-xl font-black text-[#2B5797] dark:text-[#60A5FA]">{freeCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC]">Premium (₹249)</p>
          <p className="text-xl font-black text-[#2B5797] dark:text-[#60A5FA]">{paidCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">Verified</p>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-300">{verifiedCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">Pending Review</p>
          <p className="text-xl font-black text-amber-700 dark:text-amber-300">{pendingCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">On Hold</p>
          <p className="text-xl font-black text-orange-700 dark:text-orange-300">{holdCount}</p>
        </div>
      </div>

      {/* Add / Update Total Available Seats (Shared across Free & Premium Passes) */}
      {isSuperAdmin && primaryEvent && (
        <form
          onSubmit={handleSetSeats}
          className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-[#2B5797] dark:text-[#60A5FA]" />
            <div>
              <p className="text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                Shared Seat Pool — {primaryEvent.title}
              </p>
              <p className="text-[11px] text-[#232F3E]/70 dark:text-[#94A3B8]">
                Includes both Free &amp; Premium (₹249) passes together (0 = Unlimited). Currently {primaryEvent.currentRegistrations} occupied.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={isCommunityDayEvent(primaryEvent) ? 1 : 0}
              max={isCommunityDayEvent(primaryEvent) ? COMMUNITY_DAY_MAX_CAPACITY : undefined}
              value={seatInput}
              onChange={(e) => setSeatInput(e.target.value)}
              aria-label="Total seats available"
              className="w-28 px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9]"
            />
            <button
              type="submit"
              disabled={savingSeats}
              className="px-4 py-2 rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] text-white text-xs font-bold transition"
            >
              {savingSeats ? 'Saving...' : 'Set Seats Available'}
            </button>
          </div>
        </form>
      )}

      {/* Filters & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <input
            placeholder="Search name, email, code, reg no, UTR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] w-full sm:w-60"
          />
          <select
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              const ev = events.find((x) => x.id === e.target.value) || events[0];
              if (ev) setSeatInput(String(ev.maxCapacity));
            }}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
          >
            <option value="">All Events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
          <select
            value={passFilter}
            onChange={(e) => setPassFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
          >
            <option value="">All Passes</option>
            <option value="free">Free Pass (₹0)</option>
            <option value="paid">Premium Pass (₹249)</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
          >
            <option value="">All Statuses</option>
            {['confirmed', 'pending_verification', 'on_hold', 'revoked', 'cancelled'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => exportRegistrationsSheet(filtered)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] transition"
        >
          <Download className="w-3.5 h-3.5" /> Export XLSX ({filtered.length})
        </button>
      </div>

      {overrideReg && isSuperAdmin && (
        <form
          onSubmit={handleSaveOverride}
          className="bg-[#D8E3F2]/75 dark:bg-[#162238] border border-[#2B5797] rounded-xl p-4 space-y-3"
        >
          <h4 className="text-xs font-bold uppercase text-[#1B2C4E] dark:text-[#E6EEF9]">
            Manual Override — {overrideReg.registrationCode} ({overrideReg.fullName})
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={overrideStatus}
              onChange={(e) => setOverrideStatus(e.target.value as RegistrationStatus)}
              className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
            >
              {['confirmed', 'pending_verification', 'on_hold', 'revoked', 'cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={overridePayment}
              onChange={(e) => setOverridePayment(e.target.value as PaymentStatus)}
              className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
            >
              {['free', 'paid', 'pending', 'failed', 'refunded'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Audit Reason *"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOverrideReg(null)}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[#2B5797] text-xs font-bold text-[#F8FAFD]"
            >
              Apply Override
            </button>
          </div>
        </form>
      )}

      {/* Full Registration Table */}
      <div className="overflow-x-auto bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl shadow-sm">
        <table className="w-full text-left text-xs min-w-[920px]">
          <thead className="bg-[#D8E3F2]/60 dark:bg-[#162238] text-[#1B2C4E] dark:text-[#E6EEF9] uppercase border-b border-[#D8E3F2] dark:border-[#243554]">
            <tr>
              <th className="p-3">Pass &amp; Code</th>
              <th className="p-3">Participant Details</th>
              <th className="p-3">Academic &amp; Stay</th>
              <th className="p-3">Payment Proof</th>
              <th className="p-3">Status</th>
              <th className="p-3">Check-In</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8E3F2] dark:divide-[#243554]">
            {filtered.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="p-3 space-y-1">
                  <span className="font-mono text-[#2B5797] dark:text-[#60A5FA] font-bold block">
                    {r.registrationCode}
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      r.passType === 'paid'
                        ? 'bg-[#2B5797]/15 text-[#2B5797] dark:text-[#60A5FA]'
                        : 'bg-[#D8E3F2] dark:bg-[#1E293B] text-[#1B2C4E] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {r.passLabel} • {r.amountInr === 0 ? 'FREE' : `₹${r.amountInr}`}
                  </span>
                  <span className="block text-[10px] text-[#8A9EBC]">
                    {r.registrationMode.toUpperCase()} ({r.teamSize})
                  </span>
                </td>

                <td className="p-3 space-y-0.5">
                  <p className="font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{r.fullName}</p>
                  <p className="text-[11px] text-[#232F3E]/80 dark:text-[#CBD5E1]/80">{r.email}</p>
                  <p className="text-[11px] text-[#8A9EBC]">{r.phone}</p>
                </td>

                <td className="p-3 space-y-0.5">
                  <p className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">{r.regNumber}</p>
                  <p className="text-[11px] text-[#232F3E]/80 dark:text-[#CBD5E1]/80">
                    {r.branch} • {r.yearSemester}
                  </p>
                  <p className="text-[11px] text-[#8A9EBC]">
                    {r.department} • {r.residenceType}
                  </p>
                </td>

                <td className="p-3 space-y-1">
                  {r.passType === 'paid' ? (
                    <>
                      {r.paymentProofUrl ? (
                        <button
                          type="button"
                          onClick={() => setProofPreviewReg(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] text-[10px] font-bold hover:underline"
                        >
                          <Eye className="w-3 h-3" /> View Screenshot
                        </button>
                      ) : (
                        <span className="text-[10px] text-red-600">Missing proof</span>
                      )}
                      {r.transactionRef && (
                        <p className="text-[10px] font-mono text-[#232F3E]/80 dark:text-[#CBD5E1]/80">
                          UTR: {r.transactionRef}
                        </p>
                      )}
                    </>
                  ) : (
                    <span className="text-[11px] text-[#8A9EBC]">Free Pass (No Payment)</span>
                  )}
                </td>

                <td className="p-3 space-y-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${badgeClsForStatus(
                      r.registrationStatus
                    )}`}
                  >
                    {r.registrationStatus.replace('_', ' ')}
                  </span>
                  <span className="block text-[10px] text-[#8A9EBC]">Pay: {r.paymentStatus}</span>
                  {(() => {
                    const risk = anomalyMap.get(r.id);
                    if (!risk || risk.level === 'low') return null;
                    return (
                      <span
                        title={risk.reasons.join(' | ')}
                        className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          risk.level === 'high'
                            ? 'bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        Risk {risk.score}: {risk.level}
                      </span>
                    );
                  })()}
                  {r.adminNotes && (
                    <span className="block text-[10px] text-amber-700 dark:text-amber-300 max-w-[160px] truncate" title={r.adminNotes}>
                      Note: {r.adminNotes}
                    </span>
                  )}
                </td>

                <td className="p-3">
                  {!isReadOnly ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const nextCheckedIn = !r.checkedIn;
                        setOptimisticRegs((prev) =>
                          prev.map((item) =>
                            item.id === r.id ? { ...item, checkedIn: nextCheckedIn } : item
                          )
                        );
                        try {
                          const updated = await apiClient.toggleCheckIn(r.id, nextCheckedIn);
                          setOptimisticRegs((prev) =>
                            prev.map((item) => (item.id === r.id ? updated : item))
                          );
                        } catch (err: any) {
                          setOptimisticRegs((prev) =>
                            prev.map((item) =>
                              item.id === r.id ? { ...item, checkedIn: r.checkedIn } : item
                            )
                          );
                          onError(err?.message || 'Failed to toggle check-in.');
                        }
                      }}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                        r.checkedIn
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[#D8E3F2]/70 dark:bg-[#1E293B] text-[#232F3E]/80 dark:text-[#CBD5E1]'
                      }`}
                    >
                      {r.checkedIn ? 'Checked In' : 'Check-In'}
                    </button>
                  ) : (
                    <span>{r.checkedIn ? 'Yes' : 'No'}</span>
                  )}
                </td>

                <td className="p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {isSuperAdmin && (
                      <>
                        {r.registrationStatus !== 'confirmed' && (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleQuickAction(r, 'verify')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Verify
                          </button>
                        )}
                        {r.registrationStatus !== 'on_hold' && (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleQuickAction(r, 'hold')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-bold"
                          >
                            <PauseCircle className="w-3 h-3" /> Hold
                          </button>
                        )}
                        {r.registrationStatus !== 'revoked' && (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleQuickAction(r, 'revoke')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-orange-500/15 hover:bg-orange-500/25 text-orange-700 dark:text-orange-300 text-[10px] font-bold"
                          >
                            <XCircle className="w-3 h-3" /> Revoke
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleQuickAction(r, 'remove')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 text-[10px] font-bold"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadRegistrationPassPdf(r, settings)}
                      className="px-2 py-1 rounded bg-[#D8E3F2]/75 dark:bg-[#1E293B] text-[#1B2C4E] dark:text-[#E6EEF9] text-[10px] font-bold"
                    >
                      PDF
                    </button>
                    {r.teammates.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRosterReg(r)}
                        className="px-2 py-1 rounded bg-[#D8E3F2]/75 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] text-[10px] font-bold"
                      >
                        Roster ({r.teamSize})
                      </button>
                    )}
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setOverrideReg(r);
                          setOverrideStatus(r.registrationStatus);
                          setOverridePayment(r.paymentStatus);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E] text-[#1B2C4E] dark:text-[#CBD5E1] text-[10px] font-bold"
                      >
                        <Sliders className="w-3 h-3" /> Edit
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[#8A9EBC]">
                  No registrations matching filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Team Roster Viewer */}
      {rosterReg && (
        <div className="bg-white dark:bg-[#111B2E] border border-[#2B5797] rounded-xl p-4 space-y-2 shadow-sm">
          <div className="flex justify-between items-center">
            <h4 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
              Team Roster: {rosterReg.teamName} ({rosterReg.registrationCode})
            </h4>
            <button
              type="button"
              onClick={() => setRosterReg(null)}
              className="text-xs text-[#2B5797] dark:text-[#60A5FA] font-semibold"
            >
              Close
            </button>
          </div>
          {rosterReg.teammates.map((m, i) => (
            <p key={i} className="text-xs text-[#232F3E]/85 dark:text-[#CBD5E1]">
              {i + 1}. {m.fullName} ({m.regNumber}) — {m.email} • {m.residenceType}
            </p>
          ))}
        </div>
      )}

      {/* Cloudinary Payment Screenshot Lightbox */}
      {proofPreviewReg && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProofPreviewReg(null);
          }}
        >
          <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                  Payment Proof — {proofPreviewReg.fullName} ({proofPreviewReg.registrationCode})
                </h4>
                <p className="text-xs text-[#8A9EBC]">
                  {proofPreviewReg.transactionRef ? `UTR: ${proofPreviewReg.transactionRef} • ` : ''}
                  INR {proofPreviewReg.amountInr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofPreviewReg(null)}
                className="p-1.5 rounded-full bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#0B1220] rounded-xl overflow-hidden flex items-center justify-center max-h-[60dvh]">
              {isValidCloudinaryProofUrl(proofPreviewReg.paymentProofUrl) ? (
                <img
                  src={proofPreviewReg.paymentProofUrl}
                  alt={`Payment screenshot for ${proofPreviewReg.fullName}`}
                  className="max-h-[60dvh] w-auto object-contain"
                />
              ) : (
                <p className="p-6 text-xs text-red-400">Blocked untrusted payment proof URL.</p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {isValidCloudinaryProofUrl(proofPreviewReg.paymentProofUrl) ? (
                <a
                  href={proofPreviewReg.paymentProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2B5797] dark:text-[#60A5FA] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open Original Cloudinary Image
                </a>
              ) : (
                <span className="text-xs text-red-500">Invalid proof URL</span>
              )}
              {isSuperAdmin && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await handleQuickAction(proofPreviewReg, 'verify');
                      setProofPreviewReg(null);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Verify &amp; Issue Ticket
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleQuickAction(proofPreviewReg, 'hold');
                      setProofPreviewReg(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-bold"
                  >
                    Hold
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
