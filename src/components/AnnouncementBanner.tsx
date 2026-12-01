import React, { useEffect, useState } from 'react';
import { Megaphone, ArrowRight, Clock, X } from 'lucide-react';
import type { SystemSettings } from '../shared/types';

interface AnnouncementBannerProps {
  settings: SystemSettings;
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

const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({ settings, onAction }) => {
  const [dismissed, setDismissed] = useState(false);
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

  if (dismissed || !settings.showAnnouncement || !settings.announcementHeadline) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-4xl bg-[#111111]/95 border border-[#8b5cf6]/40 backdrop-blur-md rounded-2xl px-4 py-3 shadow-2xl shadow-black/60 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span className="p-2 rounded-xl bg-[#8b5cf6]/15 border border-[#8b5cf6]/30 text-[#a78bfa] flex-none">
          <Megaphone className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-white truncate">
            {settings.announcementHeadline}
          </p>
          {settings.isHiringOpen && countdown && (
            <p className="text-[11px] text-[#a78bfa] flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" />
              <span>Recruitment window closes in {countdown}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-none">
        <button
          onClick={() => onAction(settings.announcementCtaTarget || 'events')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-bold transition"
        >
          <span>{settings.announcementCtaLabel || 'Explore'}</span>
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
