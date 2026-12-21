import React, { useEffect, useState } from 'react';
import { ArrowRight, Flame, Lock, ShoppingBag, Sparkles, X } from 'lucide-react';
import { SHOP_ITEMS } from '../shared/shopCatalog';

interface ShopPopupProps {
  isShopOpen: boolean;
  onGoToShop: () => void;
  onDismiss: () => void;
}

const PREVIEW_ITEMS = SHOP_ITEMS.slice(0, 3);

export const ShopPopup: React.FC<ShopPopupProps> = ({
  isShopOpen,
  onGoToShop,
  onDismiss,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDismiss]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-popup-title"
      className={`fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6 transition-all duration-300 ${
        visible ? 'bg-[#0B1220]/80 backdrop-blur-md opacity-100' : 'bg-[#0B1220]/0 opacity-0'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <div
        className={`relative w-full max-w-3xl overflow-hidden rounded-3xl border border-[#D8E3F2]/30 bg-gradient-to-br from-[#0F1B33] via-[#1B2C4E] to-[#13294B] text-[#F8FAFD] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.75)] transition-all duration-300 ${
          visible ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-4 opacity-0'
        }`}
      >
        {/* Decorative radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 h-72 w-72 rounded-full bg-[#60A5FA]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-amber-500/20 blur-3xl"
        />

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close merchandise announcement"
          className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/85 hover:bg-white/20 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative z-10 p-6 sm:p-9 space-y-6">
          {/* Status badge */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 border border-red-400/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-red-200">
              <Flame className="h-3.5 w-3.5" /> Registrations Are Now Closed
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider border ${
                isShopOpen
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
              }`}
            >
              {isShopOpen ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Shop Open Now
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" /> Opens on Event Day
                </>
              )}
            </span>
          </div>

          {/* Headline */}
          <div className="space-y-2 max-w-xl">
            <h2
              id="shop-popup-title"
              className="text-4xl sm:text-6xl uppercase tracking-wide leading-[0.95] text-white"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Missed the Pass? Don&apos;t Miss the{' '}
              <span className="text-amber-400">AWS Merch Drop</span>.
            </h2>
            <p className="text-sm sm:text-base text-[#D8E3F2]/90 leading-relaxed">
              Limited-edition Varsity Jackets, extended AWS Desk Mats, Mouse Pads, Notepads, Totes
              &amp; Keychains — crafted strictly for Community Day Bhopal 2026.{' '}
              <strong className="text-white">Once sold out, never restocked.</strong>
            </p>
          </div>

          {/* Preview Strip */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {PREVIEW_ITEMS.map((item) => (
              <div
                key={item.id}
                className="group relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-2 backdrop-blur-sm"
              >
                <div
                  className="w-full overflow-hidden rounded-xl bg-black/20"
                  style={{ aspectRatio: `${item.width} / ${item.height}` }}
                >
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-1 px-0.5">
                  <span className="truncate text-[11px] font-bold text-white">{item.name}</span>
                  <span className="text-[11px] font-black text-amber-300 shrink-0">
                    ₹{item.priceInr}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToShop}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 px-7 py-3.5 text-sm font-black uppercase tracking-wider text-[#0F1B33] shadow-lg shadow-amber-500/25 transition"
            >
              <ShoppingBag className="h-4 w-4" />
              {isShopOpen ? 'Enter AWS Merch Shop' : 'Preview Limited Merch Drop'}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex items-center justify-center rounded-2xl border border-white/20 bg-white/5 hover:bg-white/10 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#D8E3F2] transition"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopPopup;
