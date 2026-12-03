import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CloudUpload,
  CreditCard,
  Download,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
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

type EventModalTab = 'details' | 'register' | 'lookup';
type PassId = 'free' | 'premium';

interface PassOption {
  id: PassId;
  label: string;
  amountInr: number;
  description: string;
}

interface EventModalProps {
  event: EventRecord;
  settings: SystemSettings;
  onClose: () => void;
  onRegistered: () => void;
  initialTab?: EventModalTab;
  passOptions?: PassOption[];
  initialPass?: PassId;
  registrationPreview?: boolean;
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

const EventModal: React.FC<EventModalProps> = ({
  event,
  settings,
  onClose,
  onRegistered,
  initialTab = 'details',
  passOptions,
  initialPass = 'free',
  registrationPreview = false,
}) => {
  const [tab, setTab] = useState<EventModalTab>(initialTab);
  const [selectedPass, setSelectedPass] = useState<PassId>(initialPass);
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
  const [registrationNotice, setRegistrationNotice] = useState<string | null>(null);
  const [paymentScreenshotName, setPaymentScreenshotName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const selectedPassOption = passOptions?.find((pass) => pass.id === selectedPass);
  const selectedPassAmount = selectedPassOption?.amountInr ?? null;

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
    if (registrationPreview) {
      setRegistrationNotice(
        'This static page does not send or save registration details. Your information has not been submitted.',
      );
      return;
    }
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

  const handlePaymentScreenshot = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    setUploadError(null);
    setPaymentScreenshotName('');
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      e.currentTarget.value = '';
      setUploadError('Choose an image smaller than 5 MB.');
      return;
    }
    setPaymentScreenshotName(file.name);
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
    <div className="fixed inset-0 z-50 bg-[#1B2C4E]/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-[#F8FAFD] border border-[#8A9EBC]/50 rounded-2xl overflow-hidden shadow-2xl my-8">
        {/* Header */}
        <div className="p-6 bg-[#D8E3F2]/65 border-b border-[#D8E3F2] flex items-start justify-between gap-4">
          <div>
            <span className="inline-block bg-[#2B5797]/15 text-[#2B5797] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#2B5797]/30 mb-2">
              {event.category} • {event.mode}
            </span>
            <h2 className="text-3xl text-[#1B2C4E] tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              {event.title}
            </h2>
            <p className="text-xs text-[#232F3E]/80 mt-1">{event.tagline}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-white border border-[#D8E3F2] text-[#1B2C4E] hover:text-[#2B5797] hover:border-[#2B5797] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#D8E3F2] bg-[#F8FAFD] px-6 gap-2">
          {(['details', 'register', 'lookup'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`py-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
                tab === t
                  ? 'border-[#2B5797] text-[#2B5797]'
                  : 'border-transparent text-[#8A9EBC] hover:text-[#1B2C4E]'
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
                <div className="bg-white border border-[#D8E3F2] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#2B5797] font-bold mb-1">
                    <Calendar className="w-3.5 h-3.5" /> Schedule
                  </div>
                  <p className="text-xs text-[#1B2C4E] font-semibold">{new Date(event.startDate).toDateString()}</p>
                  <p className="text-[11px] text-[#232F3E]/75">{event.timeDisplay}</p>
                </div>
                <div className="bg-white border border-[#D8E3F2] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#2B5797] font-bold mb-1">
                    <MapPin className="w-3.5 h-3.5" /> Venue
                  </div>
                  <p className="text-xs text-[#1B2C4E] font-semibold">{event.venue}</p>
                  <p className="text-[11px] text-[#232F3E]/75">{event.domainScope} Domain</p>
                </div>
                <div className="bg-white border border-[#D8E3F2] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#2B5797] font-bold mb-1">
                    <Users className="w-3.5 h-3.5" /> {passOptions ? 'Passes' : 'Availability & Fee'}
                  </div>
                  {passOptions ? (
                    <>
                      <p className="text-xs text-[#1B2C4E] font-semibold">Free Pass ₹0 • Premium Pass ₹200</p>
                      <p className="text-[11px] text-[#2B5797] font-bold">Select a pass when registering</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-[#1B2C4E] font-semibold">
                        {seatsRemaining} seats left ({event.currentRegistrations} registered)
                      </p>
                      <p className="text-[11px] text-[#2B5797] font-bold">
                        {event.registrationFee === 0 ? 'FREE ENTRY' : `INR ${event.registrationFee}`}
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E]">About Event</h4>
                <p className="text-sm text-[#232F3E]/85 leading-relaxed">{event.longBio}</p>
              </div>

              {event.speakersList.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E]">Featured Speakers</h4>
                  <ul className="list-disc pl-5 text-xs text-[#232F3E]/80 space-y-1">
                    {event.speakersList.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {event.highlights.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E]">Key Highlights</h4>
                  <ul className="list-disc pl-5 text-xs text-[#232F3E]/80 space-y-1">
                    {event.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setTab('register')}
                  className="px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                >
                  Proceed to Registration
                </button>
              </div>
            </>
          )}

          {tab === 'register' && (
            <>
              {resultReg ? (
                <div className="bg-white border border-[#D8E3F2] rounded-xl p-6 space-y-4 text-center">
                  {pendingCheckout ? (
                    <>
                      <CreditCard className="w-10 h-10 text-[#2B5797] mx-auto" />
                      <h3 className="text-2xl text-[#1B2C4E]" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                        Complete Payment to Confirm Seat
                      </h3>
                      <p className="text-xs text-[#232F3E]/80">
                        Order ID: <span className="font-mono text-[#1B2C4E]">{pendingCheckout.orderId}</span> • Amount:{' '}
                        <span className="text-[#2B5797] font-bold">
                          INR {(pendingCheckout.amountPaise / 100).toFixed(0)}
                        </span>
                      </p>
                      {error && <p className="text-xs text-red-600">{error}</p>}
                      <button
                        onClick={handleCompleteSandboxPayment}
                        disabled={submitting}
                        className="px-6 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                      >
                        {submitting ? 'Verifying...' : 'Verify & Complete Checkout'}
                      </button>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                      <h3 className="text-2xl text-[#1B2C4E]" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                        Registration {resultReg.registrationStatus.toUpperCase()}!
                      </h3>
                      <div className="bg-[#D8E3F2]/60 border border-[#8A9EBC]/50 rounded-lg p-3 inline-block">
                        <p className="text-[10px] uppercase text-[#232F3E]/75 font-bold">Your Pass Code</p>
                        <p className="text-lg font-mono font-bold text-[#2B5797]">
                          {resultReg.registrationCode}
                        </p>
                      </div>
                      <p className="text-xs text-[#232F3E]/75">
                        Reference ID: <span className="font-mono text-[#1B2C4E]">{resultReg.id}</span>
                      </p>
                      <div className="flex justify-center gap-3 pt-2">
                        <button
                          onClick={() => downloadRegistrationPassPdf(resultReg, settings)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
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
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-700 text-xs">
                      {error}
                    </div>
                  )}
                  {passOptions && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E]">
                        Select your pass
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {passOptions.map((pass) => (
                          <button
                            key={pass.id}
                            type="button"
                            aria-pressed={selectedPass === pass.id}
                            onClick={() => {
                              setSelectedPass(pass.id);
                              setRegistrationNotice(null);
                              setPaymentScreenshotName('');
                              setUploadError(null);
                            }}
                            className={`p-3 rounded-xl border text-left transition ${
                              selectedPass === pass.id
                                ? 'border-[#2B5797] bg-[#2B5797]/10'
                                : 'border-[#D8E3F2] bg-white hover:border-[#8A9EBC]'
                            }`}
                          >
                            <span className="flex items-center justify-between gap-2 text-xs font-bold text-[#1B2C4E]">
                              {pass.label}
                              <span className="text-[#2B5797]">₹{pass.amountInr}</span>
                            </span>
                            <span className="block mt-1 text-[11px] text-[#232F3E]/75">{pass.description}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 bg-[#D8E3F2]/60 p-1 rounded-xl border border-[#8A9EBC]/40 w-fit">
                    {(['individual', 'team'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                          mode === m ? 'bg-[#2B5797] text-[#F8FAFD]' : 'text-[#1B2C4E]/75 hover:text-[#1B2C4E]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {mode === 'team' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-[#D8E3F2]">
                      <div>
                        <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Team Name *</label>
                        <input
                          required
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="Cloud Ninjas"
                          className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#1B2C4E] mb-1">Team Size *</label>
                        <select
                          value={teamSize}
                          onChange={(e) => handleTeamSizeChange(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg bg-[#F8FAFD] border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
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
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B5797]">
                      {mode === 'team' ? 'Team Leader Details' : 'Participant Details'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Full Name *"
                        value={leader.fullName}
                        onChange={(e) => setLeader({ ...leader, fullName: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                      />
                      <input
                        required
                        placeholder="Registration / ID Number *"
                        value={leader.regNumber}
                        onChange={(e) => setLeader({ ...leader, regNumber: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                      />
                      <input
                        required
                        type="email"
                        placeholder="Official Email *"
                        value={leader.email}
                        onChange={(e) => setLeader({ ...leader, email: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                      />
                      <input
                        required
                        placeholder="Phone Number (10 digits) *"
                        value={leader.phone}
                        onChange={(e) => setLeader({ ...leader, phone: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                      />
                      <input
                        required
                        placeholder="Branch / Major *"
                        value={leader.branch}
                        onChange={(e) => setLeader({ ...leader, branch: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                      />
                      <input
                        required
                        placeholder="Year / Semester *"
                        value={leader.yearSemester}
                        onChange={(e) => setLeader({ ...leader, yearSemester: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                      />
                      <input
                        required
                        placeholder="Department / School *"
                        value={leader.department}
                        onChange={(e) => setLeader({ ...leader, department: e.target.value })}
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                      />
                      <select
                        value={leader.residenceType}
                        onChange={(e) =>
                          setLeader({ ...leader, residenceType: e.target.value as ResidenceType })
                        }
                        className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                      >
                        <option value="Hosteller">Hosteller</option>
                        <option value="Day Scholar">Day Scholar</option>
                      </select>
                    </div>
                  </div>

                  {mode === 'team' &&
                    teammates.map((mate, idx) => (
                      <div key={idx} className="space-y-2 border-t border-[#D8E3F2] pt-3">
                        <h4 className="text-xs font-bold text-[#1B2C4E]">Teammate {idx + 1}</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            required
                            placeholder="Full Name *"
                            value={mate.fullName}
                            onChange={(e) => updateTeammate(idx, 'fullName', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                          />
                          <input
                            required
                            placeholder="Reg Number *"
                            value={mate.regNumber}
                            onChange={(e) => updateTeammate(idx, 'regNumber', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                          />
                          <input
                            required
                            type="email"
                            placeholder="Email *"
                            value={mate.email}
                            onChange={(e) => updateTeammate(idx, 'email', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                          />
                          <input
                            required
                            placeholder="Phone *"
                            value={mate.phone}
                            onChange={(e) => updateTeammate(idx, 'phone', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                          />
                          <input
                            required
                            placeholder="Branch *"
                            value={mate.branch}
                            onChange={(e) => updateTeammate(idx, 'branch', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                          />
                          <select
                            value={mate.residenceType}
                            onChange={(e) => updateTeammate(idx, 'residenceType', e.target.value)}
                            className="px-3 py-2 rounded-lg bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                          >
                            <option value="Hosteller">Hosteller</option>
                            <option value="Day Scholar">Day Scholar</option>
                          </select>
                        </div>
                      </div>
                    ))}

                  {registrationPreview && selectedPassAmount !== null && selectedPassAmount > 0 && (
                    <div className="space-y-3 rounded-xl border border-[#D8E3F2] bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E]">
                          Payment screenshot preview
                        </h4>
                        <span className="text-xs font-bold text-[#2B5797]">Amount: ₹{selectedPassAmount}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#8A9EBC] bg-[#F8FAFD] p-4 text-center">
                          <QrCode className="w-8 h-8 text-[#2B5797]" aria-hidden="true" />
                          <strong className="text-xs text-[#1B2C4E]">Payment QR code placeholder</strong>
                          <span className="text-[11px] text-[#475569]">Official UPI QR will be added by the organizers.</span>
                        </div>
                        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#8A9EBC] bg-[#F8FAFD] p-4 text-center text-[#1B2C4E]">
                          <CloudUpload className="w-6 h-6 text-[#2B5797]" aria-hidden="true" />
                          <strong className="text-xs">{paymentScreenshotName || 'Choose payment screenshot *'}</strong>
                          <span className="text-[11px] text-[#475569]">PNG, JPG, or WEBP up to 5 MB. Preview only; file is not uploaded.</span>
                          <input
                            required
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handlePaymentScreenshot}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      {uploadError && <p className="text-xs text-red-600" role="alert">{uploadError}</p>}
                    </div>
                  )}

                  {registrationPreview && (
                    <p className="flex items-start gap-2 rounded-lg border border-[#D8E3F2] bg-[#D8E3F2]/50 p-3 text-xs text-[#1B2C4E]">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2B5797]" aria-hidden="true" />
                      Static form preview only. Your details and any selected file are not sent or saved.
                    </p>
                  )}
                  {registrationNotice && (
                    <p className="rounded-lg border border-emerald-700/20 bg-emerald-50 p-3 text-xs text-emerald-900" role="status">
                      {registrationNotice}
                    </p>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] disabled:opacity-50 text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                    >
                      {submitting
                        ? 'Processing...'
                        : registrationPreview && selectedPassAmount !== null
                          ? selectedPassAmount === 0
                            ? 'Preview Free Pass Registration'
                            : `Preview Premium Pass (₹${selectedPassAmount})`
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
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-[#8A9EBC]/50 text-xs text-[#1B2C4E] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
                >
                  <Search className="w-4 h-4" /> Lookup
                </button>
              </form>
              {lookupError && <p className="text-xs text-red-600">{lookupError}</p>}
              {lookupResult && (
                <div className="bg-white border border-[#D8E3F2] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-[#2B5797]" />
                      <span className="font-mono text-sm font-bold text-[#1B2C4E]">
                        {lookupResult.registrationCode}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#D8E3F2] text-[#2B5797] font-bold uppercase">
                        {lookupResult.registrationStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#232F3E]/80">
                      {lookupResult.fullName} • {lookupResult.eventTitle} ({lookupResult.paymentStatus})
                    </p>
                  </div>
                  <button
                    onClick={() => downloadRegistrationPassPdf(lookupResult, settings)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D8E3F2] hover:bg-[#2B5797] text-[#1B2C4E] hover:text-[#F8FAFD] text-xs font-bold transition"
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
