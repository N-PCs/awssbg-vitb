import React from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  XCircle,
} from 'lucide-react';
import { downloadRegistrationPassPdf } from '../lib/exports';
import type {
  PublicTicketVerification,
  RegistrationRecord,
  RegistrationStatus,
  SystemSettings,
} from '../shared/types';

function getStatusMeta(status: RegistrationStatus, adminNotes?: string) {
  switch (status) {
    case 'confirmed':
      return {
        label: 'VERIFIED TICKET',
        shortLabel: 'Verified',
        badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
        premiumBadgeCls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
        icon: <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        note: 'Verified by organizing team. Present this Pass Code or PDF ticket at check-in.',
      };
    case 'on_hold':
    case 'pending_verification':
      return {
        label: 'ON HOLD — PENDING VERIFICATION',
        shortLabel: 'On Hold',
        badgeCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
        premiumBadgeCls: 'bg-amber-400/20 text-amber-200 border-amber-400/45',
        icon: <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
        note:
          adminNotes ||
          'Tickets are verified manually by organizers. Your ticket stays On Hold until verified.',
      };
    case 'revoked':
    case 'cancelled':
      return {
        label: status.toUpperCase(),
        shortLabel: status.toUpperCase(),
        badgeCls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35',
        premiumBadgeCls: 'bg-red-500/20 text-red-300 border-red-400/40',
        icon: <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />,
        note: adminNotes || 'This ticket is no longer active. Contact the organizing team.',
      };
    default:
      return {
        label: status.toUpperCase(),
        shortLabel: status.toUpperCase(),
        badgeCls: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/35',
        premiumBadgeCls: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
        icon: <AlertCircle className="w-4 h-4 text-slate-500" />,
        note: adminNotes || 'Check back for manual verification updates.',
      };
  }
}

interface TicketPassCardProps {
  registration?: RegistrationRecord;
  verification?: PublicTicketVerification;
  settings: SystemSettings;
}

/**
 * Renders distinct visual tiers:
 * - Free Pass: Clean, ordinary standard pass card
 * - Premium Pass: Elevated dark/gold dual-foil ticket with tear-off stub and perks
 */
const TicketPassCard: React.FC<TicketPassCardProps> = ({
  registration,
  verification,
  settings,
}) => {
  const source = registration || verification;
  if (!source) return null;

  const isPremium = source.passType === 'paid';
  const statusMeta = getStatusMeta(
    source.registrationStatus,
    registration?.adminNotes
  );
  const attendeeName = registration ? registration.fullName : verification!.maskedName;
  const regNumber = registration ? registration.regNumber : verification!.maskedRegNumber;

  if (isPremium) {
    return (
      <article
        aria-label={`Premium Pass ${source.registrationCode}`}
        className="relative overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-[#0B1220] via-[#131F38] to-[#1E293B] text-[#F8FAFD] shadow-xl shadow-amber-950/25"
      >
        {/* Subtle gold top foil strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500" />

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-[0.14em]">
                <Sparkles className="w-3 h-3" /> Premium All-Access Pass
              </span>
              <h3 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-white">
                {source.eventTitle}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-amber-300" /> 28 Dec 2026
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-300" /> Auditorium AB-1, VIT Bhopal
                </span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${statusMeta.premiumBadgeCls}`}
            >
              {statusMeta.icon}
              {statusMeta.label}
            </span>
          </div>

          {/* Perks ribbon */}
          <div className="flex flex-wrap gap-2">
            {['Priority Seating', 'Swag Kit', 'Workshop Access', 'INR 200'].map((perk) => (
              <span
                key={perk}
                className="px-2.5 py-1 rounded-md bg-white/5 border border-amber-300/25 text-[11px] font-semibold text-amber-100"
              >
                {perk}
              </span>
            ))}
          </div>

          {/* Perforated ticket divider */}
          <div className="relative flex items-center py-1">
            <div className="w-full border-t border-dashed border-amber-300/35" />
          </div>

          {/* Stub details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Attendee</p>
              <p className="font-bold text-white mt-0.5 truncate">{attendeeName}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Reg Number</p>
              <p className="font-mono font-semibold text-slate-200 mt-0.5">{regNumber}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Pass Code</p>
              <p className="font-mono font-extrabold text-amber-300 mt-0.5">{source.registrationCode}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Entry Check-In</p>
              <p className="font-semibold text-slate-200 mt-0.5 inline-flex items-center gap-1">
                {source.checkedIn ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Checked In
                  </>
                ) : (
                  'Not Checked In'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3">
            <p className="text-xs text-slate-300 leading-relaxed">{statusMeta.note}</p>
            {registration && (
              <button
                type="button"
                onClick={() => downloadRegistrationPassPdf(registration, settings)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-[#0B1220] text-xs font-extrabold uppercase tracking-wider transition shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> Download Premium Ticket
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  // Ordinary standard ticket for Free Pass holders
  return (
    <article
      aria-label={`Free Pass ${source.registrationCode}`}
      className="rounded-xl border border-[#CBD5E1] dark:border-[#334A6E] bg-white dark:bg-[#111B2E] text-[#1B2C4E] dark:text-[#E6EEF9] p-5 space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#243554] pb-3.5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
            <Ticket className="w-3.5 h-3.5" /> Free Pass (Standard)
          </span>
          <h3 className="mt-1 text-lg font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
            {source.eventTitle}
          </h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            28 Dec 2026 • Auditorium AB-1, VIT Bhopal
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider ${statusMeta.badgeCls}`}
        >
          {statusMeta.icon}
          {statusMeta.label}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Name</p>
          <p className="font-semibold mt-0.5 truncate">{attendeeName}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Reg No</p>
          <p className="font-mono mt-0.5">{regNumber}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Pass Code</p>
          <p className="font-mono font-bold text-[#2B5797] dark:text-[#60A5FA] mt-0.5">
            {source.registrationCode}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">Check-In</p>
          <p className="mt-0.5">{source.checkedIn ? 'Checked In' : 'Pending'}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
        <p>{statusMeta.note}</p>
        {registration && (
          <button
            type="button"
            onClick={() => downloadRegistrationPassPdf(registration, settings)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334A6E] bg-[#F8FAFD] dark:bg-[#0F172A] hover:border-[#2B5797] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] transition shrink-0"
          >
            <Download className="w-3.5 h-3.5" /> Download Pass PDF
          </button>
        )}
      </div>
    </article>
  );
};

export default TicketPassCard;
