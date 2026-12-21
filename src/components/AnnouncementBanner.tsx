import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Lock, ShoppingBag, Sparkles, X } from 'lucide-react';
import type { AnnouncementRecord, SystemSettings } from '../shared/types';
import { SHOP_ITEMS } from '../shared/shopCatalog';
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

const SHOP_PREVIEW_ITEMS = SHOP_ITEMS.slice(0, 3);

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

  const isShopOpen = Boolean(settings.isShopOpen);
  const shopSlide = {
    id: 'shop-drop',
    badge: isShopOpen ? 'SHOP LIVE' : 'EVENT DAY DROP',
    title: 'AWS Merch Drop',
    body: '',
    ctaLabel: isShopOpen ? 'Enter Merch Shop' : 'Preview Merch Drop',
    ctaTarget: 'shop',
    isShop: true,
  };

  const slides = [
    shopSlide,
    ...(activeList.length > 0
      ? activeList.map((a) => ({
          id: a.id,
          badge: a.badge || 'LIVE',
          title: replaceLegacyCommunityDayCopy(a.title),
          body: replaceLegacyCommunityDayCopy(a.body || ''),
          ctaLabel: a.ctaLabel || 'Explore',
          ctaTarget: a.ctaTarget || 'events',
          isShop: false,
        }))
      : settings.showAnnouncement &&
          settings.announcementHeadline &&
          (settings.isHiringOpen || settings.announcementCtaTarget !== 'recruitment')
        ? [
            {
              id: 'settings-announcement',
              badge: 'LIVE',
              title: replaceLegacyCommunityDayCopy(settings.announcementHeadline),
              body: '',
              ctaLabel: settings.announcementCtaLabel || 'Explore',
              ctaTarget: settings.announcementCtaTarget || 'events',
              isShop: false,
            },
          ]
        : []),
  ];

  if (dismissed || slides.length === 0) return null;

  const current = slides[idx % slides.length];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcement-popup-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#070D19]/80 backdrop-blur-md ${className}`.trim()}
      onClick={() => setDismissed(true)}
    >
      <div
        className={`relative w-full ${
          current.isShop ? 'max-w-2xl' : 'max-w-lg'
        } overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#070D19] via-[#0F1A2E] to-[#13294B] text-[#F8FAFD] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#2B5797] via-[#60A5FA] to-[#2B5797]" />

        <div className="relative p-6 sm:p-8 space-y-5">
          {/* Header row */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                  current.isShop && isShopOpen
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : current.isShop
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                      : 'bg-[#60A5FA]/15 border-[#60A5FA]/35 text-[#60A5FA]'
                }`}
              >
                {current.isShop && (isShopOpen ? <Sparkles className="w-3 h-3" /> : <Lock className="w-3 h-3" />)}
                {current.badge}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#F8FAFD]/60">
                {current.isShop ? 'Registrations Closed' : 'Announcement'}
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

          {/* Content */}
          {current.isShop ? (
            <div className="space-y-5">
              <h2
                id="announcement-popup-title"
                className="text-4xl sm:text-5xl uppercase tracking-wide text-[#F8FAFD] leading-[0.95]"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                Official AWS SBG <span className="text-[#60A5FA]">Merch Drop</span>
              </h2>

              <div className="grid grid-cols-3 gap-3 items-start">
                {SHOP_PREVIEW_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#2B5797]/40 p-1.5"
                    style={{ background: item.tone }}
                  >
                    <div
                      className="w-full overflow-hidden rounded-xl bg-black/30"
                      style={{ aspectRatio: `${item.width} / ${item.height}` }}
                    >
                      <img
                        src={item.image}
                        alt={item.alt}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-1.5 truncate px-0.5 text-center text-[11px] font-bold text-[#F8FAFD]">
                      {item.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <h2
                id="announcement-popup-title"
                className="text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFD] leading-snug break-words"
              >
                {current.title}
              </h2>
              {current.body && (
                <p className="text-xs sm:text-sm text-[#F8FAFD]/75 leading-relaxed break-words">
                  {current.body}
                </p>
              )}
              {settings.isHiringOpen && countdown && (
                <div className="inline-flex items-center px-3 py-1.5 rounded-xl bg-white/5 border border-white/12 text-xs text-[#F8FAFD]/85 font-medium">
                  <span>Recruitment window closes in {countdown}</span>
                </div>
              )}
            </div>
          )}

          {/* Footer actions */}
          <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/12">
            <div className="flex items-center gap-2">
              {slides.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}
                    aria-label="Previous announcement"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#F8FAFD]/80 transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] text-[#F8FAFD]/80 font-semibold px-1 tabular-nums">
                    {(idx % slides.length) + 1}/{slides.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIdx((i) => (i + 1) % slides.length)}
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
                onAction(current.ctaTarget);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] text-[#0F1A2E] text-xs sm:text-sm font-bold shadow-lg shadow-[#60A5FA]/15 transition cursor-pointer"
            >
              {current.isShop && <ShoppingBag className="w-4 h-4" />}
              <span>{current.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
