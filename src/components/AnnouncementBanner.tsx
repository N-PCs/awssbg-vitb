import React, { useEffect, useState } from 'react';
import { Megaphone, ArrowRight, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import type { AnnouncementRecord, SystemSettings } from '../shared/types';

interface AnnouncementBannerProps {
  settings: SystemSettings;
  announcements?: AnnouncementRecord[];
  onAction: (target: string) => void;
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
    <div className="relative z-30 w-full bg-[#1B2C4E] dark:bg-[#111C33] border-y border-[#2B5797]/50 dark:border-[#2B5797]/40 text-[#F8FAFD] py-3 px-4 sm:px-6 lg:px-12">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <span className="p-1.5 rounded-lg bg-[#2B5797]/40 border border-[#8A9EBC]/30 text-[#D8E3F2] flex-none mt-0.5 sm:mt-0">
            <Megaphone className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#2B5797] text-[#F8FAFD]">
                {badge}
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#F8FAFD] break-words">
                {headline}
              </p>
              {settings.isHiringOpen && countdown && (
                <span className="text-[11px] text-[#D8E3F2] font-medium inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#8A9EBC]" />
                  <span>Recruitment window closes in {countdown}</span>
                </span>
              )}
            </div>
            {subBody && (
              <p className="text-[11px] text-[#D8E3F2]/80 mt-0.5 break-words">{subBody}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 flex-none">
          {activeList.length > 1 && (
            <div className="flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={() => setIdx((i) => (i - 1 + activeList.length) % activeList.length)}
                aria-label="Previous announcement"
                className="p-1.5 rounded-md text-[#8A9EBC] hover:text-[#F8FAFD] hover:bg-[#2B5797]/40 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] text-[#D8E3F2] font-semibold">
                {(idx % activeList.length) + 1}/{activeList.length}
              </span>
              <button
                type="button"
                onClick={() => setIdx((i) => (i + 1) % activeList.length)}
                aria-label="Next announcement"
                className="p-1.5 rounded-md text-[#8A9EBC] hover:text-[#F8FAFD] hover:bg-[#2B5797]/40 transition"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => onAction(ctaTarget)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F8FAFD] hover:bg-[#D8E3F2] text-[#1B2C4E] text-xs font-bold transition cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss announcement"
            className="p-1.5 rounded-md text-[#8A9EBC] hover:text-[#F8FAFD] hover:bg-[#2B5797]/40 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
