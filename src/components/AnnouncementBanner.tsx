import React, { useEffect, useState } from 'react';
import { Megaphone, ArrowRight, ChevronLeft, ChevronRight, Clock, Sparkles, X } from 'lucide-react';
import type { AnnouncementRecord, SystemSettings } from '../shared/types';

interface AnnouncementBannerProps {
  settings: SystemSettings;
  announcements?: AnnouncementRecord[];
  onAction: (target: string) => void;
  className?: string;
}

export function formatCountdown(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const diff = new Date(isoDate).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${days}d ${hours}h ${mins}m left`;
}

const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({
  settings,
  announcements = [],
  onAction,
  className = '',
}) => {
  const [dismissed, setDismissed] = useState(false);
  const [idx, setIdx] = useState(0);
  const [countdown, setCountdown] = useState<string | null>(() =>
    formatCountdown(settings.hiringDeadline)
  );

  useEffect(() => {
    setCountdown(formatCountdown(settings.hiringDeadline));
    const t = setInterval(() => {
      setCountdown(formatCountdown(settings.hiringDeadline));
    }, 30000);
    return () => clearInterval(t);
  }, [settings.hiringDeadline]);

  useEffect(() => {
    if (dismissed) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDismissed(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dismissed]);

  const activeList = announcements.filter(
    (a) =>
      a.isActive &&
      (!a.expiresAt || new Date(a.expiresAt).getTime() > Date.now()) &&
      (settings.isHiringOpen || a.ctaTarget !== 'recruitment')
  );

  if (dismissed) return null;
  if (
    activeList.length === 0 &&
    (!settings.showAnnouncement ||
      !settings.announcementHeadline ||
      (!settings.isHiringOpen && settings.announcementCtaTarget === 'recruitment'))
  ) {
    return null;
  }

  const current = activeList.length > 0 ? activeList[idx % activeList.length] : null;
  const headline = current ? current.title : settings.announcementHeadline;
  const subBody = current?.body || '';
  const badge = current?.badge || 'LIVE';
  const ctaLabel = current?.ctaLabel || settings.announcementCtaLabel || 'Explore';
  const ctaTarget = current?.ctaTarget || settings.announcementCtaTarget || 'events';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcement-popup-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#070D19]/75 backdrop-blur-md ${className}`.trim()}
      onClick={() => setDismissed(true)}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#60A5FA]/30 bg-gradient-to-br from-[#1B2C4E] via-[#12203A] to-[#0B1220] text-[#F8FAFD] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85),0_0_48px_-12px_rgba(43,87,151,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top gradient shimmer accent */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#60A5FA] via-[#FBBF24] to-[#2B5797]" />

        {/* Subtle ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-[#2B5797]/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl"
        />

        <div className="relative p-6 sm:p-8 space-y-5">
          {/* Header row: badge + close */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-widest">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                {badge}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#93C5FD]">
                <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                Announcement
              </span>
            </div>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss announcement"
              className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-[#CBD5E1] hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Main content */}
          <div className="space-y-2.5">
            <h2
              id="announcement-popup-title"
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug break-words"
            >
              {headline}
            </h2>
            {subBody && (
              <p className="text-xs sm:text-sm text-[#D8E3F2]/85 leading-relaxed break-words">
                {subBody}
              </p>
            )}
            {settings.isHiringOpen && countdown && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2B5797]/40 border border-[#60A5FA]/30 text-xs text-[#E6EEF9] font-semibold">
                <Clock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                <span>Recruitment window closes in {countdown}</span>
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
            <div className="flex items-center gap-2">
              {activeList.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i - 1 + activeList.length) % activeList.length)}
                    aria-label="Previous announcement"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#D8E3F2] transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] text-[#D8E3F2] font-bold px-1">
                    {(idx % activeList.length) + 1}/{activeList.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i + 1) % activeList.length)}
                    aria-label="Next announcement"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#D8E3F2] transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="text-xs font-semibold text-[#94A3B8] hover:text-white transition px-2 py-1"
              >
                Maybe later
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setDismissed(true);
                onAction(ctaTarget);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-[#0B1220] text-xs sm:text-sm font-extrabold shadow-lg shadow-amber-500/20 hover:-translate-y-0.5 transition cursor-pointer"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
