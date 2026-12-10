import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Lock,
  LogOut,
  Mail,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Upload,
} from 'lucide-react';
import TicketPassCard from './TicketPassCard';
import PixelCard from './PixelCard';
import { apiClient } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import { getSupabaseClient } from '../lib/supabaseClient';
import { getGalleryMediaUrl, getImageUrl } from '../utils/assets';
import {
  DEFAULT_PAYMENT_QR_URL,
  DEFAULT_PAYMENT_UPI_ID,
  type EventRecord,
  type ParticipantDetails,
  type PassType,
  type PublicTicketVerification,
  type RegistrationRecord,
  type ResidenceType,
  type SystemSettings,
} from '../shared/types';
import {
  getEffectiveEventCapacity,
  isVitBhopalEmail,
  resolvePremiumPassPrice,
  validateParticipant,
} from '../shared/validators';
import '../styles/community-day.css';

type UiPassSelection = 'free' | 'premium';

interface CommunityDayPageProps {
  event?: EventRecord | null;
  settings?: SystemSettings;
  onRegistered?: () => void;
  onNavigate?: (page: string) => void;
}

const focusAreas = [
  { number: '01', title: 'Serverless Engineering', detail: 'Event-driven systems with AWS Lambda and API Gateway.' },
  { number: '02', title: 'Generative AI on Amazon Bedrock', detail: 'Production foundation model workflows and RAG.' },
  { number: '03', title: 'DevOps', detail: 'Automated CI/CD pipelines, containers, and observability.' },
  { number: '04', title: 'Cloud Security', detail: 'Least-privilege IAM, encryption, and workload resilience.' },
];

const speakers = [
  { category: 'AWS Developer Advocates & Community Builders', name: 'Speaker lineup coming soon', session: 'Keynote & Architecture' },
  { category: 'Industry Cloud Architects & GenAI Practitioners', name: 'Speaker lineup coming soon', session: 'Bedrock & Serverless Track' },
  { category: 'VIT Bhopal AWS SBG Core Mentors', name: 'Mentor sessions', session: 'Hands-on Cloud Labs' },
];

const faqs = [
  {
    question: 'Who can register and what email is required?',
    answer: 'Registration requires Supabase sign-in with an official @vitbhopal.ac.in student email address.',
  },
  {
    question: 'How does ticket verification work?',
    answer: 'Every registration—both Free Pass and Premium Pass—starts On Hold. Organizers verify details manually before issuing a Verified Ticket.',
  },
  {
    question: 'What is included in Free vs Premium Pass?',
    answer: 'Free Pass (₹0) covers community entry, keynotes, demos, and booths with a standard ticket. Premium Pass (₹179) adds a swag kit, priority seating, workshop access, and a designed Premium Ticket.',
  },
  {
    question: 'What should I bring to VIT Bhopal on 24 Dec 2026?',
    answer: 'Bring your valid university ID card and your Verified Digital Ticket or PDF pass. A laptop is recommended for hands-on workshops.',
  },
];

const emptyParticipant = (): ParticipantDetails => ({
  fullName: '',
  regNumber: '',
  email: '',
  phone: '',
  branch: '',
  yearSemester: '',
  department: '',
  residenceType: 'Hosteller',
});

const fieldInputCls =
  'w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#8A9EBC]/60 text-sm text-[#1B2C4E] placeholder-[#64748B] focus:border-[#2B5797] focus:outline-none';

