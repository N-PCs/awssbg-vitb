import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { AnnouncementRecord, SystemSettings } from '../shared/types';
import { replaceLegacyCommunityDayCopy } from '../shared/validators';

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
  const headline = replaceLegacyCommunityDayCopy(current ? current.title : settings.announcementHeadline);
  const subBody = replaceLegacyCommunityDayCopy(current?.body || '');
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
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#0F1A2E] text-[#F8FAFD] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top cobalt accent bar matching footer */}
        <div className="h-1 w-full bg-gradient-to-r from-[#2B5797] via-[#60A5FA] to-[#2B5797]" />

        <div className="relative p-6 sm:p-8 space-y-5">
          {/* Header row: badge + close */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#60A5FA]/15 border border-[#60A5FA]/35 text-[#60A5FA] text-[10px] font-bold uppercase tracking-widest">
                {badge}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#F8FAFD]/60">
                Announcement
              </span>
            </div>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss announcement"
              className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-[#F8FAFD]/70 hover:text-[#F8FAFD] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Main content */}
          <div className="space-y-2.5">
            <h2
              id="announcement-popup-title"
              className="text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFD] leading-snug break-words"
            >
              {headline}
            </h2>
            {subBody && (
              <p className="text-xs sm:text-sm text-[#F8FAFD]/75 leading-relaxed break-words">
                {subBody}
              </p>
            )}
            {settings.isHiringOpen && countdown && (
              <div className="inline-flex items-center px-3 py-1.5 rounded-xl bg-white/5 border border-white/12 text-xs text-[#F8FAFD]/85 font-medium">
                <span>Recruitment window closes in {countdown}</span>
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/12">
            <div className="flex items-center gap-2">
              {activeList.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i - 1 + activeList.length) % activeList.length)}
                    aria-label="Previous announcement"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F8FAFD]/80 transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] text-[#F8FAFD]/80 font-semibold px-1 tabular-nums">
                    {(idx % activeList.length) + 1}/{activeList.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i + 1) % activeList.length)}
                    aria-label="Next announcement"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F8FAFD]/80 transition cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="text-xs font-medium text-[#F8FAFD]/60 hover:text-[#F8FAFD] transition px-2 py-1 cursor-pointer"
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] text-[#0F1A2E] text-xs sm:text-sm font-bold shadow-lg shadow-[#60A5FA]/15 transition cursor-pointer"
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
