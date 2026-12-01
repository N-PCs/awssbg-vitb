import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  MapPin,
  Search,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { downloadRegistrationPassPdf } from '../lib/exports';
import type {
  EventRecord,
  ParticipantDetails,
  RegistrationMode,
  RegistrationRecord,
  ResidenceType,
  SystemSettings,
} from '../shared/types';

interface EventModalProps {
  event: EventRecord;
  settings: SystemSettings;
  onClose: () => void;
  onRegistered: () => void;
}

const emptyParticipant = (): ParticipantDetails => ({
  fullName: '',
  regNumber: '',
  email: '',
  phone: '',
  branch: 'CSE',
  yearSemester: '2nd Year / Sem 4',
  department: 'SCSE',
  residenceType: 'Hosteller',
});

const EventModal: React.FC<EventModalProps> = ({ event, settings, onClose, onRegistered }) => {
  const [tab, setTab] = useState<'details' | 'register' | 'lookup'>('details');
  const [mode, setMode] = useState<RegistrationMode>('individual');
  const [teamName, setTeamName] = useState('');
  const [teamSize, setTeamSize] = useState(2);
  const [leader, setLeader] = useState<ParticipantDetails>(emptyParticipant);
  const [teammates, setTeammates] = useState<ParticipantDetails[]>([emptyParticipant()]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultReg, setResultReg] = useState<RegistrationRecord | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<{
    orderId: string;
    amountPaise: number;
    currency: string;
    testMode: boolean;
    eventTitle: string;
  } | null>(null);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<RegistrationRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const handleTeamSizeChange = (nextSize: number) => {
    setTeamSize(nextSize);
    const needed = Math.max(0, nextSize - 1);
    setTeammates((prev) => {
      const copy = [...prev];
      while (copy.length < needed) copy.push(emptyParticipant());
      return copy.slice(0, needed);
    });
  };

  const updateTeammate = (idx: number, field: keyof ParticipantDetails, val: string) => {
    setTeammates((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m))
    );
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiClient.registerForEvent({
        eventId: event.id,
        registrationMode: mode,
        teamName: mode === 'team' ? teamName : undefined,
        teamSize: mode === 'team' ? teamSize : 1,
        teammates: mode === 'team' ? teammates : [],
        ...leader,
      });
      setResultReg(res.registration);
      if (res.paymentRequired && res.checkout) {
        setPendingCheckout(res.checkout);
      } else {
        setPendingCheckout(null);
        onRegistered();
      }
    } catch (err: any) {
      setError(err?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteSandboxPayment = async () => {
    if (!resultReg || !pendingCheckout) return;
    setSubmitting(true);
    setError(null);
    try {
      const verified = await apiClient.verifyPayment({
        registrationId: resultReg.id,
        orderId: pendingCheckout.orderId,
        paymentId: `pay_sim_${Date.now()}`,
        sandboxConfirm: true,
      });
      setResultReg(verified.registration);
      setPendingCheckout(null);
      onRegistered();
    } catch (err: any) {
      setError(err?.message || 'Payment verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await apiClient.lookupRegistration(lookupQuery);
      if (!res) setLookupError('No registration found for that ID or Registration Code.');
      else setLookupResult(res);
    } catch (err: any) {
      setLookupError(err?.message || 'Lookup failed.');
    }
  };

  const seatsRemaining =
    event.maxCapacity === 0 ? 'Unlimited' : Math.max(0, event.maxCapacity - event.currentRegistrations);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-[#0a0a0a] border border-[#2a2a2a] rounded-2xl overflow-hidden shadow-2xl my-8">
        {/* Header */}
        <div className="p-6 bg-[#111] border-b border-[#1f1f1f] flex items-start justify-between gap-4">
          <div>
            <span className="inline-block bg-[#8b5cf6]/15 text-[#a78bfa] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#8b5cf6]/30 mb-2">
              {event.category} • {event.mode}
            </span>
            <h2 className="text-3xl text-white tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              {event.title}
            </h2>
            <p className="text-xs text-[#999] mt-1">{event.tagline}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-[#1a1a1a] text-[#aaa] hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1f1f1f] bg-[#0f0f0f] px-6 gap-2">
          {(['details', 'register', 'lookup'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`py-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
                tab === t
                  ? 'border-[#8b5cf6] text-[#a78bfa]'
                  : 'border-transparent text-[#777] hover:text-white'
              }`}
            >
              {t === 'details' ? 'Overview' : t === 'register' ? 'Register Now' : 'Pass Lookup'}
            </button>
          ))}
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-5">
          {tab === 'details' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#111] border border-[#1f1f1f] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#8b5cf6] font-bold mb-1">
                    <Calendar className="w-3.5 h-3.5" /> Schedule
                  </div>
                  <p className="text-xs text-white font-semibold">{new Date(event.startDate).toDateString()}</p>
                  <p className="text-[11px] text-[#888]">{event.timeDisplay}</p>
                </div>
                <div className="bg-[#111] border border-[#1f1f1f] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#8b5cf6] font-bold mb-1">
                    <MapPin className="w-3.5 h-3.5" /> Venue
                  </div>
                  <p className="text-xs text-white font-semibold">{event.venue}</p>
                  <p className="text-[11px] text-[#888]">{event.domainScope} Domain</p>
                </div>
                <div className="bg-[#111] border border-[#1f1f1f] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#8b5cf6] font-bold mb-1">
                    <Users className="w-3.5 h-3.5" /> Availability & Fee
                  </div>
                  <p className="text-xs text-white font-semibold">
                    {seatsRemaining} seats left ({event.currentRegistrations} registered)
                  </p>
                  <p className="text-[11px] text-[#a78bfa] font-bold">
                    {event.registrationFee === 0 ? 'FREE ENTRY' : `INR ${event.registrationFee}`}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">About Event</h4>
                <p className="text-sm text-[#bbb] leading-relaxed">{event.longBio}</p>
              </div>

              {event.speakersList.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">Featured Speakers</h4>
                  <ul className="list-disc pl-5 text-xs text-[#aaa] space-y-1">
                    {event.speakersList.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {event.highlights.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">Key Highlights</h4>
                  <ul className="list-disc pl-5 text-xs text-[#aaa] space-y-1">
                    {event.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setTab('register')}
                  className="px-5 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  Proceed to Registration
                </button>
              </div>
            </>
          )}

          {tab === 'register' && (
            <>
              {resultReg ? (
                <div className="bg-[#111] border border-[#2a2a2a] rounded-xl p-6 space-y-4 text-center">
                  {pendingCheckout ? (
                    <>
                      <CreditCard className="w-10 h-10 text-[#a78bfa] mx-auto" />
                      <h3 className="text-2xl text-white" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                        Complete Payment to Confirm Seat
                      </h3>
                      <p className="text-xs text-[#aaa]">
                        Order ID: <span className="font-mono text-white">{pendingCheckout.orderId}</span> • Amount:{' '}
                        <span className="text-[#a78bfa] font-bold">
                          INR {(pendingCheckout.amountPaise / 100).toFixed(0)}
                        </span>
                      </p>
                      {error && <p className="text-xs text-red-400">{error}</p>}
                      <button
                        onClick={handleCompleteSandboxPayment}
                        disabled={submitting}
                        className="px-6 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold uppercase tracking-wider transition"
                      >
                        {submitting ? 'Verifying...' : 'Verify & Complete Checkout'}
                      </button>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                      <h3 className="text-2xl text-white" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                        Registration {resultReg.registrationStatus.toUpperCase()}!
                      </h3>
                      <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-3 inline-block">
                        <p className="text-[10px] uppercase text-[#888]">Your Pass Code</p>
                        <p className="text-lg font-mono font-bold text-[#a78bfa]">
                          {resultReg.registrationCode}
                        </p>
                      </div>
                      <p className="text-xs text-[#999]">
                        Reference ID: <span className="font-mono text-[#ccc]">{resultReg.id}</span>
                      </p>
                      <div className="flex justify-center gap-3 pt-2">
                        <button
                          onClick={() => downloadRegistrationPassPdf(resultReg, settings)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold transition"
                        >
                          <Download className="w-4 h-4" /> Download Pass & Receipt PDF
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                      {error}
                    </div>
                  )}

                  <div className="flex items-center gap-2 bg-[#111] p-1 rounded-xl border border-[#1f1f1f] w-fit">
                    {(['individual', 'team'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                          mode === m ? 'bg-[#8b5cf6] text-white' : 'text-[#888] hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {mode === 'team' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#111] p-4 rounded-xl border border-[#1f1f1f]">
                      <div>
                        <label className="block text-xs font-bold text-[#aaa] mb-1">Team Name *</label>
                        <input
                          required
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="Cloud Ninjas"
                          className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#aaa] mb-1">Team Size *</label>
                        <select
                          value={teamSize}
                          onChange={(e) => handleTeamSizeChange(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#2a2a2a] text-xs text-white"
                        >
                          {[2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n} Members
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#a78bfa]">
                      {mode === 'team' ? 'Team Leader Details' : 'Participant Details'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Full Name *"
                        value={leader.fullName}
                        onChange={(e) => setLeader({ ...leader, fullName: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      />
                      <input
                        required
                        placeholder="Registration / ID Number *"
                        value={leader.regNumber}
                        onChange={(e) => setLeader({ ...leader, regNumber: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      />
                      <input
                        required
                        type="email"
                        placeholder="Official Email *"
                        value={leader.email}
                        onChange={(e) => setLeader({ ...leader, email: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      />
                      <input
                        required
                        placeholder="Phone Number (10 digits) *"
                        value={leader.phone}
                        onChange={(e) => setLeader({ ...leader, phone: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      />
                      <input
                        required
                        placeholder="Branch / Major *"
                        value={leader.branch}
                        onChange={(e) => setLeader({ ...leader, branch: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      />
                      <input
                        required
                        placeholder="Year / Semester *"
                        value={leader.yearSemester}
                        onChange={(e) => setLeader({ ...leader, yearSemester: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      />
                      <input
                        required
                        placeholder="Department / School *"
                        value={leader.department}
                        onChange={(e) => setLeader({ ...leader, department: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      />
                      <select
                        value={leader.residenceType}
                        onChange={(e) =>
                          setLeader({ ...leader, residenceType: e.target.value as ResidenceType })
                        }
                        className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                      >
                        <option value="Hosteller">Hosteller</option>
                        <option value="Day Scholar">Day Scholar</option>
                      </select>
                    </div>
                  </div>

                  {mode === 'team' &&
                    teammates.map((mate, idx) => (
                      <div key={idx} className="space-y-2 border-t border-[#1f1f1f] pt-3">
                        <h4 className="text-xs font-bold text-[#ccc]">Teammate {idx + 1}</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            required
                            placeholder="Full Name *"
                            value={mate.fullName}
                            onChange={(e) => updateTeammate(idx, 'fullName', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                          />
                          <input
                            required
                            placeholder="Reg Number *"
                            value={mate.regNumber}
                            onChange={(e) => updateTeammate(idx, 'regNumber', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                          />
                          <input
                            required
                            type="email"
                            placeholder="Email *"
                            value={mate.email}
                            onChange={(e) => updateTeammate(idx, 'email', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                          />
                          <input
                            required
                            placeholder="Phone *"
                            value={mate.phone}
                            onChange={(e) => updateTeammate(idx, 'phone', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                          />
                          <input
                            required
                            placeholder="Branch *"
                            value={mate.branch}
                            onChange={(e) => updateTeammate(idx, 'branch', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                          />
                          <select
                            value={mate.residenceType}
                            onChange={(e) => updateTeammate(idx, 'residenceType', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-[#111] border border-[#2a2a2a] text-xs text-white"
                          >
                            <option value="Hosteller">Hosteller</option>
                            <option value="Day Scholar">Day Scholar</option>
                          </select>
                        </div>
                      </div>
                    ))}

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition"
                    >
                      {submitting
                        ? 'Processing...'
                        : event.registrationFee > 0
                          ? `Proceed to Pay INR ${event.registrationFee}`
                          : 'Confirm Free Registration'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {tab === 'lookup' && (
            <div className="space-y-4">
              <form onSubmit={handleLookup} className="flex gap-2">
                <input
                  required
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Enter Registration Code (AWSSBG-...) or Reference UUID"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#111] border border-[#2a2a2a] text-xs text-white focus:border-[#8b5cf6] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold transition"
                >
                  <Search className="w-4 h-4" /> Lookup
                </button>
              </form>
              {lookupError && <p className="text-xs text-red-400">{lookupError}</p>}
              {lookupResult && (
                <div className="bg-[#111] border border-[#2a2a2a] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-[#8b5cf6]" />
                      <span className="font-mono text-sm font-bold text-white">
                        {lookupResult.registrationCode}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#8b5cf6]/20 text-[#a78bfa] font-bold uppercase">
                        {lookupResult.registrationStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#aaa]">
                      {lookupResult.fullName} • {lookupResult.eventTitle} ({lookupResult.paymentStatus})
                    </p>
                  </div>
                  <button
                    onClick={() => downloadRegistrationPassPdf(lookupResult, settings)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1a1a1a] hover:bg-[#8b5cf6] text-white text-xs font-bold transition"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF Pass
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventModal;