function CommunityDayPage({
  event: propEvent,
  settings: propSettings,
  onRegistered,
  onNavigate,
}: CommunityDayPageProps) {
  const pageRef = React.useRef<HTMLDivElement>(null);
  const lakeHills = getImageUrl('hero/hero-lake-hills.webp');

  const resolvedSettings = propSettings || fallbackStore.getSettings();
  const resolvedEvent: EventRecord =
    propEvent ||
    fallbackStore.getEvents(null).find((e) => e.category === 'Community Day') ||
    fallbackStore.getEvents(null)[0];

  const premiumPrice = resolvePremiumPassPrice(resolvedEvent);
  const paymentQrSrc = resolvedSettings.paymentQrUrl || DEFAULT_PAYMENT_QR_URL;
  const paymentUpiId = resolvedSettings.paymentUpiId || DEFAULT_PAYMENT_UPI_ID;
  const effectiveCapacity = getEffectiveEventCapacity(resolvedEvent);
  const seatsRemaining =
    effectiveCapacity === 0
      ? null
      : Math.max(0, effectiveCapacity - resolvedEvent.currentRegistrations);
  const isFull = Boolean(
    resolvedEvent && effectiveCapacity > 0 && resolvedEvent.currentRegistrations >= effectiveCapacity
  );

  // Student Auth State (@vitbhopal.ac.in only)
  const [studentUser, setStudentUser] = useState<{ uid: string; email: string; name: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [magicEmail, setMagicEmail] = useState('');

  // Pass & Registration Form State
  const [selectedPass, setSelectedPass] = useState<UiPassSelection>(() => {
    try {
      const saved = sessionStorage.getItem('scd_preferred_pass');
      if (saved === 'premium' || saved === 'free') {
        sessionStorage.removeItem('scd_preferred_pass');
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'free';
  });
  const [leader, setLeader] = useState<ParticipantDetails>(emptyParticipant);

  // Premium Payment Proof State
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [proofPublicId, setProofPublicId] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [transactionRef, setTransactionRef] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bookedReg, setBookedReg] = useState<RegistrationRecord | null>(null);

  // My Passes + Public Verification State
  const [myRegistrations, setMyRegistrations] = useState<RegistrationRecord[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<{
    verification: PublicTicketVerification;
    registration?: RegistrationRecord;
  } | null>(null);

  const loadStudentState = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await apiClient.getStudentSession();
      setStudentUser(session);
      if (session) {
        setLeader((prev) => ({
          ...prev,
          email: session.email,
          fullName: prev.fullName || session.name,
        }));
        setLoadingMine(true);
        try {
          const mine = await apiClient.getMyRegistrations();
          const uniqueMine = Array.from(
            new Map(mine.map((r) => [r.registrationCode || r.id, r])).values()
          );
          setMyRegistrations(uniqueMine);
          setBookedReg((prev) =>
            prev && !uniqueMine.some((r) => r.id === prev.id || r.registrationCode === prev.registrationCode)
              ? null
              : prev
          );
        } catch {
          setMyRegistrations([]);
          setBookedReg(null);
        } finally {
          setLoadingMine(false);
        }
      } else {
        setMyRegistrations([]);
        setBookedReg(null);
      }
    } catch (err: any) {
      setStudentUser(null);
      setMyRegistrations([]);
      setAuthError(err?.message || 'Unable to verify student session.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudentState();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      loadStudentState();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [loadStudentState]);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl && proofPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  React.useEffect(() => {
    const page = pageRef.current;
    if (
      !page ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const revealTargets = page.querySelectorAll<HTMLElement>('[data-reveal]');
    if (revealTargets.length === 0) return;

    page.classList.add('cd-motion-ready');
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('cd-revealed');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

    revealTargets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      page.classList.remove('cd-motion-ready');
    };
  }, []);

  const handleProofFileChange = async (file: File | null) => {
    if (!file) return;
    setFormError(null);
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
      setFormError(err?.message || 'Screenshot upload failed. Please try again.');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleGoogleStudentSignIn = async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await apiClient.signInStudentWithGoogle('/community-day');
    } catch (err: any) {
      setAuthError(err?.message || 'Google sign-in failed.');
    }
  };

  const handleMagicLinkSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    if (!isVitBhopalEmail(magicEmail)) {
      setAuthError('Only official @vitbhopal.ac.in student emails are allowed.');
      return;
    }
    try {
      if (!apiClient.isLiveBackend()) {
        fallbackStore.demoSignIn(magicEmail);
        await loadStudentState();
        setAuthNotice(`Signed in locally as ${magicEmail.trim().toLowerCase()}.`);
        return;
      }
      await apiClient.signInStudentWithMagicLink(magicEmail, '/community-day');
      setAuthNotice('Sign-in link sent to your @vitbhopal.ac.in inbox.');
    } catch (err: any) {
      setAuthError(err?.message || 'Could not send sign-in link.');
    }
  };

  const handleSignOut = async () => {
    await apiClient.signOut();
    setStudentUser(null);
    setMyRegistrations([]);
    setBookedReg(null);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isFull) {
      setFormError(`Registrations closed — all ${effectiveCapacity} seats are currently filled.`);
      return;
    }

    if (!studentUser) {
      setFormError('Sign in with your @vitbhopal.ac.in email before booking.');
      return;
    }

    const passType: PassType = selectedPass === 'premium' ? 'paid' : 'free';
    const leaderData: ParticipantDetails = { ...leader, email: studentUser.email };
    const leaderErr = validateParticipant(leaderData, 'Participant', { requireVitBhopal: true });
    if (leaderErr) {
      setFormError(leaderErr);
      return;
    }

    if (passType === 'paid' && !proofUrl) {
      setFormError('Upload your payment screenshot before submitting the Premium Pass.');
      return;
    }

    if (passType === 'paid' && !transactionRef.trim()) {
      setFormError('Enter your UPI Transaction ID / UTR before submitting the Premium Pass.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.registerForEvent({
        eventId: resolvedEvent.id,
        registrationMode: 'individual',
        passType,
        teamSize: 1,
        teammates: [],
        paymentProofUrl: passType === 'paid' ? proofUrl : '',
        paymentProofPublicId: passType === 'paid' ? proofPublicId : '',
        transactionRef: passType === 'paid' ? transactionRef.trim() : '',
        ...leaderData,
      });
      setBookedReg(res.registration);
      const mine = await apiClient.getMyRegistrations().catch(() => [res.registration]);
      const uniqueMine = Array.from(
        new Map(mine.map((r) => [r.registrationCode || r.id, r])).values()
      );
      setMyRegistrations(uniqueMine);
      onRegistered?.();
    } catch (err: any) {
      setFormError(err?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    setVerifyResult(null);
    const code = verifyCodeInput.trim().toUpperCase();
    if (!code) {
      setVerifyError('Enter a Pass Code (e.g. AWSSBG-COMM-IND-XXXXXX).');
      return;
    }
    setVerifyLoading(true);
    try {
      const found = await apiClient.verifyTicketByCode(code);
      if (!found) {
        setVerifyError(
          'No pass found with that Pass Code — either the code is incorrect or the registration was removed from our database. If you do not have an active pass, please register in Step 3 above.'
        );
      } else {
        setVerifyResult(found);
        if (found.registration) {
          const updated = found.registration;
          setMyRegistrations((prev) =>
            prev.map((r) =>
              r.id === updated.id || r.registrationCode.toUpperCase() === updated.registrationCode.toUpperCase()
                ? updated
                : r
            )
          );
        }
      }
    } catch (err: any) {
      setVerifyError(err?.message || 'Ticket verification lookup failed.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const goHome = (e: React.MouseEvent<HTMLAnchorElement>, target = 'home') => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(target);
    }
  };

  return (
    <div className="community-day" ref={pageRef}>
      <header className="cd-header">
        <div className="cd-header-inner">
          <a className="cd-back-link" href="/" onClick={(e) => goHome(e, 'home')}>
            <ArrowLeft aria-hidden="true" size={16} />
            <span>Back to AWS SBG Bhopal</span>
          </a>
          <nav className="cd-nav" aria-label="Event sections">
            <a href="#overview">Overview</a>
            <a href="#focus-areas">Tracks</a>
            <a href="#book-ticket">Passes &amp; Book</a>
            <a href="#verify-ticket">Check Status</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="cd-hero" aria-labelledby="event-title">
          <div className="cd-hero-inner">
            <div className="cd-hero-copy">
              <h1 id="event-title">AWS Student<br /><span>Community Day</span></h1>
              <p className="cd-hero-subtitle">Flagship Campus Student Summit — Free Pass &amp; Premium Pass (₹{premiumPrice})</p>
              <p className="cd-hero-description">Keynotes, hands-on AWS workshops, and builder networking at VIT Bhopal.</p>
              <div className="cd-hero-actions">
                <a className="cd-button cd-button-primary" href="#book-ticket">Book Ticket <ArrowRight aria-hidden="true" size={17} /></a>
                <a className="cd-button cd-button-secondary" href="#verify-ticket">Check Ticket Status <ArrowDownRight aria-hidden="true" size={17} /></a>
              </div>
            </div>

            <div className="cd-hero-art" aria-label="AWS Student Builder Group VIT Bhopal team">
              <img
                className="cd-art-photo"
                src={getGalleryMediaUrl('20261008_143538.webp')}
                alt="AWS Student Builder Group VIT Bhopal team"
                decoding="async"
                {...({ fetchpriority: 'high' } as Record<string, string>)}
              />
            </div>
          </div>

          <div className="cd-summary-grid" aria-label="Event details">
            <article className="cd-summary-card" data-reveal>
              <span className="cd-summary-icon"><CalendarDays aria-hidden="true" size={19} /></span>
              <div><p className="cd-card-label">Date</p><h2>24 Dec 2026</h2><p>10:00 AM – 5:30 PM IST</p></div>
            </article>
            <article className="cd-summary-card" data-reveal>
              <span className="cd-summary-icon"><MapPin aria-hidden="true" size={19} /></span>
              <div><p className="cd-card-label">Venue</p><h2>Auditorium AB-1, VIT Bhopal</h2><p>{seatsRemaining === null ? '250 Seats (200 Free / 50 Premium)' : `${seatsRemaining} of ${effectiveCapacity} seats left`}</p></div>
            </article>
            <article className="cd-summary-card" data-reveal>
              <span className="cd-summary-icon"><Ticket aria-hidden="true" size={19} /></span>
              <div><p className="cd-card-label">Passes</p><h2>Free Pass (₹0) <span className="cd-inline-dot">•</span> Premium Pass (₹{premiumPrice})</h2><p>@vitbhopal.ac.in Auth Required</p></div>
            </article>
          </div>
        </section>

        <div className="cd-heritage-divider">
          <div className="cd-hero-heritage" aria-label="AWS SBG, VIT Bhopal; build, learn, innovate together" data-reveal>
            <div>
              <strong>VIT Bhopal</strong>
              <span className="cd-heritage-rule"><i /></span>
              <span>AWS SBG</span>
            </div>
            <img
              src="/bhopal.png"
              alt="Bhopal"
              decoding="async"
              className="cd-heritage-bhopal"
            />
            <div>
              <strong>Build • Learn</strong>
              <span className="cd-heritage-rule"><i /></span>
              <span>Innovate Together</span>
            </div>
          </div>
        </div>

        <section className="cd-section cd-overview" id="overview">
          <div className="cd-section-inner">
            <div className="cd-section-heading" data-reveal>
              <p className="cd-kicker">01 / Overview</p>
              <h2>AWS Student<br /><span>Community Day</span></h2>
            </div>
            <div className="cd-overview-copy" data-reveal>
              <p className="cd-lead">One full day of keynotes, workshops, and community sessions on 24 Dec 2026.</p>
              <p>Join student developers, AWS Community Builders, and cloud architects at VIT Bhopal for sessions covering Serverless, Amazon Bedrock GenAI, DevOps, and Cloud Security.</p>
              <a className="cd-text-link" href="#focus-areas">View tracks <ArrowRight aria-hidden="true" size={16} /></a>
            </div>
          </div>
        </section>

        <figure className="cd-lake-divider" aria-label="Upper Lake in Bhopal separates the overview from the focus areas" data-reveal>
          <img src={lakeHills} alt="Bhopal's Upper Lake, with hills and a boat along the shore" />
          <figcaption>Upper Lake · Bhopal</figcaption>
        </figure>

        <section className="cd-section cd-focus-section" id="focus-areas">
          <div className="cd-section-inner">
            <div className="cd-section-topline">
              <div><p className="cd-kicker">02 / Tracks</p><h2>Four technical<br /><span>focus areas</span></h2></div>
              <p>Focused sessions across modern AWS architectures.</p>
            </div>
            <div className="cd-focus-grid">
              {focusAreas.map((area) => (
                <article className="cd-focus-card" key={area.number} data-reveal>
                  <span className="cd-card-number">{area.number}</span>
                  <span className="cd-focus-mark" aria-hidden="true"><Cloud size={18} /></span>
                  <h3>{area.title}</h3>
                  <p>{area.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="cd-section cd-speakers-section" id="speakers">
          <div className="cd-section-inner">
            <div className="cd-section-topline">
              <div><p className="cd-kicker">03 / Speakers</p><h2>Learn from<br /><span>builders</span></h2></div>
              <p>Practitioners from the AWS community and industry.</p>
            </div>
            <div className="cd-speaker-grid">
              {speakers.map((speaker, index) => (
                <article className="cd-speaker-card" key={speaker.category} data-reveal>
                  <div className={`cd-speaker-avatar cd-speaker-avatar-${index + 1}`} aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
                  <p className="cd-speaker-category">{speaker.category}</p>
                  <h3>{speaker.name}</h3>
                  <p className="cd-speaker-session">{speaker.session}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Dedicated On-Page Ticket Booking with Integrated Free & Premium PixelCards */}
        <section className="cd-section cd-passes-section bg-white border-y border-[#D8E3F2]" id="book-ticket">
          <div className="cd-section-inner max-w-4xl mx-auto space-y-6">
            <div>
              <p className="cd-kicker">04 / Passes &amp; Ticket Booking</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#1B2C4E]">
                Book Your Community Day Pass
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                Follow the 3 quick steps below — 1 pass per student, limited to 250 seats total (200 Free • 50 Premium).
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-2 ${studentUser ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-[#D8E3F2] bg-[#F8FAFD] text-[#1B2C4E]'}`}>
                  <span className="w-5 h-5 rounded-full bg-[#1B2C4E] text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
                  <span className="font-semibold">{studentUser ? 'Signed In ✓' : 'Sign In (@vitbhopal.ac.in)'}</span>
                </div>
                <div className="rounded-xl border border-[#D8E3F2] bg-[#F8FAFD] px-3.5 py-2.5 flex items-center gap-2 text-[#1B2C4E]">
                  <span className="w-5 h-5 rounded-full bg-[#2B5797] text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
                  <span className="font-semibold">Pick {selectedPass === 'premium' ? `Premium (₹${premiumPrice})` : 'Free (₹0)'} Pass</span>
                </div>
                <div className="rounded-xl border border-[#D8E3F2] bg-[#F8FAFD] px-3.5 py-2.5 flex items-center gap-2 text-[#1B2C4E]">
                  <span className="w-5 h-5 rounded-full bg-[#64748B] text-white text-[11px] font-bold flex items-center justify-center shrink-0">3</span>
                  <span className="font-semibold">{bookedReg || myRegistrations.some((r) => r.eventId === resolvedEvent.id && r.registrationStatus !== 'revoked' && r.registrationStatus !== 'cancelled') ? 'Pass Registered ✓' : 'Fill Details & Submit'}</span>
                </div>
              </div>
            </div>

            {/* Step 1: Supabase @vitbhopal.ac.in Student Auth Gate */}
            <div className="rounded-2xl border border-[#D8E3F2] bg-[#F8FAFD] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Lock className="w-5 h-5 text-[#2B5797]" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-[#1B2C4E]">
                      Step 1: Sign In with @vitbhopal.ac.in
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Required to book a pass or check your account&apos;s passes. Restricted to <code className="font-mono font-bold text-[#2B5797]">@vitbhopal.ac.in</code>
                    </p>
                  </div>
                </div>
                {studentUser && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8E3F2] bg-white text-xs font-bold text-[#1B2C4E] hover:border-[#2B5797] transition"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                )}
              </div>

              {authError && (
                <p role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {authError}
                </p>
              )}
              {authNotice && (
                <p role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                  {authNotice}
                </p>
              )}

              {authLoading ? (
                <p className="text-xs text-[#64748B]">Checking student session...</p>
              ) : studentUser ? (
                <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Signed in as <strong>{studentUser.email}</strong>
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  {apiClient.isLiveBackend() && (
                    <button
                      type="button"
                      onClick={handleGoogleStudentSignIn}
                      className="w-full py-3 px-4 rounded-xl bg-[#1B2C4E] hover:bg-[#2B5797] text-white text-xs font-bold uppercase tracking-wider transition"
                    >
                      Continue with VIT Bhopal Google
                    </button>
                  )}
                  <form onSubmit={handleMagicLinkSignIn} className="flex flex-col sm:flex-row gap-2">
                    <label htmlFor="student-auth-email" className="sr-only">
                      VIT Bhopal Email
                    </label>
                    <input
                      id="student-auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="name.reg@vitbhopal.ac.in"
                      value={magicEmail}
                      onChange={(e) => setMagicEmail(e.target.value)}
                      className={fieldInputCls}
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] text-white text-xs font-bold whitespace-nowrap transition"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{apiClient.isLiveBackend() ? 'Send Sign-In Link' : 'Sign In'}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Step 2: Choose Free or Premium Pass */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#1B2C4E]">
                  Step 2: Choose Your Pass
                </h3>
                {!studentUser && (
                  <span className="text-xs text-[#64748B]">
                    Sign in above to unlock submission
                  </span>
                )}
              </div>
              <div className="cd-pass-grid !max-w-none">
                <PixelCard
                  theme="light"
                  colors={['#1B2C4E', '#2B5797', '#8A9EBC']}
                  glowColor="#2B5797"
                  shape="square"
                  origin="pointer"
                  gap={6}
                  pixelSize={2}
                  speed={30}
                  opacity={0.2}
                  fade={0.55}
                  spotlight={0.45}
                  glow={0.35}
                  radius={14}
                  className={`cd-pass-card !w-full !h-auto !place-items-stretch cursor-pointer transition ${selectedPass === 'free' ? 'ring-2 ring-[#2B5797] ring-offset-2' : 'opacity-90 hover:opacity-100'
                    }`}
                  style={{ overflow: 'hidden' }}
                >
                  <div
                    className="w-full h-full flex flex-col justify-between"
                    onClick={() => {
                      setSelectedPass('free');
                      setFormError(null);
                    }}
                  >
                    <div>
                      <div className="cd-pass-card-top">
                        <span className="cd-pass-label">
                          Standard Entry{selectedPass === 'free' ? ' • Selected' : ''}
                        </span>
                        <span className="cd-pass-icon"><Ticket aria-hidden="true" size={20} /></span>
                      </div>
                      <h3>Free Pass</h3>
                      <p className="cd-pass-price">₹0 <span> / attendee • 200 passes</span></p>
                      <p className="cd-pass-description">General entry with an interactive digital pass.</p>
                      <ul className="cd-pass-benefits">
                        <li><Check aria-hidden="true" size={16} /> General Community Entry</li>
                        <li><Check aria-hidden="true" size={16} /> Keynotes &amp; Live Demos</li>
                        <li><Check aria-hidden="true" size={16} /> Cloud Booths</li>
                      </ul>
                    </div>
                    <button
                      className={`cd-button ${selectedPass === 'free' ? 'cd-button-primary' : 'cd-button-outline'}`}
                      type="button"
                      aria-pressed={selectedPass === 'free'}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPass('free');
                        setFormError(null);
                      }}
                    >
                      {selectedPass === 'free' && <Check aria-hidden="true" size={16} />}
                      Register Free Pass <ArrowRight aria-hidden="true" size={17} />
                    </button>
                  </div>
                </PixelCard>

                <PixelCard
                  theme="dark"
                  colors={['#fef08a', '#f59e0b', '#60a5fa']}
                  glowColor="#f59e0b"
                  shape="diamond"
                  origin="pointer"
                  gap={5}
                  pixelSize={2.4}
                  speed={45}
                  opacity={0.35}
                  fade={0.5}
                  spotlight={0.65}
                  glow={0.55}
                  radius={14}
                  introDelay={120}
                  className={`cd-pass-card cd-pass-card-featured !w-full !h-auto !place-items-stretch cursor-pointer transition ${selectedPass === 'premium' ? 'ring-2 ring-amber-400 ring-offset-2' : 'opacity-90 hover:opacity-100'
                    }`}
                  style={{
                    '--pixel-card-surface': 'linear-gradient(160deg, #1B2C4E 0%, #0F172A 100%)',
                    '--pixel-card-edge': 'rgba(251, 191, 36, 0.35)',
                    '--pixel-card-edge-active': 'rgba(251, 191, 36, 0.72)',
                    background: 'linear-gradient(160deg, #1B2C4E 0%, #0F172A 100%)',
                  } as React.CSSProperties}
                >
                  <div
                    className="w-full h-full flex flex-col justify-between text-[#F8FAFD]"
                    onClick={() => {
                      setSelectedPass('premium');
                      setFormError(null);
                    }}
                  >
                    <div>
                      <div className="cd-pass-card-top">
                        <span className="cd-pass-label !text-amber-300">
                          All-Access • Priority &amp; Swag{selectedPass === 'premium' ? ' • Selected' : ''}
                        </span>
                        <span className="cd-pass-icon !text-amber-300"><Sparkles aria-hidden="true" size={20} /></span>
                      </div>
                      <h3 className="!text-white">Premium Pass</h3>
                      <p className="cd-pass-price !text-amber-300">₹{premiumPrice} <span className="!text-[#D8E3F2]/80"> / attendee • 50 passes</span></p>
                      <p className="cd-pass-description !text-[#D8E3F2]/85">Priority access, swag kit, and a designed Premium Ticket.</p>
                      <ul className="cd-pass-benefits !border-white/15">
                        <li className="!text-[#E6EEF9]"><Check aria-hidden="true" size={16} className="!text-amber-300" /> Everything in Free Pass</li>
                        <li className="!text-[#E6EEF9]"><Check aria-hidden="true" size={16} className="!text-amber-300" /> Community Swag Kit</li>
                        <li className="!text-[#E6EEF9]"><Check aria-hidden="true" size={16} className="!text-amber-300" /> Priority Seating</li>
                        <li className="!text-[#E6EEF9]"><Check aria-hidden="true" size={16} className="!text-amber-300" /> Workshop Access</li>
                      </ul>
                    </div>
                    <button
                      className={`cd-button cd-button-primary ${selectedPass === 'premium'
                        ? '!bg-amber-400 !text-[#0F172A] hover:!bg-amber-300'
                        : '!bg-white/15 !text-white hover:!bg-amber-400 hover:!text-[#0F172A]'
                        }`}
                      type="button"
                      aria-pressed={selectedPass === 'premium'}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPass('premium');
                        setFormError(null);
                      }}
                    >
                      {selectedPass === 'premium' && <Check aria-hidden="true" size={16} />}
                      Get Premium Pass (₹{premiumPrice}) <ArrowRight aria-hidden="true" size={17} />
                    </button>
                  </div>
                </PixelCard>
              </div>
              <p className="cd-registration-note !mt-0"><ShieldCheck aria-hidden="true" size={16} /> Every submitted registration starts On Hold until reviewed and approved by organizers.</p>
            </div>

            {(() => {
              const activeReg =
                bookedReg ||
                myRegistrations.find(
                  (r) =>
                    r.eventId === resolvedEvent.id &&
                    ['confirmed', 'pending_verification', 'on_hold', 'waitlisted'].includes(
                      r.registrationStatus
                    )
                ) ||
                null;

              if (activeReg) {
                return (
                  <div className="space-y-3" role="status">
                    <div
                      className={`flex items-start gap-2.5 text-xs font-semibold rounded-xl px-4 py-3 border ${activeReg.registrationStatus === 'confirmed'
                          ? 'text-emerald-900 bg-emerald-50 border-emerald-200'
                          : 'text-amber-900 bg-amber-50 border-amber-200'
                        }`}
                    >
                      {activeReg.registrationStatus === 'confirmed' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                      ) : (
                        <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                      )}
                      <span>
                        {activeReg.registrationStatus === 'confirmed'
                          ? 'You are registered and confirmed! Your pass is ready below — no need to submit the registration form again.'
                          : 'Your registration has been submitted and is currently On Hold awaiting organizer approval. You do not need to register again.'}
                      </span>
                    </div>
                    <TicketPassCard registration={activeReg} settings={resolvedSettings} />
                  </div>
                );
              }

              if (!studentUser) {
                return (
                  <div className="rounded-2xl border border-dashed border-[#8A9EBC] bg-[#F8FAFD] p-5 text-center space-y-1.5">
                    <p className="text-sm font-bold text-[#1B2C4E]">
                      Step 3: Sign In Above to Register
                    </p>
                    <p className="text-xs text-[#475569]">
                      Complete <strong>Step 1 (Sign In with @vitbhopal.ac.in)</strong> above to register for your{' '}
                      <strong>{selectedPass === 'premium' ? `Premium Pass (₹${premiumPrice})` : 'Free Pass (₹0)'}</strong> or view any existing pass.
                    </p>
                  </div>
                );
              }

              return (
                <form
                  onSubmit={handleRegisterSubmit}
                  aria-labelledby="book-form-heading"
                  className="rounded-2xl border border-[#D8E3F2] bg-[#F8FAFD] p-5 sm:p-7 space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 id="book-form-heading" className="text-base font-bold text-[#1B2C4E]">
                      Step 3: Registration Details
                    </h3>
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${selectedPass === 'premium'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-[#D8E3F2]/70 text-[#1B2C4E] border border-[#8A9EBC]/40'
                      }`}>
                      {selectedPass === 'premium' ? `Premium Pass (₹${premiumPrice})` : 'Free Pass (₹0)'}
                    </span>
                  </div>

                  {!loadingMine && (
                    <div className="rounded-xl border border-[#2B5797]/25 bg-white px-4 py-3 text-xs text-[#1B2C4E]">
                      <span className="font-bold text-[#2B5797]">Not Registered Yet:</span>{' '}
                      There is currently no active pass on file for <strong>{studentUser.email}</strong>. Fill out and submit this form to book your pass.
                    </div>
                  )}

                  {formError && (
                    <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                      {formError}
                    </div>
                  )}

                  {isFull && (
                    <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-bold">
                      Registrations Closed — All {effectiveCapacity} seats are currently filled. No further passes can be booked.
                    </div>
                  )}

                  {/* Individual Registration */}
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2B5797]">
                    Individual Registration
                  </p>

                  {/* Participant Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="cd-full-name" className="block text-xs font-bold text-[#1B2C4E] mb-1">Full Name *</label>
                      <input
                        id="cd-full-name"
                        required
                        autoComplete="name"
                        value={leader.fullName}
                        onChange={(e) => setLeader({ ...leader, fullName: e.target.value })}
                        className={fieldInputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="cd-reg-number" className="block text-xs font-bold text-[#1B2C4E] mb-1">Registration Number *</label>
                      <input
                        id="cd-reg-number"
                        required
                        placeholder="24BCE10001"
                        value={leader.regNumber}
                        onChange={(e) => setLeader({ ...leader, regNumber: e.target.value })}
                        className={fieldInputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="cd-email" className="block text-xs font-bold text-[#1B2C4E] mb-1">VIT Bhopal Email (Signed In) *</label>
                      <input
                        id="cd-email"
                        type="email"
                        required
                        readOnly
                        value={studentUser.email}
                        className={`${fieldInputCls} bg-[#E2E8F0]/60 cursor-not-allowed`}
                      />
                    </div>
                    <div>
                      <label htmlFor="cd-phone" className="block text-xs font-bold text-[#1B2C4E] mb-1">Phone Number *</label>
                      <input
                        id="cd-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        placeholder="9876543210"
                        value={leader.phone}
                        onChange={(e) => setLeader({ ...leader, phone: e.target.value })}
                        className={fieldInputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="cd-res" className="block text-xs font-bold text-[#1B2C4E] mb-1">Residence *</label>
                      <select
                        id="cd-res"
                        value={leader.residenceType}
                        onChange={(e) => setLeader({ ...leader, residenceType: e.target.value as ResidenceType })}
                        className={fieldInputCls}
                      >
                        <option value="Hosteller">Hosteller</option>
                        <option value="Day Scholar">Day Scholar</option>
                      </select>
                    </div>
                  </div>

                  {/* Free Pass Summary Note */}
                  {selectedPass === 'free' && (
                    <div className="rounded-xl border border-[#D8E3F2] bg-white px-4 py-3 text-xs text-[#475569] leading-relaxed">
                      <strong className="text-[#1B2C4E]">Free Pass (₹0) — No Payment Required:</strong>{' '}
                      Click <strong>Submit Free Pass</strong> below to register. Your pass will be saved as <strong>On Hold</strong> until an organizer reviews and confirms it.
                    </div>
                  )}

                  {/* Premium Pass Payment QR & Cloudinary Upload */}
                  {selectedPass === 'premium' && (
                    <div className="rounded-xl border border-amber-300 bg-white p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E3F2] pb-3">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1B2C4E] flex items-center gap-1.5">
                          <QrCode className="w-4 h-4 text-[#2B5797]" /> Pay ₹{premiumPrice} &amp; Upload Screenshot
                        </h4>
                        <span className="text-xs font-bold text-[#2B5797]">Amount: INR {premiumPrice}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-[#F8FAFD] border border-dashed border-[#8A9EBC] min-h-[160px] text-center">
                          <img
                            src={paymentQrSrc}
                            alt="Event Payment QR Code"
                            className="w-auto max-w-full max-h-44 h-auto object-contain rounded-lg bg-white p-1 border border-[#D8E3F2] mx-auto"
                          />
                          {paymentUpiId && (
                            <p className="text-xs font-mono font-semibold text-[#2B5797] mt-2">
                              UPI: {paymentUpiId}
                            </p>
                          )}
                        </div>

                        <div className="space-y-3">
                          <label className="block border-2 border-dashed border-[#8A9EBC]/70 hover:border-[#2B5797] rounded-xl p-4 text-center cursor-pointer bg-[#F8FAFD] transition">
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="sr-only"
                              onChange={(e) => handleProofFileChange(e.target.files?.[0] || null)}
                            />
                            {uploadingProof ? (
                              <p className="text-xs font-bold text-[#2B5797]">Uploading screenshot...</p>
                            ) : proofUrl ? (
                              <div className="space-y-1.5">
                                {proofPreviewUrl && (
                                  <img
                                    src={proofPreviewUrl}
                                    alt="Payment screenshot"
                                    className="w-20 h-20 object-cover rounded-lg mx-auto"
                                  />
                                )}
                                <p className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded ({proofFile?.name})
                                </p>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <Upload className="w-5 h-5 text-[#2B5797] mx-auto" />
                                <p className="text-xs font-bold text-[#1B2C4E]">Upload Payment Screenshot *</p>
                                <p className="text-[11px] text-[#64748B]">PNG, JPG, WEBP up to 5 MB</p>
                              </div>
                            )}
                          </label>
                          <div>
                            <label htmlFor="cd-utr" className="block text-xs font-bold text-[#1B2C4E] mb-1">
                              UPI Transaction ID / UTR *
                            </label>
                            <input
                              id="cd-utr"
                              required
                              placeholder="e.g. 432918273645"
                              value={transactionRef}
                              onChange={(e) => setTransactionRef(e.target.value)}
                              className={fieldInputCls}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-[#475569]">
                      All submitted passes start <strong>On Hold</strong> until approved by organizers.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting || uploadingProof || isFull}
                      className="px-6 py-3 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition"
                    >
                      {submitting
                        ? 'Submitting...'
                        : selectedPass === 'premium'
                          ? `Submit Premium Pass (₹${premiumPrice})`
                          : 'Submit Free Pass'}
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </section>

        {/* Integrated Ticket Status & Pass Lookup Section */}
        <section className="cd-section bg-[#F8FAFD]" id="verify-ticket">
          <div className="cd-section-inner max-w-4xl mx-auto space-y-8">
            <div>
              <p className="cd-kicker">06 / Check Ticket Status</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#1B2C4E]">
                My Registered Pass &amp; Status Lookup
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                Already submitted a registration? Check your approval status or look up any Pass Code below.
              </p>
            </div>

            {studentUser && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2C4E]">
                    My Registered Passes ({studentUser.email})
                  </h3>
                  <button
                    type="button"
                    onClick={loadStudentState}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B5797] hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
                  </button>
                </div>
                {loadingMine ? (
                  <p className="text-xs text-[#64748B]">Loading your tickets...</p>
                ) : myRegistrations.length > 0 ? (
                  <div className="space-y-4">
                    {myRegistrations.map((reg) => (
                      <TicketPassCard key={reg.id} registration={reg} settings={resolvedSettings} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-amber-950 space-y-0.5">
                      <p className="font-bold">
                        No pass found in our database for {studentUser.email}.
                      </p>
                      <p className="text-amber-900/85">
                        If you haven&apos;t registered yet—or if your previous registration was removed by organizers—submit the form in Step 3 above to book a pass.
                      </p>
                    </div>
                    <a
                      href="#book-ticket"
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById('book-ticket')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] text-white text-xs font-bold whitespace-nowrap transition"
                    >
                      Register in Step 3
                    </a>
                  </div>
                )}
              </div>
            )}

            <search>
              <form onSubmit={handleVerifyCode} className="rounded-2xl border border-[#D8E3F2] bg-white p-5 space-y-4">
                <label htmlFor="verify-pass-code" className="block text-xs font-bold uppercase tracking-wider text-[#1B2C4E]">
                  Look Up Existing Pass by Code
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="verify-pass-code"
                    type="search"
                    placeholder="Already registered? Enter Pass Code (e.g. AWSSBG-COMM-IND-XXXXXX)"
                    value={verifyCodeInput}
                    onChange={(e) => setVerifyCodeInput(e.target.value)}
                    className={fieldInputCls}
                  />
                  <button
                    type="submit"
                    disabled={verifyLoading}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1B2C4E] hover:bg-[#2B5797] text-white text-xs font-bold whitespace-nowrap transition"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{verifyLoading ? 'Checking...' : 'Check Status'}</span>
                  </button>
                </div>
                {verifyError && (
                  <p role="alert" className="text-xs text-red-600 font-medium">{verifyError}</p>
                )}
                {verifyResult && (() => {
                  const lookupCode = (verifyResult.registration?.registrationCode || verifyResult.verification.registrationCode).toUpperCase();
                  const alreadyInMyPasses = myRegistrations.some(
                    (r) =>
                      r.registrationCode.toUpperCase() === lookupCode ||
                      (verifyResult.registration?.id && r.id === verifyResult.registration.id)
                  );
                  if (alreadyInMyPasses) {
                    return (
                      <div role="status" className="rounded-xl border border-[#D8E3F2] bg-[#F8FAFD] px-4 py-3 text-xs font-semibold text-[#1B2C4E]">
                        Pass <span className="font-mono">{lookupCode}</span> is{' '}
                        <span className="uppercase">{verifyResult.verification.registrationStatus.replace(/_/g, ' ')}</span> — synced with your pass card above.
                      </div>
                    );
                  }
                  return (
                    <TicketPassCard
                      registration={verifyResult.registration}
                      verification={verifyResult.verification}
                      settings={resolvedSettings}
                    />
                  );
                })()}
              </form>
            </search>
          </div>
        </section>

        <section className="cd-section cd-faq-section" id="faq">
          <div className="cd-section-inner cd-faq-layout">
            <div className="cd-faq-intro">
              <p className="cd-kicker">07 / FAQs</p>
              <h2>Approval<br /><span>&amp; FAQs.</span></h2>
              <div className="cd-verification-note">
                <ShieldCheck aria-hidden="true" size={22} />
                <p><strong>Organizer Review</strong>Submitted registrations start On Hold until reviewed by organizers. Your Confirmed Digital Ticket and PDF pass unlock once approved.</p>
              </div>
              <p className="cd-contact-prompt">
                Questions?{' '}
                <a href="/#contact" onClick={(e) => goHome(e, 'contact')}>
                  Contact the organizing team <ArrowRight aria-hidden="true" size={14} />
                </a>
              </p>
            </div>
            <div className="cd-faq-list">
              {faqs.map((faq, index) => (
                <details className="cd-faq-item" key={faq.question} open={index === 0}>
                  <summary><span className="cd-faq-index">{String(index + 1).padStart(2, '0')}</span><span>{faq.question}</span><span className="cd-faq-toggle" aria-hidden="true" /></summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="cd-footer">
        <div className="cd-footer-inner">
          <div className="cd-footer-brand"><img src="/favicon.png" alt="AWS Student Builder Group" className="cd-footer-monogram" /><div><strong>AWS Student Builder Group</strong><span>VIT Bhopal</span></div></div>
          <p>24 Dec 2026 <span aria-hidden="true">·</span> Auditorium AB-1, VIT Bhopal</p>
          <a href="/" onClick={(e) => goHome(e, 'home')}>AWS SBG Bhopal <ArrowUpRight aria-hidden="true" size={15} /></a>
        </div>
      </footer >
    </div >
  );
}

export default CommunityDayPage;
