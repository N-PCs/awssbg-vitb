import React, { useState } from 'react';
import { Download, Sliders } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { downloadRegistrationPassPdf, exportRegistrationsSheet } from '../../lib/exports';
import type { EventRecord, PaymentStatus, RegistrationRecord, RegistrationStatus, SystemSettings } from '../../shared/types';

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
  const [paymentFilter, setPaymentFilter] = useState('');
  const [rosterReg, setRosterReg] = useState<RegistrationRecord | null>(null);
  const [overrideReg, setOverrideReg] = useState<RegistrationRecord | null>(null);
  const [overrideStatus, setOverrideStatus] = useState<RegistrationStatus>('confirmed');
  const [overridePayment, setOverridePayment] = useState<PaymentStatus>('paid');
  const [overrideReason, setOverrideReason] = useState('');

  const filtered = registrations.filter((r) => {
    if (eventFilter && r.eventId !== eventFilter) return false;
    if (statusFilter && r.registrationStatus !== statusFilter) return false;
    if (paymentFilter && r.paymentStatus !== paymentFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.registrationCode.toLowerCase().includes(q) ||
      r.regNumber.toLowerCase().includes(q)
    );
  });

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideReg) return;
    try {
      await apiClient.overrideRegistration(overrideReg.id, {
        registrationStatus: overrideStatus,
        paymentStatus: overridePayment,
        reason: overrideReason,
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <input
            placeholder="Search name, email, code, reg no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] w-56"
          />
          <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]">
            <option value="">All Events</option>
            {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]">
            <option value="">All Statuses</option>
            {['confirmed', 'waitlisted', 'pending_payment', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]">
            <option value="">All Payments</option>
            {['free', 'paid', 'pending', 'failed', 'refunded'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <button onClick={() => exportRegistrationsSheet(filtered)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-[#F8FAFD] transition">
          <Download className="w-3.5 h-3.5" /> Export XLSX ({filtered.length})
        </button>
      </div>

      {overrideReg && isSuperAdmin && (
        <form onSubmit={handleSaveOverride} className="bg-[#D8E3F2]/75 border border-[#2B5797] rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold uppercase text-[#1B2C4E]">
            Manual Override — {overrideReg.registrationCode} ({overrideReg.fullName})
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={overrideStatus} onChange={(e) => setOverrideStatus(e.target.value as RegistrationStatus)} className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]">
              {['confirmed', 'waitlisted', 'pending_payment', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={overridePayment} onChange={(e) => setOverridePayment(e.target.value as PaymentStatus)} className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]">
              {['free', 'paid', 'pending', 'failed', 'refunded'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input required placeholder="Audit Reason *" value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} className="px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOverrideReg(null)} className="px-3 py-1.5 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E]">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#2B5797] text-xs font-bold text-[#F8FAFD]">Apply Override</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto bg-white border border-[#D8E3F2] rounded-xl shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#D8E3F2]/60 text-[#1B2C4E] uppercase border-b border-[#D8E3F2]">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Participant</th>
              <th className="p-3">Event</th>
              <th className="p-3">Status</th>
              <th className="p-3">Check-In</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8E3F2]">
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-mono text-[#2B5797] font-bold">{r.registrationCode}</td>
                <td className="p-3">
                  <p className="font-bold text-[#1B2C4E]">{r.fullName}</p>
                  <p className="text-[11px] text-[#8A9EBC]">{r.email} • {r.residenceType}</p>
                </td>
                <td className="p-3 text-[#232F3E]/85">{r.eventTitle} ({r.registrationMode})</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded bg-[#D8E3F2]/70 text-[10px] font-bold uppercase text-[#1B2C4E]">
                    {r.registrationStatus} / {r.paymentStatus}
                  </span>
                </td>
                <td className="p-3">
                  {!isReadOnly ? (
                    <button
                      onClick={async () => {
                        await apiClient.toggleCheckIn(r.id, !r.checkedIn);
                        await onRefresh();
                      }}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold ${r.checkedIn ? 'bg-emerald-500/15 text-emerald-700' : 'bg-[#D8E3F2]/70 text-[#232F3E]/80'}`}
                    >
                      {r.checkedIn ? 'Checked In' : 'Mark Check-In'}
                    </button>
                  ) : (
                    <span>{r.checkedIn ? 'Yes' : 'No'}</span>
                  )}
                </td>
                <td className="p-3 flex flex-wrap gap-1.5">
                  <button onClick={() => downloadRegistrationPassPdf(r, settings)} className="px-2 py-1 rounded bg-[#D8E3F2]/75 text-[#1B2C4E] text-[10px] font-bold">
                    PDF
                  </button>
                  {r.teammates.length > 0 && (
                    <button onClick={() => setRosterReg(r)} className="px-2 py-1 rounded bg-[#D8E3F2]/75 text-[#2B5797] text-[10px] font-bold">
                      Roster ({r.teamSize})
                    </button>
                  )}
                  {isSuperAdmin && (
                    <>
                      <button
                        onClick={() => {
                          setOverrideReg(r);
                          setOverrideStatus(r.registrationStatus);
                          setOverridePayment(r.paymentStatus);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#D8E3F2]/75 text-[#1B2C4E] text-[10px] font-bold"
                      >
                        <Sliders className="w-3 h-3" /> Override
                      </button>
                      {r.registrationStatus !== 'cancelled' && (
                        <button
                          onClick={async () => {
                            const res = await apiClient.cancelRegistration(r.id, 'Super admin cancel');
                            onStatus(
                              res.promoted
                                ? `Cancelled ${r.registrationCode}; promoted waitlisted ${res.promoted.registrationCode}!`
                                : `Cancelled ${r.registrationCode}.`
                            );
                            await onRefresh();
                            onEventsUpdated();
                          }}
                          className="px-2 py-1 rounded bg-red-500/10 text-red-700 text-[10px] font-bold"
                        >
                          Cancel
                        </button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-[#8A9EBC]">No registrations matching filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {rosterReg && (
        <div className="bg-white border border-[#2B5797] rounded-xl p-4 space-y-2 shadow-sm">
          <div className="flex justify-between items-center">
            <h4 className="text-sm font-bold text-[#1B2C4E]">Team Roster: {rosterReg.teamName} ({rosterReg.registrationCode})</h4>
            <button onClick={() => setRosterReg(null)} className="text-xs text-[#2B5797] font-semibold">Close</button>
          </div>
          {rosterReg.teammates.map((m, i) => (
            <p key={i} className="text-xs text-[#232F3E]/85">
              {i + 1}. {m.fullName} ({m.regNumber}) — {m.email} • {m.residenceType}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};
