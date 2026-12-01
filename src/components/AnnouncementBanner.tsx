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
    (a) => a.isActive && (!a.expiresAt || new Date(a.expiresAt).getTime() > Date.now())
  );

  if (dismissed) return null;
  if (activeList.length === 0 && (!settings.showAnnouncement || !settings.announcementHeadline)) {
    return null;
  }

  const current = activeList.length > 0 ? activeList[idx % activeList.length] : null;
  const headline = current ? current.title : settings.announcementHeadline;
  const subBody = current?.body || '';
  const badge = current?.badge || 'LIVE';
  const ctaLabel = current?.ctaLabel || settings.announcementCtaLabel || 'Explore';
  const ctaTarget = current?.ctaTarget || settings.announcementCtaTarget || 'events';

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-4xl bg-[#111111]/95 border border-[#8b5cf6]/40 backdrop-blur-md rounded-2xl px-4 py-3 shadow-2xl shadow-black/60 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span className="p-2 rounded-xl bg-[#8b5cf6]/15 border border-[#8b5cf6]/30 text-[#a78bfa] flex-none">
          <Megaphone className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#8b5cf6]/25 text-[#a78bfa]">
              {badge}
            </span>
            <p className="text-xs sm:text-sm font-semibold text-white truncate">{headline}</p>
          </div>
          {subBody && <p className="text-[11px] text-[#bbb] truncate mt-0.5">{subBody}</p>}
          {settings.isHiringOpen && countdown && (
            <p className="text-[11px] text-[#a78bfa] flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" />
              <span>Recruitment window closes in {countdown}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-none">
        {activeList.length > 1 && (
          <div className="flex items-center gap-1 mr-1">
            <button
              onClick={() => setIdx((i) => (i - 1 + activeList.length) % activeList.length)}
              aria-label="Previous announcement"
              className="p-1 rounded-full text-[#888] hover:text-white hover:bg-[#1f1f1f]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] text-[#888]">
              {(idx % activeList.length) + 1}/{activeList.length}
            </span>
            <button
              onClick={() => setIdx((i) => (i + 1) % activeList.length)}
              aria-label="Next announcement"
              className="p-1 rounded-full text-[#888] hover:text-white hover:bg-[#1f1f1f]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <button
          onClick={() => onAction(ctaTarget)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold transition"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="p-1.5 rounded-full text-[#888] hover:text-white hover:bg-[#1f1f1f] transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
