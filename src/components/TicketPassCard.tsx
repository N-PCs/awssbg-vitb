import React, { useMemo } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Move,
  ShieldCheck,
  Sparkles,
  Ticket,
  XCircle,
} from 'lucide-react';
import Lanyard from './Lanyard';
import { downloadRegistrationPassPdf } from '../lib/exports';
import { buildTicketLanyardAssets } from '../lib/ticketCardCanvas';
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
        badgeCls: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/40',
        premiumBadgeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
        premiumContainerCls:
          'border-emerald-400/50 bg-gradient-to-br from-[#051B16] via-[#0B2E25] to-[#0F172A] shadow-emerald-950/35',
        freeContainerCls:
          'border-emerald-400/55 bg-gradient-to-br from-[#ECFDF5] via-[#D1FAE5] to-[#DBEAFE] dark:from-[#06241C] dark:via-[#0B2F26] dark:to-[#0F1D32]',
        topStripCls: 'from-emerald-400 via-teal-300 to-amber-300',
        freeStripCls: 'from-emerald-500 via-teal-500 to-sky-500',
        icon: <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        note: 'Verified by organizing team. Present this Pass Code or PDF ticket at check-in.',
      };
    case 'on_hold':
    case 'pending_verification':
      return {
        label: 'ON HOLD — PENDING VERIFICATION',
        shortLabel: 'On Hold',
        badgeCls: 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-500/45',
        premiumBadgeCls: 'bg-amber-400/20 text-amber-200 border-amber-400/50',
        premiumContainerCls:
          'border-amber-400/60 bg-gradient-to-br from-[#1F1506] via-[#332109] to-[#111827] shadow-amber-950/35',
        freeContainerCls:
          'border-amber-400/60 bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/70 dark:from-[#261907] dark:via-[#332109] dark:to-[#111827]',
        topStripCls: 'from-amber-300 via-yellow-400 to-orange-400',
        freeStripCls: 'from-amber-400 via-orange-400 to-yellow-500',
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
        badgeCls: 'bg-red-500/15 text-red-800 dark:text-red-200 border-red-500/45',
        premiumBadgeCls: 'bg-red-500/20 text-red-200 border-red-400/50',
        premiumContainerCls:
          'border-red-500/55 bg-gradient-to-br from-[#26070D] via-[#3D0D17] to-[#111827] shadow-red-950/40',
        freeContainerCls:
          'border-red-400/60 bg-gradient-to-br from-[#FEF2F2] via-[#FEE2E2] to-[#FECACA]/75 dark:from-[#26070D] dark:via-[#380C15] dark:to-[#111827]',
        topStripCls: 'from-red-500 via-rose-500 to-orange-500',
        freeStripCls: 'from-red-500 via-rose-500 to-red-600',
        icon: <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />,
        note: adminNotes || 'This ticket is no longer active. Contact the organizing team.',
      };
    default:
      return {
        label: status.toUpperCase(),
        shortLabel: status.toUpperCase(),
        badgeCls: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/35',
        premiumBadgeCls: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
        premiumContainerCls:
          'border-amber-400/55 bg-gradient-to-br from-[#0B1220] via-[#131F38] to-[#1E293B] shadow-amber-950/25',
        freeContainerCls:
          'border-[#CBD5E1] dark:border-[#334A6E] bg-gradient-to-br from-[#F8FAFD] via-[#EEF3FA] to-[#D8E3F2] dark:from-[#111B2E] dark:via-[#162238] dark:to-[#1E293B]',
        topStripCls: 'from-amber-300 via-yellow-400 to-amber-500',
        freeStripCls: 'from-[#2B5797] via-[#3B82F6] to-[#1B2C4E]',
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
 * Renders an interactive 3D Lanyard pass alongside ticket details & PDF export.
 * - Free Pass: Clean light/status-tinted card with silver hardware
 * - Premium Pass: Dark/gold holographic/metallic card with gold hardware
 * - Distinct gradients for Verified, On Hold, and Revoked states
 */
const TicketPassCard: React.FC<TicketPassCardProps> = ({
  registration,
  verification,
  settings,
}) => {
  const source = registration || verification;
  if (!source) return null;

  const isPremium = source.passType === 'paid';
  const statusMeta = getStatusMeta(source.registrationStatus, registration?.adminNotes);
  const attendeeName = registration ? registration.fullName : verification!.maskedName;
  const regNumber = registration ? registration.regNumber : verification!.maskedRegNumber;

  const lanyardAssets = useMemo(
    () =>
      buildTicketLanyardAssets({
        isPremium,
        status: source.registrationStatus,
        eventTitle: source.eventTitle,
        attendeeName,
        regNumber,
        registrationCode: source.registrationCode,
        checkedIn: source.checkedIn,
        note: statusMeta.note,
        premiumPrice: settings.premiumPassPrice || 249,
      }),
    [
      isPremium,
      source.registrationStatus,
      source.eventTitle,
      attendeeName,
      regNumber,
      source.registrationCode,
      source.checkedIn,
      statusMeta.note,
      settings.premiumPassPrice,
    ]
  );

  if (isPremium) {
    return (
      <article
        aria-label={`Premium Pass ${source.registrationCode}`}
        className={`relative overflow-hidden rounded-2xl border-2 text-[#F8FAFD] shadow-xl ${statusMeta.premiumContainerCls}`}
      >
        <div className={`h-1.5 w-full bg-gradient-to-r ${statusMeta.topStripCls}`} />

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Interactive 3D Lanyard Pass */}
          <div className="lg:col-span-5 relative h-[380px] sm:h-[420px] lg:h-auto lg:min-h-[450px] border-b lg:border-b-0 lg:border-r border-white/10 bg-black/20">
            <Lanyard
              frontImage={lanyardAssets.frontImage}
              backImage={lanyardAssets.backImage}
              strapImage={lanyardAssets.strapImage}
              cardColor={lanyardAssets.palette.cardColor}
              strapColor={lanyardAssets.palette.strapBg}
              finish={lanyardAssets.palette.finish}
              metal={lanyardAssets.palette.metal}
              orientation="portrait"
              cornerRadius={0.35}
              size={0.62}
              strapLength={0.45}
              breeze={0.45}
              intro
            />
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-semibold text-amber-100/90">
                <Move className="w-3 h-3 text-amber-300" /> Drag to swing • Click card to flip
              </span>
            </div>
          </div>

          {/* Ticket Details & Actions */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-5">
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
                      <CalendarDays className="w-3.5 h-3.5 text-amber-300" /> 24 Dec 2026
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

              <div className="flex flex-wrap gap-2">
                {['Priority Seating', 'Swag Kit', 'Workshop Access', `INR ${settings.premiumPassPrice || 249}`].map((perk) => (
                  <span
                    key={perk}
                    className="px-2.5 py-1 rounded-md bg-white/5 border border-amber-300/25 text-[11px] font-semibold text-amber-100"
                  >
                    {perk}
                  </span>
                ))}
              </div>

              <div className="relative flex items-center py-1">
                <div className="w-full border-t border-dashed border-amber-300/35" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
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
        </div>
      </article>
    );
  }

  // Free Standard Pass
  return (
    <article
      aria-label={`Free Pass ${source.registrationCode}`}
      className={`relative overflow-hidden rounded-2xl border text-[#1B2C4E] dark:text-[#E6EEF9] shadow-sm ${statusMeta.freeContainerCls}`}
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${statusMeta.freeStripCls}`} />

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Interactive 3D Lanyard Pass */}
        <div className="lg:col-span-5 relative h-[360px] sm:h-[400px] lg:h-auto lg:min-h-[420px] border-b lg:border-b-0 lg:border-r border-[#CBD5E1]/70 dark:border-white/10 bg-white/35 dark:bg-black/20">
          <Lanyard
            frontImage={lanyardAssets.frontImage}
            backImage={lanyardAssets.backImage}
            strapImage={lanyardAssets.strapImage}
            cardColor={lanyardAssets.palette.cardColor}
            strapColor={lanyardAssets.palette.strapBg}
            finish={lanyardAssets.palette.finish}
            metal={lanyardAssets.palette.metal}
            orientation="portrait"
            cornerRadius={0.28}
            size={0.62}
            strapLength={0.45}
            breeze={0.4}
            intro
          />
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-black/55 backdrop-blur-md border border-[#CBD5E1] dark:border-white/15 text-[10px] font-semibold text-[#1B2C4E] dark:text-slate-200">
              <Move className="w-3 h-3 text-[#2B5797] dark:text-sky-400" /> Drag to swing • Click card to flip
            </span>
          </div>
        </div>

        {/* Ticket Details & Actions */}
        <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#CBD5E1]/60 dark:border-[#243554] pb-3.5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                  <Ticket className="w-3.5 h-3.5" /> Free Pass (Standard)
                </span>
                <h3 className="mt-1 text-lg sm:text-xl font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                  {source.eventTitle}
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  24 Dec 2026 • Auditorium AB-1, VIT Bhopal
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider ${statusMeta.badgeCls}`}
              >
                {statusMeta.icon}
                {statusMeta.label}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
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
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/60 dark:bg-black/20 border border-[#CBD5E1]/70 dark:border-white/10 px-4 py-3 text-xs text-[#334155] dark:text-[#CBD5E1]">
            <p className="leading-relaxed">{statusMeta.note}</p>
            {registration && (
              <button
                type="button"
                onClick={() => downloadRegistrationPassPdf(registration, settings)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334A6E] bg-white dark:bg-[#0F172A] hover:border-[#2B5797] text-xs font-bold text-[#1B2C4E] dark:text-[#E6EEF9] transition shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> Download Pass PDF
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default TicketPassCard;
