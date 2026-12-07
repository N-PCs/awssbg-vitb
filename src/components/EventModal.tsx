import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  CloudUpload,
  Download,
  Image as ImageIcon,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { downloadRegistrationPassPdf } from '../lib/exports';
import type {
  EventRecord,
  ParticipantDetails,
  PassType,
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

const inputCls =
  'w-full px-3 py-2.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] dark:focus:border-[#60A5FA] focus:outline-none';

function getTicketStatusMeta(reg: RegistrationRecord) {
  switch (reg.registrationStatus) {
    case 'confirmed':
      return {
        label: 'VERIFIED TICKET',
        badgeCls:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        icon: <ShieldCheck className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />,
        title: 'Verified Event Ticket Ready!',
        subtitle:
          'Your registration is verified. Present your Pass Code or exported PDF ticket at check-in.',
      };
    case 'pending_verification':
      return {
        label: 'PENDING VERIFICATION',
        badgeCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
        icon: <Clock className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />,
        title: 'Payment Proof Submitted — Pending Verification',
        subtitle:
          'Our team is reviewing your payment screenshot. As soon as it is verified, your Verified Ticket will unlock here.',
      };
    case 'on_hold':
      return {
        label: 'ON HOLD',
        badgeCls: 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30',
        icon: <AlertCircle className="w-10 h-10 text-orange-600 dark:text-orange-400 mx-auto" />,
        title: 'Registration Placed On Hold',
        subtitle:
          reg.adminNotes ||
          'Your registration is currently on hold by an organizer. Please reach out to the club team.',
      };
    default:
      return {
        label: reg.registrationStatus.toUpperCase(),
        badgeCls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
        icon: <XCircle className="w-10 h-10 text-red-600 dark:text-red-400 mx-auto" />,
        title: `Registration ${reg.registrationStatus.toUpperCase()}`,
        subtitle:
          reg.adminNotes || 'This pass is no longer active. Contact the organizing team for details.',
      };
  }
}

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
  const [passType, setPassType] = useState<PassType>('free');
  const [teamName, setTeamName] = useState('');
  const [teamSize, setTeamSize] = useState(2);
  const [leader, setLeader] = useState<ParticipantDetails>(emptyParticipant);
  const [teammates, setTeammates] = useState<ParticipantDetails[]>([emptyParticipant()]);

  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string>('');
  const [proofUrl, setProofUrl] = useState<string>('');
  const [proofPublicId, setProofPublicId] = useState<string>('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [transactionRef, setTransactionRef] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultReg, setResultReg] = useState<RegistrationRecord | null>(null);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<RegistrationRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [registrationNotice, setRegistrationNotice] = useState<string | null>(null);
  const [paymentScreenshotName, setPaymentScreenshotName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const selectedPassOption = passOptions?.find((pass) => pass.id === selectedPass);
  const selectedPassAmount = selectedPassOption?.amountInr ?? null;

  const premiumPrice = event.registrationFee > 0 ? event.registrationFee : 200;
  const seatsRemaining =
    event.maxCapacity === 0 ? null : Math.max(0, event.maxCapacity - event.currentRegistrations);
  const isFull = event.maxCapacity > 0 && event.currentRegistrations >= event.maxCapacity;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl && proofPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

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
    setTeammates((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m)));
  };

  const handleProofFileChange = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setProofFile(file);
    if (proofPreviewUrl && proofPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(proofPreviewUrl);
    }
    setProofPreviewUrl(URL.createObjectURL(file));
    setUploadingProof(true);
    try {
      const uploaded = await apiClient.uploadToCloudinary(file, 'aws-scd-payments');
      setProofUrl(uploaded.url);
      setProofPublicId(uploaded.publicId);
    } catch (err: any) {
      setProofUrl('');
      setProofPublicId('');
      setError(err?.message || 'Screenshot upload failed. Please try again.');
    } finally {
      setUploadingProof(false);
    }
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

    if (passType === 'paid' && !proofUrl) {
      setError('Please upload your payment screenshot to Cloudinary before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.registerForEvent({
        eventId: event.id,
        registrationMode: mode,
        passType,
        teamName: mode === 'team' ? teamName : undefined,
        teamSize: mode === 'team' ? teamSize : 1,
        teammates: mode === 'team' ? teammates : [],
        paymentProofUrl: passType === 'paid' ? proofUrl : '',
        paymentProofPublicId: passType === 'paid' ? proofPublicId : '',
        transactionRef: passType === 'paid' ? transactionRef : '',
        ...leader,
      });
      setResultReg(res.registration);
      onRegistered();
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

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    setLookingUp(true);
    try {
      const res = await apiClient.lookupRegistration(lookupQuery);
      if (!res) setLookupError('No registration found for that Code, Reference ID, or Email.');
      else setLookupResult(res);
    } catch (err: any) {
      setLookupError(err?.message || 'Lookup failed.');
    } finally {
      setLookingUp(false);
    }
  };

  const renderTicketCard = (reg: RegistrationRecord) => {
    const meta = getTicketStatusMeta(reg);
    const isVerified = reg.registrationStatus === 'confirmed';
    const isPremium = reg.passType === 'paid';
    const passAccentBox = isPremium
      ? 'bg-amber-500/10 dark:bg-amber-500/15 border-amber-500/45 text-amber-900 dark:text-amber-200'
      : 'bg-sky-500/10 dark:bg-sky-500/15 border-sky-500/40 text-sky-900 dark:text-sky-200';
    const passPillCls = isPremium
      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/45'
      : 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border border-sky-500/40';

    return (
      <div
        className={`bg-white dark:bg-[#162238] border-2 rounded-2xl p-5 sm:p-6 space-y-4 text-center shadow-sm ${
          isPremium
            ? 'border-amber-500/45 dark:border-amber-400/40'
            : 'border-sky-500/35 dark:border-sky-400/35'
        }`}
      >
        {meta.icon}
        <div>
          <span
            className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border mb-2 ${meta.badgeCls}`}
          >
            {meta.label}
          </span>
          <h3
            className="text-2xl sm:text-3xl text-[#1B2C4E] dark:text-[#E6EEF9]"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            {meta.title}
          </h3>
          <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 mt-1 max-w-md mx-auto">
            {meta.subtitle}
          </p>
        </div>

        <div className={`rounded-xl border px-5 py-3 inline-block text-center ${passAccentBox}`}>
          <p className="text-[10px] uppercase opacity-75 font-bold">Pass Code</p>
          <p className="text-lg sm:text-xl font-mono font-bold mt-0.5">{reg.registrationCode}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#243554] rounded-xl p-4">
          <div>
            <span className="text-[#8A9EBC] block text-[10px] uppercase font-bold mb-0.5">Name</span>
            <span className="font-bold text-sm text-[#1B2C4E] dark:text-[#E6EEF9]">{reg.fullName}</span>
          </div>
          <div>
            <span className="text-[#8A9EBC] block text-[10px] uppercase font-bold mb-0.5">Reg Number</span>
            <span className="font-mono font-bold text-sm text-[#1B2C4E] dark:text-[#E6EEF9]">{reg.regNumber}</span>
          </div>
          <div>
            <span className="text-[#8A9EBC] block text-[10px] uppercase font-bold mb-1">Pass Tier</span>
            <span className={`inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${passPillCls}`}>
              {isPremium ? 'Premium Pass (₹200)' : 'Free Pass (₹0)'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => downloadRegistrationPassPdf(reg, settings)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
          >
            <Download className="w-4 h-4" />
            {isVerified ? 'Export Verified Ticket (PDF)' : 'Export Status Slip (PDF)'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-50 bg-[#1B2C4E]/75 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl bg-[#F8FAFD] dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#243554] rounded-2xl overflow-hidden shadow-2xl my-auto max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-6 bg-[#D8E3F2]/65 dark:bg-[#162238] border-b border-[#D8E3F2] dark:border-[#243554] flex items-start justify-between gap-3 flex-none">
          <div className="min-w-0">
            <span className="inline-block bg-[#2B5797]/15 dark:bg-[#60A5FA]/15 text-[#2B5797] dark:text-[#60A5FA] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[#2B5797]/30 mb-1.5">
              {event.category} • {event.mode}
            </span>
            <h2
              id="event-modal-title"
              className="text-2xl sm:text-3xl text-[#1B2C4E] dark:text-[#E6EEF9] tracking-wider leading-tight"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              {event.title}
            </h2>
            <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 mt-0.5">{event.tagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-white dark:bg-[#0F172A] border border-[#D8E3F2] dark:border-[#334A6E] text-[#1B2C4E] dark:text-[#E6EEF9] hover:text-[#2B5797] hover:border-[#2B5797] transition flex-none"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#D8E3F2] dark:border-[#243554] bg-[#F8FAFD] dark:bg-[#0F172A] px-3 sm:px-6 gap-1 sm:gap-2 overflow-x-auto flex-none">
          {(['details', 'register', 'lookup'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-3 px-3 sm:px-4 text-xs font-bold uppercase tracking-wider border-b-2 whitespace-nowrap transition ${
                tab === t
                  ? 'border-[#2B5797] dark:border-[#60A5FA] text-[#2B5797] dark:text-[#60A5FA]'
                  : 'border-transparent text-[#8A9EBC] hover:text-[#1B2C4E] dark:hover:text-[#E6EEF9]'
              }`}
            >
              {t === 'details' ? 'Overview' : t === 'register' ? 'Register Pass' : 'Ticket Status / Lookup'}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {tab === 'details' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white dark:bg-[#162238] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#2B5797] dark:text-[#60A5FA] font-bold mb-1">
                    <Calendar className="w-3.5 h-3.5" /> Schedule
                  </div>
                  <p className="text-xs text-[#1B2C4E] dark:text-[#E6EEF9] font-semibold">
                    {new Date(event.startDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  <p className="text-[11px] text-[#232F3E]/75 dark:text-[#CBD5E1]/75">{event.timeDisplay}</p>
                </div>
                <div className="bg-white dark:bg-[#162238] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#2B5797] dark:text-[#60A5FA] font-bold mb-1">
                    <MapPin className="w-3.5 h-3.5" /> Venue
                  </div>
                  <p className="text-xs text-[#1B2C4E] dark:text-[#E6EEF9] font-semibold">{event.venue}</p>
                  <p className="text-[11px] text-[#232F3E]/75 dark:text-[#CBD5E1]/75">{event.domainScope} Domain</p>
                </div>
                <div className="bg-white dark:bg-[#162238] border border-[#D8E3F2] dark:border-[#243554] p-3.5 rounded-xl">
                  <div className="flex items-center gap-1.5 text-xs text-[#2B5797] dark:text-[#60A5FA] font-bold mb-1">
                    <Users className="w-3.5 h-3.5" /> {passOptions ? 'Passes' : 'Seats & Passes'}
                  </div>
                  {passOptions ? (
                    <>
                      <p className="text-xs text-[#1B2C4E] dark:text-[#E6EEF9] font-semibold">
                        Free Pass ₹0 • Premium Pass ₹{premiumPrice}
                      </p>
                      <p className="text-[11px] text-[#2B5797] dark:text-[#60A5FA] font-bold">
                        Select a pass when registering
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-[#1B2C4E] dark:text-[#E6EEF9] font-semibold">
                        {seatsRemaining === null
                          ? 'Unlimited seats'
                          : `${seatsRemaining} / ${event.maxCapacity} seats left`}
                      </p>
                      <p className="text-[11px] text-[#2B5797] dark:text-[#60A5FA] font-bold">
                        Free Pass (₹0) • Premium Pass (₹{premiumPrice})
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E] dark:text-[#E6EEF9]">
                  About Event
                </h4>
                <p className="text-sm text-[#232F3E]/85 dark:text-[#CBD5E1]/90 leading-relaxed">{event.longBio}</p>
              </div>

              {event.speakersList.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E] dark:text-[#E6EEF9]">
                    Featured Speakers
                  </h4>
                  <ul className="list-disc pl-5 text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 space-y-1">
                    {event.speakersList.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {event.highlights.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E] dark:text-[#E6EEF9]">
                    Key Highlights
                  </h4>
                  <ul className="list-disc pl-5 text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 space-y-1">
                    {event.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                >
                  Proceed to Pass Selection
                </button>
              </div>
            </>
          )}

          {tab === 'register' && (
            <>
              {resultReg ? (
                <div className="space-y-4">
                  {renderTicketCard(resultReg)}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setResultReg(null);
                        setProofFile(null);
                        setProofPreviewUrl('');
                        setProofUrl('');
                        setProofPublicId('');
                        setTransactionRef('');
                      }}
                      className="text-xs font-bold text-[#2B5797] dark:text-[#60A5FA] underline"
                    >
                      Register Another Participant
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-5">
                  {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs">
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

                  {isFull && (
                    <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold">
                      All {event.maxCapacity} combined seats for this event are currently filled.
                    </div>
                  )}

                  {/* Step 1: Pass Tier Selector */}
                  {!passOptions && (
                    <div className="space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#1B2C4E] dark:text-[#E6EEF9]">
                        1. Select Your Event Pass *
                      </label>
                      {seatsRemaining !== null && (
                        <span className="text-[11px] font-bold text-[#2B5797] dark:text-[#60A5FA]">
                          {seatsRemaining} shared seats remaining
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPassType('free')}
                        className={`text-left p-4 rounded-xl border-2 transition ${
                          passType === 'free'
                            ? 'bg-[#D8E3F2]/55 dark:bg-[#1E293B] border-[#2B5797] dark:border-[#60A5FA]'
                            : 'bg-white dark:bg-[#162238] border-[#D8E3F2] dark:border-[#243554] hover:border-[#8A9EBC]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#1B2C4E] dark:text-[#E6EEF9]">
                            <Ticket className="w-4 h-4 text-[#2B5797] dark:text-[#60A5FA]" />
                            Free Pass
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold">
                            ₹0 / FREE
                          </span>
                        </div>
                        <p className="text-[11px] text-[#232F3E]/80 dark:text-[#CBD5E1]/80 mt-1.5">
                          Direct registration with zero payment required. Instant access pass.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPassType('paid')}
                        className={`text-left p-4 rounded-xl border-2 transition ${
                          passType === 'paid'
                            ? 'bg-[#D8E3F2]/55 dark:bg-[#1E293B] border-[#2B5797] dark:border-[#60A5FA]'
                            : 'bg-white dark:bg-[#162238] border-[#D8E3F2] dark:border-[#243554] hover:border-[#8A9EBC]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#1B2C4E] dark:text-[#E6EEF9]">
                            <Sparkles className="w-4 h-4 text-[#2B5797] dark:text-[#60A5FA]" />
                            Premium Pass
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#2B5797] text-white text-[11px] font-extrabold">
                            ₹{premiumPrice}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#232F3E]/80 dark:text-[#CBD5E1]/80 mt-1.5">
                          Pay ₹{premiumPrice} via QR & upload screenshot for admin verification.
                        </p>
                      </button>
                    </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2 bg-[#D8E3F2]/60 dark:bg-[#0F172A] p-1 rounded-xl border border-[#8A9EBC]/40 dark:border-[#243554] w-fit">
                    {(['individual', 'team'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                          mode === m
                            ? 'bg-[#2B5797] text-[#F8FAFD]'
                            : 'text-[#1B2C4E]/75 dark:text-[#CBD5E1]/75 hover:text-[#1B2C4E] dark:hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {mode === 'team' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white dark:bg-[#162238] p-4 rounded-xl border border-[#D8E3F2] dark:border-[#243554]">
                      <div>
                        <label className="block text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">
                          Team Name *
                        </label>
                        <input
                          required
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="Cloud Ninjas"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] mb-1">
                          Team Size *
                        </label>
                        <select
                          value={teamSize}
                          onChange={(e) => handleTeamSizeChange(Number(e.target.value))}
                          className={inputCls}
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

                  {/* Participant Details */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B5797] dark:text-[#60A5FA]">
                      2. {mode === 'team' ? 'Team Leader Details' : 'Participant Details'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Full Name *"
                        value={leader.fullName}
                        onChange={(e) => setLeader({ ...leader, fullName: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        required
                        placeholder="Registration / ID Number *"
                        value={leader.regNumber}
                        onChange={(e) => setLeader({ ...leader, regNumber: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        required
                        type="email"
                        placeholder="Official Email *"
                        value={leader.email}
                        onChange={(e) => setLeader({ ...leader, email: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        required
                        placeholder="Phone Number (10 digits) *"
                        value={leader.phone}
                        onChange={(e) => setLeader({ ...leader, phone: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        required
                        placeholder="Branch / Major *"
                        value={leader.branch}
                        onChange={(e) => setLeader({ ...leader, branch: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        required
                        placeholder="Year / Semester *"
                        value={leader.yearSemester}
                        onChange={(e) => setLeader({ ...leader, yearSemester: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        required
                        placeholder="Department / School *"
                        value={leader.department}
                        onChange={(e) => setLeader({ ...leader, department: e.target.value })}
                        className={inputCls}
                      />
                      <select
                        value={leader.residenceType}
                        onChange={(e) =>
                          setLeader({ ...leader, residenceType: e.target.value as ResidenceType })
                        }
                        className={inputCls}
                      >
                        <option value="Hosteller">Hosteller</option>
                        <option value="Day Scholar">Day Scholar</option>
                      </select>
                    </div>
                  </div>

                  {mode === 'team' &&
                    teammates.map((mate, idx) => (
                      <div
                        key={idx}
                        className="space-y-2 border-t border-[#D8E3F2] dark:border-[#243554] pt-3"
                      >
                        <h4 className="text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                          Teammate {idx + 1}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            required
                            placeholder="Full Name *"
                            value={mate.fullName}
                            onChange={(e) => updateTeammate(idx, 'fullName', e.target.value)}
                            className={inputCls}
                          />
                          <input
                            required
                            placeholder="Reg Number *"
                            value={mate.regNumber}
                            onChange={(e) => updateTeammate(idx, 'regNumber', e.target.value)}
                            className={inputCls}
                          />
                          <input
                            required
                            type="email"
                            placeholder="Email *"
                            value={mate.email}
                            onChange={(e) => updateTeammate(idx, 'email', e.target.value)}
                            className={inputCls}
                          />
                          <input
                            required
                            placeholder="Phone *"
                            value={mate.phone}
                            onChange={(e) => updateTeammate(idx, 'phone', e.target.value)}
                            className={inputCls}
                          />
                          <input
                            required
                            placeholder="Branch *"
                            value={mate.branch}
                            onChange={(e) => updateTeammate(idx, 'branch', e.target.value)}
                            className={inputCls}
                          />
                          <select
                            value={mate.residenceType}
                            onChange={(e) => updateTeammate(idx, 'residenceType', e.target.value)}
                            className={inputCls}
                          >
                            <option value="Hosteller">Hosteller</option>
                            <option value="Day Scholar">Day Scholar</option>
                          </select>
                        </div>
                      </div>
                    ))}

                  {registrationPreview ? (
                    <>
                      {selectedPassAmount !== null && selectedPassAmount > 0 && (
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

                      <p className="flex items-start gap-2 rounded-lg border border-[#D8E3F2] bg-[#D8E3F2]/50 p-3 text-xs text-[#1B2C4E]">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2B5797]" aria-hidden="true" />
                        Static form preview only. Your details and any selected file are not sent or saved.
                      </p>
                      {registrationNotice && (
                        <p className="rounded-lg border border-emerald-700/20 bg-emerald-50 p-3 text-xs text-emerald-900" role="status">
                          {registrationNotice}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Step 3: QR Payment + Cloudinary Screenshot Upload (ONLY for Premium Pass) */}
                      {passType === 'paid' && (
                        <div className="bg-white dark:bg-[#162238] border border-[#2B5797]/40 dark:border-[#60A5FA]/40 rounded-2xl p-4 sm:p-5 space-y-4">
                          <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#D8E3F2] dark:border-[#243554] pb-3">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2B5797] dark:text-[#60A5FA] flex items-center gap-1.5">
                              <QrCode className="w-4 h-4" /> 3. Pay ₹{premiumPrice} via QR & Upload Screenshot
                            </h4>
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#D8E3F2]/70 dark:bg-[#0F172A] text-[#1B2C4E] dark:text-[#E6EEF9]">
                              Amount: INR {premiumPrice}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                            {/* Payment QR Code (or clean empty placeholder) */}
                            <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#F8FAFD] dark:bg-[#0B1220] border border-dashed border-[#8A9EBC]/70 dark:border-[#334A6E] min-h-[190px] text-center">
                              {settings.paymentQrUrl ? (
                                <>
                                  <img
                                    src={settings.paymentQrUrl}
                                    alt="Event Payment QR Code"
                                    className="w-40 h-40 object-contain rounded-lg bg-white p-1.5 border border-[#D8E3F2]"
                                  />
                                  {settings.paymentUpiId && (
                                    <p className="text-[11px] font-mono text-[#2B5797] dark:text-[#60A5FA] mt-2">
                                      UPI: {settings.paymentUpiId}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <div className="space-y-2">
                                  <QrCode className="w-12 h-12 text-[#8A9EBC] mx-auto opacity-75" />
                                  <p className="text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                                    Payment QR Code Placeholder
                                  </p>
                                  <p className="text-[11px] text-[#232F3E]/70 dark:text-[#94A3B8]">
                                    Official UPI QR (₹{premiumPrice}) will appear here once added by organizers.
                                    {settings.paymentUpiId ? ` UPI ID: ${settings.paymentUpiId}` : ''}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Cloudinary Upload Dropzone + UTR */}
                            <div className="space-y-3">
                              <label className="block border-2 border-dashed border-[#8A9EBC]/60 dark:border-[#334A6E] hover:border-[#2B5797] dark:hover:border-[#60A5FA] rounded-xl p-4 text-center cursor-pointer bg-[#F8FAFD] dark:bg-[#0B1220] transition">
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  className="hidden"
                                  onChange={(e) => handleProofFileChange(e.target.files?.[0] || null)}
                                />
                                {uploadingProof ? (
                                  <div className="py-3 space-y-1.5">
                                    <div className="w-6 h-6 border-2 border-[#2B5797] border-t-transparent rounded-full animate-spin mx-auto" />
                                    <p className="text-xs font-bold text-[#2B5797] dark:text-[#60A5FA]">
                                      Uploading screenshot to Cloudinary...
                                    </p>
                                  </div>
                                ) : proofUrl ? (
                                  <div className="space-y-2">
                                    {proofPreviewUrl && (
                                      <img
                                        src={proofPreviewUrl}
                                        alt="Payment screenshot preview"
                                        className="w-24 h-24 object-cover rounded-lg mx-auto border border-emerald-500/40"
                                      />
                                    )}
                                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Screenshot uploaded!
                                    </p>
                                    <p className="text-[10px] text-[#8A9EBC] truncate">{proofFile?.name}</p>
                                  </div>
                                ) : (
                                  <div className="py-2 space-y-1.5">
                                    <Upload className="w-6 h-6 text-[#2B5797] dark:text-[#60A5FA] mx-auto" />
                                    <p className="text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                                      Upload Payment Screenshot *
                                    </p>
                                    <p className="text-[10px] text-[#8A9EBC]">
                                      PNG, JPG, WEBP up to 5 MB (stored on Cloudinary)
                                    </p>
                                  </div>
                                )}
                              </label>

                              <div>
                                <label className="block text-[11px] font-bold text-[#1B2C4E] dark:text-[#CBD5E1] mb-1">
                                  UPI Transaction ID / UTR (Optional)
                                </label>
                                <input
                                  placeholder="e.g. 432918273645"
                                  value={transactionRef}
                                  onChange={(e) => setTransactionRef(e.target.value)}
                                  className={inputCls}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                    </>
                  )}
                  <div className={registrationPreview ? 'flex justify-end pt-2' : 'flex flex-col sm:flex-row items-center justify-between gap-3 pt-2'}>
                    {!registrationPreview && (
                      <p className="text-[11px] text-[#232F3E]/70 dark:text-[#94A3B8] flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#2B5797] dark:text-[#60A5FA]" />
                        {passType === 'free'
                          ? 'Free Pass registers immediately without payment.'
                          : 'Admin verifies your screenshot & unlocks your Verified Ticket.'}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={submitting || uploadingProof || isFull}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] disabled:opacity-50 text-[#F8FAFD] text-xs font-bold uppercase tracking-wider transition"
                    >
                      {submitting
                        ? 'Submitting...'
                        : registrationPreview && selectedPassAmount !== null
                          ? selectedPassAmount === 0
                            ? 'Preview Free Pass Registration'
                            : `Preview Premium Pass (₹${selectedPassAmount})`
                          : passType === 'paid'
                            ? `Submit Premium Pass (₹${premiumPrice})`
                            : 'Confirm Free Pass Registration'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {tab === 'lookup' && (
            <div className="space-y-4">
              <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2">
                <input
                  required
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Enter Registration Code (AWSSBG-...), Email, or Reference ID"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0F172A] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] focus:border-[#2B5797] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={lookingUp}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-[#F8FAFD] text-xs font-bold transition"
                >
                  <Search className="w-4 h-4" /> {lookingUp ? 'Checking...' : 'Check Status'}
                </button>
              </form>
              {lookupError && <p className="text-xs text-red-600 dark:text-red-400">{lookupError}</p>}
              {lookupResult && renderTicketCard(lookupResult)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventModal;
