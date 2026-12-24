import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Lock,
  LogOut,
  Minus,
  PartyPopper,
  Plus,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import DockNavbar from './DockNavbar';
import SiteFooter from './SiteFooter';
import { HoloCard } from './ui/holo-card';
import SealedPopupLetter from './ui/sealed-popup-letter';
import {
  COMBO_COMPONENT_IDS,
  MAX_TOTAL_ORDER_QTY,
  SHOP_ITEMS,
  calculateShopAvailability,
  calculateShopOrder,
  formatInr,
  getMaxAllowedQtyForItem,
  getShopItemById,
  type ShopAvailabilityMap,
  type ShopItem,
  type ShopItemAvailability,
} from '../shared/shopCatalog';
import {
  DEFAULT_PAYMENT_QR_URL,
  DEFAULT_PAYMENT_UPI_ID,
  type ShopOrderRecord,
  type SystemSettings,
} from '../shared/types';
import {
  apiClient,
  cleanAuthParamsFromUrl,
  consumePendingAuthError,
  consumePendingAuthReturn,
  extractAuthErrorFromLocation,
  formatAuthErrorMessage,
} from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import { getSupabaseClient } from '../lib/supabaseClient';
import { isVitBhopalEmail } from '../shared/validators';

const SHOP_CART_STORAGE_KEY = 'awssbg_shop_cart_v1';
const SHOP_REOPEN_CHECKOUT_KEY = 'awssbg_shop_reopen_checkout_v1';

function readSavedShopCart(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage?.getItem(SHOP_CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, number> = {};
    for (const [id, qty] of Object.entries(parsed)) {
      const n = Math.floor(Number(qty));
      if (getShopItemById(id) && Number.isFinite(n) && n > 0) {
        clean[id] = n;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function writeSavedShopCart(cart: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(cart).length === 0) {
      window.sessionStorage?.removeItem(SHOP_CART_STORAGE_KEY);
    } else {
      window.sessionStorage?.setItem(SHOP_CART_STORAGE_KEY, JSON.stringify(cart));
    }
  } catch {
    // ignore storage errors
  }
}

interface ShopPageProps {
  settings: SystemSettings;
  onNavigate: (page: string) => void;
}

interface ShopUser {
  email: string;
  name: string;
}

const MODAL_SNOW = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: ((i * 31 + 9) % 98) + 1,
  size: 2 + (i % 4) * 1.2,
  dur: 7 + (i % 5) * 2.1,
  delay: -((i * 1.6) % 10),
  drift: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 7),
  opacity: 0.28 + (i % 4) * 0.14,
}));

const OrderStatusMascot: React.FC<{ status: ShopOrderRecord['status'] }> = ({ status }) => {
  const palette =
    status === 'confirmed'
      ? { body: '#6EE7B7', cheek: '#10B981', stroke: '#065F46', sparkle: '#FBBF24' }
      : status === 'collected'
        ? { body: '#A5B4FC', cheek: '#6366F1', stroke: '#312E81', sparkle: '#FDE047' }
        : status === 'cancelled'
          ? { body: '#FCA5A5', cheek: '#EF4444', stroke: '#7F1D1D', sparkle: '#FDA4AF' }
          : { body: '#FDE68A', cheek: '#F59E0B', stroke: '#92400E', sparkle: '#60A5FA' };

  return (
    <div className="relative mx-auto flex h-32 w-48 items-center justify-center">
      <svg viewBox="0 0 200 130" className="h-full w-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]" aria-hidden="true">
        {/* Background flair varies sharply per payment status */}
        {(status === 'confirmed' || status === 'collected') && (
          <>
            <path d="M22 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill={palette.sparkle} opacity="0.95" />
            <path d="M174 26 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" fill={palette.sparkle} opacity="0.9" />
            <circle cx="46" cy="18" r="3.5" fill="#60A5FA" opacity="0.9" />
            <circle cx="152" cy="16" r="3" fill="#F472B6" opacity="0.9" />
            <rect x="34" y="96" width="8" height="4" rx="2" fill="#34D399" transform="rotate(-20 38 98)" />
            <rect x="158" y="94" width="8" height="4" rx="2" fill="#FBBF24" transform="rotate(24 162 96)" />
          </>
        )}

        {status === 'pending' && (
          <>
            {/* Floating waiting dots above the cloud */}
            <circle cx="84" cy="17" r="3.5" fill="#60A5FA" opacity="0.85" />
            <circle cx="100" cy="17" r="3.5" fill="#93C5FD" opacity="0.65" />
            <circle cx="116" cy="17" r="3.5" fill="#BAE6FD" opacity="0.45" />
            {/* Mini clock icon floating on the top right */}
            <circle cx="154" cy="34" r="11" fill="#0F1B33" stroke="#FBBF24" strokeWidth="2.5" />
            <path d="M154 28 v6 l4 3" fill="none" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {/* Cute puffy AWS cloud buddy */}
        <path
          d="M54 98h88c16 0 28-11 28-25 0-13-9-23-22-25-3-17-18-29-36-29-15 0-28 8-34 21-3-1-6-1-9-1-16 0-29 12-30 27-9 2-15 11-15 20 0 7 4 12 10 12h20z"
          fill={palette.body}
          stroke={palette.stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Cheeks */}
        <ellipse cx="70" cy="76" rx="7" ry="4.5" fill={palette.cheek} opacity="0.45" />
        <ellipse cx="126" cy="76" rx="7" ry="4.5" fill={palette.cheek} opacity="0.45" />

        {/* Eyes & expressions per status */}
        {status === 'confirmed' ? (
          <>
            <path d="M74 64 q7 -8 14 0" fill="none" stroke={palette.stroke} strokeWidth="4" strokeLinecap="round" />
            <path d="M108 64 q7 -8 14 0" fill="none" stroke={palette.stroke} strokeWidth="4" strokeLinecap="round" />
            <path d="M82 74 q16 17 32 0z" fill={palette.stroke} />
          </>
        ) : status === 'collected' ? (
          <>
            {/* Cool sunglasses for picked-up orders */}
            <rect x="68" y="54" width="26" height="16" rx="5" fill="#1E1B4B" stroke={palette.stroke} strokeWidth="2.5" />
            <rect x="104" y="54" width="26" height="16" rx="5" fill="#1E1B4B" stroke={palette.stroke} strokeWidth="2.5" />
            <path d="M94 60 h10" stroke="#1E1B4B" strokeWidth="3" />
            <path d="M73 59 l6 -3" stroke="#A5B4FC" strokeWidth="2" strokeLinecap="round" />
            <path d="M109 59 l6 -3" stroke="#A5B4FC" strokeWidth="2" strokeLinecap="round" />
            <path d="M84 78 q14 12 28 0" fill="none" stroke={palette.stroke} strokeWidth="3.8" strokeLinecap="round" />
          </>
        ) : status === 'cancelled' ? (
          <>
            <path d="M72 56 l12 6" stroke={palette.stroke} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M124 56 l-12 6" stroke={palette.stroke} strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="80" cy="66" r="4.5" fill={palette.stroke} />
            <circle cx="116" cy="66" r="4.5" fill={palette.stroke} />
            <path d="M84 82 q14 -8 28 0" fill="none" stroke={palette.stroke} strokeWidth="3.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Pending / not verified yet: curious eyes + magnifying glass inspecting receipt */}
            <circle cx="80" cy="64" r="4.5" fill={palette.stroke} />
            <circle cx="116" cy="64" r="4.5" fill={palette.stroke} />
            <circle cx="82" cy="62.5" r="1.5" fill="#FFFFFF" />
            <circle cx="118" cy="62.5" r="1.5" fill="#FFFFFF" />
            <path d="M90 77 q8 5 16 0" fill="none" stroke={palette.stroke} strokeWidth="3.4" strokeLinecap="round" />
            {/* Magnifying glass */}
            <circle cx="132" cy="84" r="12" fill="#E0F2FE" fillOpacity="0.85" stroke="#1E3A8A" strokeWidth="3.5" />
            <path d="M127 79 q4 -3 8 0" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <path d="M141 93 l12 12" stroke="#1E3A8A" strokeWidth="5" strokeLinecap="round" />
          </>
        )}

        {/* Small status badge on bottom-left */}
        {status === 'confirmed' && (
          <g transform="translate(148, 86)">
            <circle cx="0" cy="0" r="12" fill="#10B981" stroke="#064E3B" strokeWidth="2.5" />
            <path d="M-5 0 l3.5 3.5 7 -7" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {status === 'cancelled' && (
          <g transform="translate(148, 86)">
            <circle cx="0" cy="0" r="12" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.5" />
            <path d="M-4 -4 l8 8 M4 -4 l-8 8" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

const SoldOutOverlay: React.FC<{ size?: 'lg' | 'sm' }> = ({ size = 'sm' }) => (
  <div
    aria-label="Sold out"
    className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-xl sm:rounded-2xl bg-[#070D19]/65 backdrop-blur-[1.5px]"
  >
    <div
      className={`w-[116%] -rotate-6 border-y-2 border-red-300/90 bg-red-600/95 text-center font-black uppercase text-white shadow-[0_12px_32px_rgba(220,38,38,0.55)] ${
        size === 'lg'
          ? 'py-2 sm:py-2.5 text-sm sm:text-xl tracking-[0.26em]'
          : 'py-1 sm:py-1.5 text-[11px] sm:text-sm tracking-[0.22em]'
      }`}
    >
      Sold Out
    </div>
  </div>
);

const MerchCard: React.FC<{
  item: ShopItem;
  isShopOpen: boolean;
  qtyInBag: number;
  bagFull: boolean;
  justAdded: boolean;
  availability?: ShopItemAvailability;
  maxAllowedQty: number;
  onAdd: (id: string) => void;
}> = React.memo(({ item, isShopOpen, qtyInBag, bagFull, justAdded, availability, maxAllowedQty, onAdd }) => {
  const isCombo = Boolean(item.bundleItemIds?.length);
  const isSoldOut = Boolean(availability?.soldOut);
  const remaining = availability?.remaining ?? null;
  const limit = availability?.limit ?? null;
  const atItemMax = !isSoldOut && qtyInBag >= maxAllowedQty;
  const addDisabled = isSoldOut || atItemMax || bagFull;
  const stockBadgeCls =
    remaining !== null && remaining <= 3
      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
      : 'border-[#60A5FA]/40 bg-[#070D19]/80 text-[#93C5FD]';
  return (
    <article
      className={`relative rounded-2xl sm:rounded-3xl border bg-gradient-to-br p-2.5 sm:p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.85)] transition-all flex flex-col gap-2 sm:gap-3 ${
        isSoldOut
          ? isCombo
            ? 'col-span-2 lg:col-span-3 border-red-500/40 from-[#181322] via-[#0B0F1A] to-[#1A1320]'
            : 'border-red-500/35 from-[#14101C] via-[#090D16] to-[#15121F]'
          : isCombo
            ? 'col-span-2 lg:col-span-3 border-[#60A5FA]/60 hover:border-[#93C5FD] from-[#0E2042] via-[#091529] to-[#132B55]'
            : 'border-[#1E3357] hover:border-[#3B6FB6] from-[#0A1324] via-[#070D19] to-[#0D1E3A]'
      }`}
    >
      {isCombo ? (
        <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-4 sm:gap-6 items-center">
          <div className="relative overflow-hidden rounded-xl sm:rounded-2xl">
            {!isSoldOut && item.badge && (
              <span className="absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#070D19] shadow-lg">
                <Sparkles className="h-3 w-3" /> {item.badge}
              </span>
            )}
            {!isSoldOut && limit !== null && remaining !== null && (
              <span
                className={`absolute top-2.5 right-2.5 z-20 inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider backdrop-blur-sm ${stockBadgeCls}`}
              >
                {remaining} / {limit} left
              </span>
            )}
            {isSoldOut && <SoldOutOverlay size="lg" />}
            <HoloCard tilt={isSoldOut ? 0 : 10} foil={0} aspectRatio="4 / 3" className="w-full">
              <div
                className="size-full overflow-hidden rounded-xl sm:rounded-2xl border border-white/15"
                style={{ background: item.imgBg }}
              >
                <img
                  data-holo-window
                  src={item.image}
                  alt={item.alt}
                  draggable={false}
                  className={`size-full object-cover transition ${isSoldOut ? 'grayscale opacity-60' : ''}`}
                />
              </div>
            </HoloCard>
          </div>

          <div className="flex flex-col gap-3 px-1 sm:px-2">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#93C5FD]">
                {isSoldOut ? 'All Claimed · Limited Drop' : 'Complete Event-Day Bundle'}
              </span>
              <h2
                className="text-3xl sm:text-4xl lg:text-5xl uppercase tracking-wide text-white leading-none"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                {item.name}
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {item.bundleItemIds?.map((bid) => {
                const sub = getShopItemById(bid);
                if (!sub) return null;
                return (
                  <span
                    key={bid}
                    className="inline-flex items-center gap-1 rounded-full border border-[#60A5FA]/35 bg-[#070D19]/75 px-2.5 py-1 text-[11px] font-semibold text-[#E6EEF9]"
                  >
                    <Check className="h-3 w-3 text-emerald-400" />
                    {sub.name}
                  </span>
                );
              })}
            </div>

            <div className="flex items-baseline gap-2.5 pt-1">
              <span className="text-3xl sm:text-4xl font-black text-white">
                {formatInr(item.priceInr)}
              </span>
              {item.compareAtPriceInr && (
                <>
                  <span className="text-base sm:text-lg font-semibold text-[#8A9EBC] line-through">
                    {formatInr(item.compareAtPriceInr)}
                  </span>
                  <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] sm:text-xs font-black uppercase text-emerald-300">
                    Save {formatInr(item.compareAtPriceInr - item.priceInr)}
                  </span>
                </>
              )}
            </div>

            {isShopOpen && (
              <button
                type="button"
                disabled={addDisabled}
                onClick={() => onAdd(item.id)}
                className={`mt-1 inline-flex items-center justify-center gap-2 rounded-xl disabled:opacity-70 disabled:cursor-not-allowed px-5 py-3 text-xs font-black uppercase tracking-wider shadow-lg transition-[transform,background-color,color] duration-100 active:scale-[0.95] cursor-pointer w-full sm:w-auto sm:self-start ${
                  isSoldOut
                    ? 'bg-red-900/60 border border-red-400/40 text-red-200'
                    : justAdded
                      ? 'bg-emerald-400 text-[#070D19]'
                      : 'bg-[#60A5FA] hover:bg-[#93C5FD] text-[#070D19]'
                }`}
              >
                {isSoldOut ? (
                  'Sold Out'
                ) : justAdded ? (
                  <>
                    <Check className="h-4 w-4 stroke-[3]" /> Added! ({qtyInBag})
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    {atItemMax
                      ? `Limit Reached (${maxAllowedQty})`
                      : bagFull
                        ? `Bag Full (${MAX_TOTAL_ORDER_QTY})`
                        : qtyInBag > 0
                          ? `In Bag (${qtyInBag}) — Add Another`
                          : `Buy Combo · ${formatInr(item.priceInr)}`}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-xl sm:rounded-2xl">
            {!isSoldOut && limit !== null && remaining !== null && (
              <span
                className={`absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-20 inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider backdrop-blur-sm ${stockBadgeCls}`}
              >
                {remaining} left
              </span>
            )}
            {isSoldOut && <SoldOutOverlay size="sm" />}
            <HoloCard tilt={isSoldOut ? 0 : 10} foil={0} aspectRatio="4 / 3" className="w-full">
              <div
                className="size-full overflow-hidden rounded-xl sm:rounded-2xl border border-white/10"
                style={{ background: item.imgBg }}
              >
                <img
                  data-holo-window
                  src={item.image}
                  alt={item.alt}
                  draggable={false}
                  className={`size-full transition ${item.fit === 'contain' ? 'object-contain p-2 sm:p-3' : 'object-cover'} ${isSoldOut ? 'grayscale opacity-60' : ''}`}
                />
              </div>
            </HoloCard>
          </div>

          <div className="flex-1 flex flex-col items-center justify-between gap-1.5 px-0.5 sm:px-1 text-center">
            <h2 className="text-xs sm:text-base lg:text-lg font-black text-white tracking-wide line-clamp-2 leading-tight">
              {item.name}
            </h2>
            <p className={`text-sm sm:text-lg font-black ${isSoldOut ? 'text-red-300/80 line-through' : 'text-[#93C5FD]'}`}>
              {formatInr(item.priceInr)}
            </p>
          </div>

          {isShopOpen && (
            <button
              type="button"
              disabled={addDisabled}
              onClick={() => onAdd(item.id)}
              className={`w-full rounded-lg sm:rounded-xl py-2 sm:py-2.5 text-[10px] sm:text-xs font-black uppercase tracking-wider transition-[transform,background-color,color] duration-100 active:scale-[0.95] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer ${
                isSoldOut
                  ? 'bg-red-900/60 border border-red-400/40 text-red-200'
                  : justAdded
                    ? 'bg-emerald-400 text-[#070D19]'
                    : 'bg-[#1D3B6B] hover:bg-[#2B5797] text-white'
              }`}
            >
              {isSoldOut
                ? 'Sold Out'
                : justAdded
                  ? `Added ✓ (${qtyInBag})`
                  : atItemMax
                    ? `Max (${maxAllowedQty})`
                    : bagFull
                      ? `Bag Full (${MAX_TOTAL_ORDER_QTY})`
                      : qtyInBag > 0
                        ? `In Bag (${qtyInBag}) · +1`
                        : `Buy Now · ${formatInr(item.priceInr)}`}
            </button>
          )}
        </>
      )}
    </article>
  );
});

export const ShopPage: React.FC<ShopPageProps> = ({ settings, onNavigate }) => {
  const isShopOpen = Boolean(settings.isShopOpen);
  const qrUrl = settings.paymentQrUrl || DEFAULT_PAYMENT_QR_URL;
  const upiId = settings.paymentUpiId || DEFAULT_PAYMENT_UPI_ID;

  const [user, setUser] = useState<ShopUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authErr, setAuthErr] = useState<string | null>(null);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);

  /** Map of itemId -> quantity */
  const [cart, setCart] = useState<Record<string, number>>(() => readSavedShopCart());
  const cartRef = useRef<Record<string, number>>(cart);
  cartRef.current = cart;
  const uploadGenRef = useRef(0);
  const activeSessionLoadRef = useRef<Promise<void> | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const [invitationOpen, setInvitationOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [proofPublicId, setProofPublicId] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ShopOrderRecord | null>(null);
  const [myOrders, setMyOrders] = useState<ShopOrderRecord[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const addedTimerRef = useRef<number | null>(null);
  const [qrZoomOpen, setQrZoomOpen] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [availability, setAvailability] = useState<ShopAvailabilityMap>(() =>
    calculateShopAvailability([])
  );

  useEffect(() => {
    writeSavedShopCart(cart);
  }, [cart]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onPageShow = () => setGoogleSigningIn(false);
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const applyAvailability = useCallback((next: ShopAvailabilityMap) => {
    setAvailability(next);
    const prev = cartRef.current;
    let changed = false;
    const trimmed: Record<string, number> = {};
    const removedNames: string[] = [];
    const reducedNames: string[] = [];
    for (const [id, qty] of Object.entries(prev)) {
      if (qty <= 0) continue;
      const maxQty = getMaxAllowedQtyForItem(id, next);
      if (maxQty <= 0) {
        changed = true;
        removedNames.push(getShopItemById(id)?.name || id);
      } else if (qty > maxQty) {
        changed = true;
        trimmed[id] = maxQty;
        reducedNames.push(`${getShopItemById(id)?.name || id} (now ${maxQty})`);
      } else {
        trimmed[id] = qty;
      }
    }
    if (changed) {
      cartRef.current = trimmed;
      setCart(trimmed);
      const msgs: string[] = [];
      if (removedNames.length > 0) {
        msgs.push(`${removedNames.join(', ')} just sold out and was removed from your bag.`);
      }
      if (reducedNames.length > 0) {
        msgs.push(`Adjusted quantity due to remaining stock: ${reducedNames.join(', ')}.`);
      }
      const notice = msgs.join(' ');
      setFormErr(notice);
      setCartNotice(notice);
    }
  }, []);

  const refreshAvailability = useCallback(async () => {
    try {
      const fresh = await apiClient.getShopAvailability();
      applyAvailability(fresh);
    } catch {
      // Keep last known availability on transient network failures
    }
  }, [applyAvailability]);

  useEffect(() => {
    refreshAvailability();
  }, [refreshAvailability]);

  useEffect(() => {
    if (!isShopOpen) return undefined;
    const timer = window.setInterval(() => {
      refreshAvailability();
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [isShopOpen, refreshAvailability]);

  const orderCalc = useMemo(() => {
    const selections = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, quantity]) => ({ itemId, quantity }));
    return calculateShopOrder(selections);
  }, [cart]);

  // Suggest switching to the ₹379 combo when all 5 individual items are in the bag
  // and the combo itself still has available stock.
  const canUpgradeToCombo = useMemo(() => {
    const comboQty = cart['aws-builder-combo'] || 0;
    const maxComboQty = getMaxAllowedQtyForItem('aws-builder-combo', availability);
    return (
      comboQty < maxComboQty &&
      COMBO_COMPONENT_IDS.every((id) => (cart[id] || 0) >= 1)
    );
  }, [cart, availability]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (!invitationOpen) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (qrZoomOpen) setQrZoomOpen(false);
        else if (dropdownOpen) setDropdownOpen(false);
        else if (formOpen) setFormOpen(false);
        else setInvitationOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [invitationOpen, formOpen, dropdownOpen, qrZoomOpen]);

  const loadSessionAndOrders = useCallback(async () => {
    if (activeSessionLoadRef.current) return activeSessionLoadRef.current;

    const task = (async () => {
      if (!isShopOpen) {
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      try {
        const urlErr = extractAuthErrorFromLocation();
        const storedErr = consumePendingAuthError();
        if (urlErr || storedErr) {
          setAuthErr(urlErr || storedErr);
        }
        const pendingReturn = consumePendingAuthReturn();
        if (urlErr || pendingReturn?.path === '/shop') {
          cleanAuthParamsFromUrl('/shop');
        }

        const shouldReopenCheckout = (() => {
          try {
            if (window.sessionStorage?.getItem(SHOP_REOPEN_CHECKOUT_KEY) === '1') {
              window.sessionStorage?.removeItem(SHOP_REOPEN_CHECKOUT_KEY);
              return true;
            }
          } catch {
            // ignore
          }
          return false;
        })();

        const supabase = getSupabaseClient();
        if (!supabase) {
          const local = fallbackStore.getCurrentActor();
          if (local && isVitBhopalEmail(local.email)) {
            setUser({ email: local.email, name: local.name });
            setFullName((prev) => prev || local.name);
            setMyOrders(fallbackStore.listMyShopOrders(local.email));
            if (shouldReopenCheckout) {
              setFormOpen(true);
              setInvitationOpen(true);
            }
          } else {
            setUser(null);
            if (local) {
              setAuthErr(
                `Signed-in account (${local.email}) is not a @vitbhopal.ac.in email. Please sign in with your official VIT Bhopal account to place an order.`
              );
            }
          }
          return;
        }

        const { data } = await supabase.auth.getSession();
        const sUser = data.session?.user;
        if (!sUser?.email) {
          setUser(null);
          if (shouldReopenCheckout && (urlErr || storedErr)) {
            setFormOpen(true);
            setInvitationOpen(true);
          }
          return;
        }

        const email = sUser.email.toLowerCase();
        if (!isVitBhopalEmail(email)) {
          await supabase.auth.signOut().catch(() => {});
          setUser(null);
          setMyOrders([]);
          setAuthErr(
            `Signed-in account (${email}) is not a @vitbhopal.ac.in email. Only official @vitbhopal.ac.in student accounts can place merch orders — please click Continue with VIT Bhopal Google below.`
          );
          if (shouldReopenCheckout) {
            setFormOpen(true);
            setInvitationOpen(true);
          }
          return;
        }

        const displayName = String(
          sUser.user_metadata?.full_name || sUser.user_metadata?.name || email.split('@')[0]
        );
        if (!urlErr && !storedErr) setAuthErr(null);
        setUser({ email, name: displayName });
        setFullName((prev) => prev || displayName);
        if (shouldReopenCheckout) {
          setFormOpen(true);
          setInvitationOpen(true);
        }
        try {
          const orders = await apiClient.listMyShopOrders(email);
          setMyOrders(orders);
        } catch (ordErr: any) {
          setStatusNotice(ordErr?.message || 'Could not load your previous orders right now.');
        }
      } catch (err: any) {
        setUser(null);
        setAuthErr(formatAuthErrorMessage(err));
      } finally {
        setAuthLoading(false);
        activeSessionLoadRef.current = null;
      }
    })();

    activeSessionLoadRef.current = task;
    return task;
  }, [isShopOpen]);

  useEffect(() => {
    loadSessionAndOrders();
    const supabase = getSupabaseClient();
    if (!supabase || !isShopOpen) return undefined;
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'INITIAL_SESSION') return;
      loadSessionAndOrders();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [loadSessionAndOrders, isShopOpen]);

  const toggleItem = (id: string) => {
    setFormErr(null);
    setCartNotice(null);
    const prev = cartRef.current;
    if ((prev[id] || 0) > 0) {
      const next = { ...prev };
      delete next[id];
      cartRef.current = next;
      setCart(next);
      return;
    }
    const maxAllowed = getMaxAllowedQtyForItem(id, availability);
    if (maxAllowed <= 0) {
      const msg = `${getShopItemById(id)?.name || 'This item'} is sold out.`;
      setFormErr(msg);
      setCartNotice(msg);
      return;
    }
    const totalNow = Object.values(prev).reduce((sum, n) => sum + Math.max(0, n), 0);
    if (totalNow >= MAX_TOTAL_ORDER_QTY) {
      const msg = `Maximum ${MAX_TOTAL_ORDER_QTY} total items per order.`;
      setFormErr(msg);
      setCartNotice(msg);
      return;
    }
    const next = { ...prev, [id]: 1 };
    cartRef.current = next;
    setCart(next);
  };

  const removeItem = (id: string) => {
    setFormErr(null);
    setCartNotice(null);
    const prev = cartRef.current;
    if (!prev[id]) return;
    const next = { ...prev };
    delete next[id];
    cartRef.current = next;
    setCart(next);
  };

  const adjustQty = useCallback((id: string, delta: number) => {
    setFormErr(null);
    setCartNotice(null);
    const prev = cartRef.current;
    const current = prev[id] || 0;
    const nextQty = current + delta;
    if (nextQty <= 0) {
      const next = { ...prev };
      delete next[id];
      cartRef.current = next;
      setCart(next);
      return;
    }
    const maxAllowed = getMaxAllowedQtyForItem(id, availability);
    if (delta > 0) {
      if (maxAllowed <= 0) {
        const msg = `${getShopItemById(id)?.name || 'This item'} is sold out.`;
        setFormErr(msg);
        setCartNotice(msg);
        return;
      }
      if (nextQty > maxAllowed) {
        const itemName = getShopItemById(id)?.name || 'this item';
        const rem = availability[id]?.remaining;
        const msg =
          rem !== null && rem !== undefined
            ? `Only ${rem} ${itemName} remaining.`
            : `Maximum ${maxAllowed} per order for ${itemName}.`;
        setFormErr(msg);
        setCartNotice(msg);
        return;
      }
      const totalNow = Object.values(prev).reduce((sum, n) => sum + Math.max(0, n), 0);
      if (totalNow >= MAX_TOTAL_ORDER_QTY) {
        const msg = `Maximum ${MAX_TOTAL_ORDER_QTY} total items per order.`;
        setFormErr(msg);
        setCartNotice(msg);
        return;
      }
    }
    const next = { ...prev, [id]: Math.min(maxAllowed, nextQty) };
    cartRef.current = next;
    setCart(next);
  }, [availability]);

  const handleSwitchToCombo = () => {
    setFormErr(null);
    setCartNotice(null);
    const prev = cartRef.current;
    const comboQty = prev['aws-builder-combo'] || 0;
    const maxComboQty = getMaxAllowedQtyForItem('aws-builder-combo', availability);
    if (
      comboQty >= maxComboQty ||
      !COMBO_COMPONENT_IDS.every((id) => (prev[id] || 0) >= 1)
    ) {
      return;
    }
    const next = { ...prev };
    for (const id of COMBO_COMPONENT_IDS) {
      const left = (next[id] || 0) - 1;
      if (left <= 0) delete next[id];
      else next[id] = left;
    }
    next['aws-builder-combo'] = comboQty + 1;
    cartRef.current = next;
    setCart(next);
  };

  const handleRefreshOrderStatus = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) {
        setRefreshingStatus(true);
        setStatusNotice(null);
      }
      try {
        const freshOrders = await apiClient.listMyShopOrders(user.email);
        setMyOrders(freshOrders);
        setLastCheckedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        if (confirmedOrder) {
          const match = freshOrders.find(
            (o) => o.id === confirmedOrder.id || o.orderCode === confirmedOrder.orderCode
          );
          if (match) {
            const changed = match.status !== confirmedOrder.status;
            setConfirmedOrder(match);
            if (!silent) {
              setStatusNotice(
                changed
                  ? `Status updated to ${match.status.toUpperCase()}!`
                  : match.status === 'pending'
                    ? 'Still pending verification — hang tight!'
                    : `Status confirmed: ${match.status.toUpperCase()}`
              );
            }
          }
        }
      } catch {
        if (!silent) setStatusNotice('Could not refresh right now. Please try again.');
      } finally {
        if (!silent) setRefreshingStatus(false);
      }
    },
    [user, confirmedOrder]
  );

  // Auto-poll every 15s whenever the user has any pending order so statuses update in real time
  const hasPendingOrder = useMemo(
    () => Boolean(confirmedOrder?.status === 'pending' || myOrders.some((o) => o.status === 'pending')),
    [confirmedOrder, myOrders]
  );

  useEffect(() => {
    if (!user || !hasPendingOrder) return undefined;
    const timer = window.setInterval(() => {
      handleRefreshOrderStatus(true);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [user, hasPendingOrder, handleRefreshOrderStatus]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const handleBuyNow = useCallback((id: string) => {
    if (!isShopOpen) return;
    if (availability[id]?.soldOut) return;
    const current = cart[id] || 0;
    const maxAllowed = getMaxAllowedQtyForItem(id, availability);
    if (current >= maxAllowed) return;
    adjustQty(id, 1);
    setConfirmedOrder(null);
    setJustAddedId(id);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => setJustAddedId(null), 850);
  }, [isShopOpen, availability, cart, adjustQty]);

  const handleGoogleSignIn = async () => {
    if (googleSigningIn) return;
    setAuthErr(null);
    setGoogleSigningIn(true);
    try {
      if (apiClient.isLiveBackend()) {
        writeSavedShopCart(cartRef.current);
        try {
          window.sessionStorage?.setItem(SHOP_REOPEN_CHECKOUT_KEY, '1');
        } catch {
          // ignore
        }
        await apiClient.signInStudentWithGoogle('/shop', 'shop-letter-section');
      } else {
        const actor = fallbackStore.demoSignIn('student.member@vitbhopal.ac.in');
        setUser({ email: actor.email, name: actor.name });
        setFullName((prev) => prev || actor.name);
        setMyOrders(fallbackStore.listMyShopOrders(actor.email));
        setGoogleSigningIn(false);
      }
    } catch (err: any) {
      setGoogleSigningIn(false);
      try {
        window.sessionStorage?.removeItem(SHOP_REOPEN_CHECKOUT_KEY);
      } catch {
        // ignore
      }
      setAuthErr(formatAuthErrorMessage(err));
    }
  };

  const handleSignOut = async () => {
    await apiClient.signOut();
    setAuthErr(null);
    setUser(null);
    setMyOrders([]);
    setConfirmedOrder(null);
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const gen = ++uploadGenRef.current;
    setFormErr(null);
    setUploadingProof(true);
    try {
      const uploaded = await apiClient.uploadToCloudinary(file, 'aws-shop-payments');
      if (uploadGenRef.current !== gen) return;
      setProofUrl(uploaded.url);
      setProofPublicId(uploaded.publicId);
      setProofFileName(file.name);
    } catch (err: any) {
      if (uploadGenRef.current !== gen) return;
      setFormErr(err?.message || 'Screenshot upload failed. Please try again.');
    } finally {
      if (uploadGenRef.current === gen) {
        setUploadingProof(false);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveProof = () => {
    uploadGenRef.current += 1;
    setUploadingProof(false);
    setProofUrl('');
    setProofPublicId('');
    setProofFileName('');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    if (!isShopOpen) return;
    if (!user) {
      setFormErr('Please sign in with your @vitbhopal.ac.in Google account first.');
      return;
    }
    if (!isVitBhopalEmail(user.email)) {
      setFormErr('Only official @vitbhopal.ac.in student emails can place orders.');
      return;
    }
    if (orderCalc.lines.length === 0) {
      setFormErr('Please select at least one item from the dropdown.');
      return;
    }
    const cleanName = fullName.trim();
    if (cleanName.length < 2 || cleanName.length > 100) {
      setFormErr('Please enter your full name (2-100 characters).');
      return;
    }
    const cleanReg = regNumber.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,20}$/.test(cleanReg)) {
      setFormErr('Please enter a valid registration number (6-20 letters/digits, e.g., 24BCE10303).');
      return;
    }
    if (!proofUrl) {
      setFormErr('Please upload your payment screenshot.');
      return;
    }
    const cleanUtr = transactionRef.trim().toUpperCase();
    if (cleanUtr.replace(/\s+/g, '').length < 6) {
      setFormErr('Please enter your valid UPI Transaction ID / UTR.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await apiClient.createShopOrder({
        fullName: cleanName,
        email: user.email,
        regNumber: cleanReg,
        items: orderCalc.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
        itemIds: orderCalc.lines.map((l) => l.itemId),
        itemNames: orderCalc.lines.map((l) => l.itemName),
        transactionRef: cleanUtr,
        paymentProofUrl: proofUrl,
        paymentProofPublicId: proofPublicId,
      });
      setConfirmedOrder(order);
      setMyOrders((prev) => [order, ...prev]);
      cartRef.current = {};
      setCart({});
      writeSavedShopCart({});
      setCartNotice(null);
      setTransactionRef('');
      handleRemoveProof();
      refreshAvailability();
    } catch (err: any) {
      const msg = String(err?.message || 'Could not submit order.');
      setFormErr(msg);
      if (msg.includes('SOLD_OUT:') || msg.includes('STOCK_LIMIT:')) {
        refreshAvailability();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#070D19] text-[#F8FAFD] flex flex-col">
      <style>{`
        @keyframes shopSnowFall {
          0% { transform: translate3d(0, -10px, 0); opacity: 0; }
          12% { opacity: var(--op); }
          85% { opacity: var(--op); }
          100% { transform: translate3d(var(--drift), 100vh, 0); opacity: 0; }
        }
        @keyframes shopRiseFromBottom {
          0% { transform: translate3d(0, 100%, 0); opacity: 0.2; }
          100% { transform: translate3d(0, 0, 0); opacity: 1; }
        }
        .shop-rise-sheet {
          animation: shopRiseFromBottom 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .shop-snow-dot { animation: none !important; }
          .shop-rise-sheet { animation: none !important; }
        }
      `}</style>
      <DockNavbar onNavigate={onNavigate} currentPage="shop" />

      <main className="flex-1 pt-28 pb-20 px-4 sm:px-8 max-w-6xl mx-auto w-full space-y-12">
        {/* Clean Header */}
        <section className="space-y-4 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-[#D8E3F2] hover:bg-white/10 transition"
            >
              <ArrowLeft className="h-3 w-3" /> Home
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider border ${
                isShopOpen
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
              }`}
            >
              {isShopOpen ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Shop Live
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" /> Opens on Event Day
                </>
              )}
            </span>
            {isShopOpen && user && myOrders.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById('my-orders-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#60A5FA]/45 bg-[#1D3B6B]/60 hover:bg-[#2B5797] px-3.5 py-1 text-[11px] font-bold text-[#E6EEF9] transition cursor-pointer"
              >
                <ShoppingBag className="h-3 w-3 text-[#93C5FD]" /> My Orders ({myOrders.length})
              </button>
            )}
          </div>

          <h1
            className="text-5xl sm:text-7xl uppercase tracking-wide leading-[0.95] text-white"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            Shop Our <span className="text-[#60A5FA]">Merch</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#9FB2CC] max-w-xl mx-auto">
            Grab individual AWS Student Builder Group goodies or save ₹16 with the complete
            Builder Combo bundle.
          </p>
        </section>

        {/* Notice banner when stock changes or item limits are hit outside the modal */}
        {cartNotice && !invitationOpen && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/45 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-100">
            <span>{cartNotice}</span>
            <button
              type="button"
              onClick={() => setCartNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 text-amber-200 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Merch Grid (Featured Combo spans full row, individual items 2-up mobile / 3-up desktop) */}
        <section className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {SHOP_ITEMS.map((item) => (
            <MerchCard
              key={item.id}
              item={item}
              isShopOpen={isShopOpen}
              qtyInBag={cart[item.id] || 0}
              bagFull={orderCalc.totalQuantity >= MAX_TOTAL_ORDER_QTY}
              justAdded={justAddedId === item.id}
              availability={availability[item.id]}
              maxAllowedQty={getMaxAllowedQtyForItem(item.id, availability)}
              onAdd={handleBuyNow}
            />
          ))}
        </section>

        {/* Dedicated My Orders section directly on /shop so buyers never have to reopen the form */}
        {isShopOpen && (
          <section
            id="my-orders-section"
            className="scroll-mt-24 rounded-3xl border border-[#1E3357] bg-gradient-to-br from-[#0A1324] via-[#070D19] to-[#0D1E3A] p-4 sm:p-6 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2
                  className="text-2xl sm:text-3xl uppercase tracking-wide text-white leading-none"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  Your <span className="text-[#60A5FA]">Orders</span>
                  {myOrders.length > 0 ? ` (${myOrders.length})` : ''}
                </h2>
                <p className="text-[11px] text-[#9FB2CC]">
                  {user
                    ? hasPendingOrder
                      ? 'Auto-checking payment status every 15s.'
                      : 'Track your bought items and payment status anytime.'
                    : 'Sign in with Google to view your placed orders and payment status.'}
                  {lastCheckedAt && user ? ` · Last checked ${lastCheckedAt}` : ''}
                </p>
              </div>
              {user ? (
                <button
                  type="button"
                  disabled={refreshingStatus}
                  onClick={() => handleRefreshOrderStatus(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D3B6B] hover:bg-[#2B5797] disabled:opacity-60 px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-white transition-[transform,background-color] duration-100 active:scale-[0.96] cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshingStatus ? 'animate-spin' : ''}`} />
                  {refreshingStatus ? 'Checking...' : 'Refresh Status'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] px-4 py-2 text-[11px] font-black uppercase tracking-wider text-[#070D19] transition-[transform,background-color] duration-100 active:scale-[0.96] cursor-pointer"
                >
                  Sign In to Track Orders
                </button>
              )}
            </div>

            {user && myOrders.length === 0 && (
              <p className="rounded-2xl border border-white/10 bg-[#070D19]/70 px-4 py-5 text-center text-xs text-[#9FB2CC]">
                No orders yet for <strong className="text-white">{user.email}</strong>. Pick any merch item above to get started!
              </p>
            )}

            {user && myOrders.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myOrders.map((o) => {
                  const orderEntries =
                    o.items && o.items.length > 0
                      ? o.items
                      : (o.itemId || '')
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((id) => {
                            const found = getShopItemById(id);
                            return {
                              itemId: id,
                              itemName: found?.name || id,
                              quantity: 1,
                              unitPriceInr: found?.priceInr || 0,
                              lineTotalInr: found?.priceInr || 0,
                            };
                          });
                  const badgeStyle =
                    o.status === 'confirmed'
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : o.status === 'collected'
                        ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-300'
                        : o.status === 'cancelled'
                          ? 'bg-red-500/20 border-red-400/40 text-red-300'
                          : 'bg-amber-500/20 border-amber-400/40 text-amber-300';
                  const badgeLabel =
                    o.status === 'confirmed'
                      ? 'Payment Verified'
                      : o.status === 'collected'
                        ? 'Collected'
                        : o.status === 'cancelled'
                          ? 'Cancelled'
                          : 'Verifying Payment';
                  return (
                    <article
                      key={o.id}
                      className="rounded-2xl border border-[#2B5797]/40 bg-[#070D19] p-3.5 space-y-3 flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(o.orderCode)}
                            className="inline-flex items-center gap-1 font-mono text-xs font-black text-[#60A5FA] hover:underline cursor-pointer"
                          >
                            {o.orderCode}
                            <Copy className="h-3 w-3" />
                          </button>
                          <p className="text-[10px] text-[#8A9EBC]">
                            UTR: <span className="font-mono text-[#CBD5E1]">{o.transactionRef || '—'}</span>
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase ${badgeStyle}`}
                        >
                          {o.status === 'pending' && <Clock className="h-3 w-3 animate-pulse" />}
                          {o.status === 'confirmed' && <CheckCircle2 className="h-3 w-3" />}
                          {o.status === 'collected' && <Sparkles className="h-3 w-3" />}
                          {o.status === 'cancelled' && <XCircle className="h-3 w-3" />}
                          {badgeLabel}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {orderEntries.map((entry) => {
                          const cat = getShopItemById(entry.itemId);
                          return (
                            <div
                              key={`${o.id}-${entry.itemId}-${entry.quantity}`}
                              className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0F1B33] p-1.5 pr-2.5"
                            >
                              {cat ? (
                                <div
                                  className="h-10 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10"
                                  style={{ background: cat.imgBg }}
                                >
                                  <img
                                    src={cat.image}
                                    alt={cat.alt}
                                    className={`size-full ${cat.fit === 'contain' ? 'object-contain p-0.5' : 'object-cover'}`}
                                  />
                                </div>
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1D3B6B] text-white">
                                  <ShoppingBag className="h-4 w-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-white leading-tight truncate max-w-[130px]">
                                  {entry.itemName}
                                </p>
                                <p className="text-[10px] font-mono text-[#93C5FD]">
                                  ×{entry.quantity}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                        <span className="font-mono text-sm font-black text-emerald-300">
                          {o.totalInr > 0 ? formatInr(o.totalInr) : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmedOrder(o);
                            setStatusNotice(null);
                            setFormOpen(true);
                            setInvitationOpen(true);
                          }}
                          className="rounded-lg bg-[#1D3B6B] hover:bg-[#2B5797] px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white transition-[transform,background-color] duration-100 active:scale-[0.95] cursor-pointer"
                        >
                          Track Live →
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Invitation Card */}
        <section id="shop-letter-section" className="scroll-mt-24 flex justify-center pt-2">
          <button
            type="button"
            onClick={() => {
              setFormOpen(false);
              setInvitationOpen(true);
            }}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty('--shine-x', `${((e.clientX - r.left) / r.width) * 100}%`);
              e.currentTarget.style.setProperty('--shine-y', `${((e.clientY - r.top) / r.height) * 100}%`);
            }}
            onPointerLeave={(e) => {
              e.currentTarget.style.removeProperty('--shine-x');
              e.currentTarget.style.removeProperty('--shine-y');
            }}
            className="group relative flex w-full max-w-md aspect-[16/10] flex-col justify-between overflow-hidden rounded-3xl border border-white/50 bg-[linear-gradient(145deg,#EEE6FA_0%,#DCCEF2_46%,#C7B5E6_100%)] p-6 sm:p-8 text-left text-[#1B2C4E] shadow-[0_20px_42px_-16px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-1px_0_rgba(27,44,78,0.16)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_28px_52px_-16px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(27,44,78,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(122deg,rgba(255,255,255,0)_18%,rgba(255,255,255,0.34)_39%,rgba(255,255,255,0.08)_49%,rgba(255,255,255,0)_64%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(280px circle at var(--shine-x, 50%) var(--shine-y, 20%), rgba(255,255,255,0.34), rgba(255,255,255,0) 68%)',
              }}
            />
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute -bottom-10 -right-10 h-52 w-52 sm:h-64 sm:w-64 rounded-full object-contain opacity-[0.14] blur-[2px] transition-transform duration-500 ease-out group-hover:scale-105"
            />

            <div className="relative z-10 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/70 bg-white/60 backdrop-blur-md shadow-[0_2px_8px_rgba(27,44,78,0.08)]">
              <img
                src="/favicon.png"
                alt="AWS SBG Logo"
                draggable={false}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-contain"
              />
            </div>

            <div className="relative z-10 min-w-0 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2B5797]">
                SHOP OUR MERCHANDISE
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-[#1B2C4E]">
                Open Your Merch Invitation
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-[#1B2C4E]/75">
                {isShopOpen
                  ? orderCalc.totalQuantity > 0
                    ? `${orderCalc.totalQuantity} item${orderCalc.totalQuantity > 1 ? 's' : ''} · ${formatInr(orderCalc.totalInr)} • Tap to checkout`
                    : 'Tap to open & shop our merch'
                  : 'Tap to open & preview • Opens on Event Day'}
              </p>
            </div>
          </button>
        </section>
      </main>

      {/* Fullscreen Popup hosting Sealed Letter & Order Form */}
      {invitationOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AWS Merch Invitation and Order Form"
          data-lenis-prevent
          className="shop-rise-sheet fixed inset-0 z-[95] flex flex-col bg-[#050A14] overflow-hidden overscroll-contain"
        >
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
            {MODAL_SNOW.map((f) => (
              <span
                key={f.id}
                className="shop-snow-dot absolute -top-3 rounded-full bg-white"
                style={{
                  left: `${f.left}%`,
                  width: `${f.size}px`,
                  height: `${f.size}px`,
                  animation: `shopSnowFall ${f.dur}s linear ${f.delay}s infinite`,
                  ['--drift' as string]: `${f.drift}px`,
                  ['--op' as string]: f.opacity,
                }}
              />
            ))}
          </div>

          <div className="fixed top-4 right-4 z-[100] flex items-center gap-2">
            {isShopOpen && formOpen && (
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#0F1B33]/85 backdrop-blur-md px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#2B5797] transition"
              >
                ← Back to Invitation
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setInvitationOpen(false);
              }}
              aria-label="Close invitation"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0F1B33]/85 backdrop-blur-md text-white hover:bg-red-600 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {!isShopOpen || !formOpen ? (
            <div className="relative z-10 flex-1 w-full h-[100dvh]">
              <SealedPopupLetter
                height="100dvh"
                autoOpen
                fullscreen
                name="AWS SBG Shop"
                issue="Event Day · 24 Dec 2026"
                eyebrow={isShopOpen ? 'Christmas Drop' : 'Christmas Drop · Preview'}
                headline="Shop Our Merch"
                body={
                  isShopOpen
                    ? 'Open the order form inside to pick one or multiple items and see your total instantly.'
                    : 'Merch orders open on Event Day — stay tuned!'
                }
              >
                {isShopOpen ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedOrder(null);
                        setFormOpen(true);
                      }}
                      className="rounded-xl bg-[#1B2C4E] hover:bg-[#2B5797] px-6 py-3 text-xs font-black uppercase tracking-wider text-white shadow-xl transition"
                    >
                      Open Order Form →
                    </button>
                    {orderCalc.totalQuantity > 0 && (
                      <p className="mt-2 text-[11px] font-bold text-[#2B5797]">
                        {orderCalc.totalQuantity} item{orderCalc.totalQuantity > 1 ? 's' : ''} ready in bag · {formatInr(orderCalc.totalInr)}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <div className="inline-flex items-center gap-2 rounded-xl border border-[#1B2C4E]/15 bg-[#1B2C4E] px-5 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg">
                      <Lock className="h-3.5 w-3.5 text-[#93C5FD]" />
                      Registration Not Opened Yet
                    </div>
                    <p className="mt-2 text-[11px] font-semibold text-[#1B2C4E]/75">
                      See you on Event Day — 24 Dec 2026
                    </p>
                  </>
                )}
              </SealedPopupLetter>
            </div>
          ) : (
            <div
              data-lenis-prevent
              className="relative z-10 flex-1 overflow-y-auto overscroll-contain flex items-center justify-center p-4 sm:p-6 pt-16 sm:pt-8"
            >
              <div className="w-full max-w-4xl rounded-3xl border border-[#2B5797]/55 bg-[#0F1B33]/95 backdrop-blur-md text-[#F8FAFD] p-4 sm:p-6 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)] space-y-4 my-auto">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3
                    id="shop-form-modal-title"
                    className="text-2xl sm:text-3xl uppercase tracking-wider text-white leading-none"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    Shop Our Merch
                  </h3>
                  {!confirmedOrder && orderCalc.totalInr > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-black text-emerald-300">
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Total: {formatInr(orderCalc.totalInr)}
                    </span>
                  )}
                </div>

                {confirmedOrder ? (() => {
                  const status = confirmedOrder.status;
                  const purchasedEntries =
                    confirmedOrder.items && confirmedOrder.items.length > 0
                      ? confirmedOrder.items
                      : confirmedOrder.itemId
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((id) => {
                            const found = getShopItemById(id);
                            return {
                              itemId: id,
                              itemName: found?.name || id,
                              quantity: 1,
                              unitPriceInr: found?.priceInr || 0,
                              lineTotalInr: found?.priceInr || 0,
                            };
                          });
                  const statusMeta =
                    status === 'confirmed'
                      ? {
                          badge: 'Payment Verified',
                          headline: 'Woohoo! You’re All Set!',
                          sub: 'Your payment has been verified. Show your order code at the merch desk on Event Day!',
                          badgeCls: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300',
                        }
                      : status === 'collected'
                        ? {
                            badge: 'Order Collected',
                            headline: 'Enjoy Your AWS Merch!',
                            sub: 'Thanks for supporting AWS Student Builder Group VIT Bhopal.',
                            badgeCls: 'bg-indigo-500/20 border-indigo-400/40 text-indigo-300',
                          }
                        : status === 'cancelled'
                          ? {
                              badge: 'Order Cancelled',
                              headline: 'Order Needs Attention',
                              sub: 'This order was cancelled. Please contact the organizing team at the event desk.',
                              badgeCls: 'bg-red-500/20 border-red-400/40 text-red-300',
                            }
                          : {
                              badge: 'Verifying Payment',
                              headline: 'Order Received! Hang Tight',
                              sub: 'We’ve got your payment screenshot & UTR. Our team verifies orders quickly — status refreshes automatically every 15s.',
                              badgeCls: 'bg-amber-500/20 border-amber-400/40 text-amber-300',
                            };
                  const step2Done = status === 'confirmed' || status === 'collected';
                  const step3Done = status === 'collected';
                  return (
                    <div className="space-y-4 text-center max-w-xl mx-auto">
                      <OrderStatusMascot status={status} />

                      <div className="space-y-1.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-black uppercase tracking-wider ${statusMeta.badgeCls}`}>
                          {status === 'confirmed' && <PartyPopper className="h-3.5 w-3.5" />}
                          {status === 'collected' && <Sparkles className="h-3.5 w-3.5" />}
                          {status === 'pending' && <Clock className="h-3.5 w-3.5 animate-pulse" />}
                          {status === 'cancelled' && <XCircle className="h-3.5 w-3.5" />}
                          {statusMeta.badge}
                        </span>
                        <h4
                          className="text-3xl sm:text-4xl uppercase tracking-wide text-white leading-none"
                          style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                        >
                          {statusMeta.headline}
                        </h4>
                        <p className="text-xs text-[#9FB2CC] max-w-md mx-auto">
                          {statusMeta.sub}
                        </p>
                      </div>

                      {/* Purchased item thumbnails so buyers immediately see what they got */}
                      {purchasedEntries.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                          {purchasedEntries.map((entry) => {
                            const catalogItem = getShopItemById(entry.itemId);
                            return (
                              <div
                                key={`${entry.itemId}-${entry.quantity}`}
                                className="flex items-center gap-2.5 rounded-2xl border border-[#2B5797]/45 bg-[#070D19] p-2 pr-3 text-left"
                              >
                                {catalogItem ? (
                                  <div
                                    className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10"
                                    style={{ background: catalogItem.imgBg }}
                                  >
                                    <img
                                      src={catalogItem.image}
                                      alt={catalogItem.alt}
                                      className={`size-full ${catalogItem.fit === 'contain' ? 'object-contain p-1' : 'object-cover'}`}
                                    />
                                    {entry.quantity > 1 && (
                                      <span className="absolute bottom-0.5 right-0.5 rounded-md bg-[#60A5FA] px-1.5 py-0.2 text-[9px] font-black text-[#070D19]">
                                        ×{entry.quantity}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#1D3B6B] text-white">
                                    <ShoppingBag className="h-5 w-5" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white leading-tight truncate max-w-[140px]">
                                    {entry.itemName}
                                  </p>
                                  <p className="text-[10px] font-mono text-[#93C5FD]">
                                    Qty {entry.quantity}
                                    {entry.lineTotalInr > 0 ? ` · ${formatInr(entry.lineTotalInr)}` : ''}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Live 3-Step Payment Tracker */}
                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#070D19] p-3 text-[10px] font-bold">
                        <div className="flex flex-col items-center gap-1 text-emerald-300">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-400/50">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                          Order Placed
                        </div>
                        <div className={`flex flex-col items-center gap-1 ${step2Done ? 'text-emerald-300' : status === 'cancelled' ? 'text-red-300' : 'text-amber-300'}`}>
                          <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${step2Done ? 'bg-emerald-500/20 border-emerald-400/50' : status === 'cancelled' ? 'bg-red-500/20 border-red-400/50' : 'bg-amber-500/20 border-amber-400/50 animate-pulse'}`}>
                            {step2Done ? <Check className="h-3.5 w-3.5" /> : status === 'cancelled' ? <X className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          </span>
                          Payment {step2Done ? 'Verified' : status === 'cancelled' ? 'Cancelled' : 'Pending'}
                        </div>
                        <div className={`flex flex-col items-center gap-1 ${step3Done ? 'text-indigo-300' : 'text-[#8A9EBC]'}`}>
                          <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${step3Done ? 'bg-indigo-500/20 border-indigo-400/50' : 'bg-white/5 border-white/15'}`}>
                            {step3Done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
                          </span>
                          {step3Done ? 'Picked Up' : 'Event Pickup'}
                        </div>
                      </div>

                      {/* Compact Receipt Details */}
                      <div className="rounded-2xl bg-[#070D19] border border-white/10 p-4 text-xs text-left space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[#8A9EBC]">Order Code</span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(confirmedOrder.orderCode)}
                            className="inline-flex items-center gap-1 font-mono font-black text-[#60A5FA] hover:underline"
                          >
                            {confirmedOrder.orderCode}
                            <Copy className="h-3 w-3" />
                            {copiedCode ? 'Copied!' : ''}
                          </button>
                        </div>
                        {confirmedOrder.totalInr > 0 && (
                          <div className="flex justify-between gap-4">
                            <span className="text-[#8A9EBC] shrink-0">Total Paid</span>
                            <strong className="font-mono text-emerald-300 text-sm">
                              {formatInr(confirmedOrder.totalInr)}
                            </strong>
                          </div>
                        )}
                        <div className="flex items-start justify-between gap-4">
                          <span className="text-[#8A9EBC] shrink-0">Student</span>
                          <strong className="text-white text-right break-words">
                            {confirmedOrder.fullName
                              .toUpperCase()
                              .includes(confirmedOrder.regNumber.toUpperCase())
                              ? confirmedOrder.fullName
                              : `${confirmedOrder.fullName} (${confirmedOrder.regNumber})`}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[#8A9EBC] shrink-0">UTR</span>
                          <strong className="font-mono text-white text-right break-all">
                            {confirmedOrder.transactionRef}
                          </strong>
                        </div>
                      </div>

                      {/* Live Refresh Controls */}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          type="button"
                          disabled={refreshingStatus}
                          onClick={() => handleRefreshOrderStatus(false)}
                          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] disabled:opacity-60 py-2.5 px-4 text-xs font-black uppercase tracking-wider text-[#070D19] transition-[transform,background-color] duration-100 active:scale-[0.97]"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${refreshingStatus ? 'animate-spin' : ''}`} />
                          {refreshingStatus ? 'Checking...' : 'Refresh Status'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmedOrder(null);
                            setStatusNotice(null);
                          }}
                          className="flex-1 rounded-xl bg-[#1D3B6B] hover:bg-[#2B5797] py-2.5 px-4 text-xs font-black uppercase tracking-wider text-white transition-[transform,background-color] duration-100 active:scale-[0.97]"
                        >
                          Place Another Order
                        </button>
                      </div>

                      {(statusNotice || lastCheckedAt) && (
                        <p className="text-[11px] font-semibold text-[#93C5FD]">
                          {statusNotice || `Last checked at ${lastCheckedAt}`}
                          {status === 'pending' && ' · Auto-checking every 15s'}
                        </p>
                      )}
                    </div>
                  );
                })() : (
                  <div className="space-y-4">
                    {authErr && (
                      <p className="rounded-xl bg-red-500/15 border border-red-400/35 p-3 text-xs text-red-200">
                        {authErr}
                      </p>
                    )}

                    {authLoading ? (
                      <p className="text-xs text-[#60A5FA] font-semibold">Checking Google session...</p>
                    ) : !user ? (
                      <div className="rounded-2xl bg-[#070D19] border border-white/10 p-6 text-center space-y-4">
                        <p className="text-xs text-[#D8E3F2]">
                          Sign in with your official <strong>@vitbhopal.ac.in</strong> Google account to shop our merch.
                        </p>
                        <button
                          type="button"
                          disabled={googleSigningIn}
                          onClick={handleGoogleSignIn}
                          className="w-full rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] disabled:opacity-60 py-3 text-xs font-black uppercase tracking-wider text-[#070D19] transition"
                        >
                          {googleSigningIn ? 'Redirecting to Google...' : 'Continue with VIT Bhopal Google'}
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitOrder} className="space-y-4">
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-1.5 text-xs">
                          <span className="truncate font-semibold text-emerald-200">{user.email}</span>
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="inline-flex items-center gap-1 shrink-0 font-bold text-red-300 hover:underline"
                          >
                            <LogOut className="h-3 w-3" /> Sign Out
                          </button>
                        </div>

                        {formErr && (
                          <p className="rounded-xl bg-red-500/15 border border-red-400/35 p-2.5 text-xs text-red-200">
                            {formErr}
                          </p>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                          {/* Left Column: Details, Multi-Item Picker & Live Itemized Total */}
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-[#D8E3F2]">
                                  Full Name *
                                </label>
                                <input
                                  required
                                  maxLength={100}
                                  value={fullName}
                                  onChange={(e) => setFullName(e.target.value)}
                                  placeholder="Your full name"
                                  className="w-full rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3 py-2 text-xs text-white placeholder-[#8A9EBC] focus:border-[#60A5FA] focus:outline-none"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase text-[#D8E3F2]">
                                  Registration Number *
                                </label>
                                <input
                                  required
                                  maxLength={20}
                                  value={regNumber}
                                  onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                                  placeholder="e.g., 24BCE10303"
                                  className="w-full rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3 py-2 text-xs font-mono uppercase text-white placeholder-[#8A9EBC] focus:border-[#60A5FA] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase text-[#D8E3F2]">
                                Email (Google Verified)
                              </label>
                              <input
                                readOnly
                                value={user.email}
                                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-[#94A3B8]"
                              />
                            </div>

                            {/* Multi-Select Items Dropdown */}
                            <div className="space-y-1.5 relative" ref={dropdownRef}>
                              <label className="text-[10px] font-bold uppercase text-[#D8E3F2] block">
                                Choose Items (Multiple Allowed) *
                              </label>
                              <button
                                type="button"
                                onClick={() => setDropdownOpen((v) => !v)}
                                className="w-full flex items-center justify-between gap-2 rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3 py-2.5 text-xs font-semibold text-white hover:border-[#60A5FA] transition"
                              >
                                <span className="truncate">
                                  {orderCalc.totalQuantity === 0
                                    ? 'Select one or more items...'
                                    : `${orderCalc.totalQuantity} item${orderCalc.totalQuantity > 1 ? 's' : ''} selected · ${formatInr(orderCalc.totalInr)}`}
                                </span>
                                <ChevronDown
                                  className={`h-4 w-4 text-[#60A5FA] shrink-0 transition-transform ${
                                    dropdownOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              {dropdownOpen && (
                                <div
                                  data-lenis-prevent
                                  className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-[#2B5797]/60 bg-[#0A1324] shadow-2xl divide-y divide-white/5"
                                >
                                  {SHOP_ITEMS.map((item) => {
                                    const checked = (cart[item.id] || 0) > 0;
                                    const avail = availability[item.id];
                                    const isSoldOut = Boolean(avail?.soldOut);
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        disabled={isSoldOut && !checked}
                                        onClick={() => toggleItem(item.id)}
                                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-left text-xs transition ${
                                          isSoldOut && !checked
                                            ? 'opacity-55 cursor-not-allowed bg-red-950/20 text-[#9FB2CC]'
                                            : checked
                                              ? 'bg-[#2B5797]/35 text-white font-bold'
                                              : 'text-[#D8E3F2] hover:bg-white/5'
                                        }`}
                                      >
                                        <span className="flex items-center gap-2.5 min-w-0">
                                          <span
                                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                              checked
                                                ? 'border-[#60A5FA] bg-[#60A5FA] text-[#070D19]'
                                                : 'border-white/30 bg-transparent'
                                            }`}
                                          >
                                            {checked && <Check className="h-3 w-3 stroke-[3]" />}
                                          </span>
                                          <span className={`truncate ${isSoldOut ? 'line-through' : ''}`}>
                                            {item.name}
                                          </span>
                                        </span>
                                        {isSoldOut ? (
                                          <span className="shrink-0 rounded bg-red-600/90 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                                            Sold Out
                                          </span>
                                        ) : (
                                          <span className="shrink-0 flex items-center gap-2">
                                            {avail?.limit !== null && avail?.remaining !== null && (
                                              <span className="text-[10px] font-bold text-amber-300">
                                                {avail.remaining} left
                                              </span>
                                            )}
                                            <span className="font-mono font-bold text-[#93C5FD]">
                                              {formatInr(item.priceInr)}
                                            </span>
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* Smart Combo Savings Tip */}
                            {canUpgradeToCombo && (
                              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-[11px] text-amber-100">
                                <span>
                                  Save <strong>₹16</strong> by switching those 5 items to the{' '}
                                  <strong>Builder Combo ({formatInr(379)})</strong>!
                                </span>
                                <button
                                  type="button"
                                  onClick={handleSwitchToCombo}
                                  className="shrink-0 rounded-lg bg-amber-400 hover:bg-amber-300 px-2.5 py-1 text-[10px] font-black uppercase text-[#070D19] transition"
                                >
                                  Switch
                                </button>
                              </div>
                            )}

                            {/* Itemized Cart Breakdown with Quantity Steppers */}
                            {orderCalc.lines.length > 0 && (
                              <div className="rounded-2xl border border-[#2B5797]/40 bg-[#070D19] p-3 space-y-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A9EBC]">
                                  Order Summary
                                </p>
                                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                                  {orderCalc.lines.map((line) => (
                                    <div
                                      key={line.itemId}
                                      className="flex items-center justify-between gap-2 text-xs"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-white truncate">
                                          {line.itemName}
                                        </p>
                                        <p className="text-[10px] text-[#8A9EBC] font-mono">
                                          {formatInr(line.unitPriceInr)} each
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => adjustQty(line.itemId, -1)}
                                          aria-label={`Decrease quantity of ${line.itemName}`}
                                          className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0F1B33] hover:bg-[#2B5797] text-white"
                                        >
                                          <Minus className="h-3 w-3" />
                                        </button>
                                        <span className="w-5 text-center font-mono text-xs font-bold">
                                          {line.quantity}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => adjustQty(line.itemId, 1)}
                                          disabled={
                                            line.quantity >= getMaxAllowedQtyForItem(line.itemId, availability) ||
                                            orderCalc.totalQuantity >= MAX_TOTAL_ORDER_QTY
                                          }
                                          aria-label={`Increase quantity of ${line.itemName}`}
                                          className="flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-[#0F1B33] hover:bg-[#2B5797] disabled:opacity-40 text-white"
                                        >
                                          <Plus className="h-3 w-3" />
                                        </button>
                                      </div>
                                      <span className="w-12 text-right font-mono font-bold text-[#93C5FD] shrink-0">
                                        {formatInr(line.lineTotalInr)}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => removeItem(line.itemId)}
                                        aria-label={`Remove ${line.itemName}`}
                                        className="p-1 text-[#8A9EBC] hover:text-red-300 shrink-0"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                                <div className="flex items-center justify-between border-t border-white/10 pt-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-[#D8E3F2]">
                                    Total Payable
                                  </span>
                                  <span className="font-mono text-lg font-black text-emerald-300">
                                    {formatInr(orderCalc.totalInr)}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Right Column: Compact Payment QR + Exact Amount + UTR + Screenshot Upload */}
                          <div className="rounded-2xl border border-[#2B5797]/40 bg-[#070D19] p-3.5 space-y-3">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setQrZoomOpen(true)}
                                aria-label="Zoom QR code for easy scanning"
                                className="group relative w-28 shrink-0 rounded-xl bg-white p-1.5 shadow-sm transition-transform duration-100 active:scale-[0.96] cursor-zoom-in"
                              >
                                <img
                                  src={qrUrl}
                                  alt="AWS SBG Payment QR Code"
                                  className="w-full rounded-lg object-contain"
                                />
                                <span className="mt-1 flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-wider text-[#1B2C4E]">
                                  <ZoomIn className="h-3 w-3 text-[#2B5797]" /> Tap to Zoom
                                </span>
                              </button>
                              <div className="space-y-1.5 min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#60A5FA] flex items-center gap-1">
                                  <QrCode className="h-3.5 w-3.5 shrink-0" /> Scan &amp; Pay
                                </p>
                                <p className="font-mono text-xl font-black text-emerald-300 leading-none">
                                  {orderCalc.totalInr > 0 ? formatInr(orderCalc.totalInr) : '₹0'}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(upiId).catch(() => {});
                                    setCopiedUpi(true);
                                    window.setTimeout(() => setCopiedUpi(false), 1800);
                                  }}
                                  className="inline-flex items-center gap-1 font-mono text-[10px] font-black text-[#070D19] bg-white hover:bg-[#E0F2FE] rounded-md px-2 py-1 break-all transition cursor-pointer"
                                  title="Copy UPI ID"
                                >
                                  {upiId}
                                  <Copy className="h-2.5 w-2.5 shrink-0 text-[#2B5797]" />
                                  {copiedUpi ? <span className="text-emerald-700 font-sans">Copied!</span> : null}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQrZoomOpen(true)}
                                  className="block text-[10px] font-bold text-[#93C5FD] hover:text-white underline underline-offset-2 cursor-pointer"
                                >
                                  Zoom QR to scan →
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase text-[#D8E3F2]">
                                UPI Transaction ID / UTR *
                              </label>
                              <input
                                required
                                maxLength={80}
                                value={transactionRef}
                                onChange={(e) => setTransactionRef(e.target.value.toUpperCase())}
                                placeholder="e.g., 432918273645"
                                className="w-full rounded-xl bg-[#0F1B33] border border-[#2B5797]/50 px-3 py-2 text-xs font-mono uppercase text-white placeholder-[#8A9EBC] focus:border-[#60A5FA] focus:outline-none"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase text-[#D8E3F2] block">
                                Payment Screenshot *
                              </label>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleProofUpload}
                                className="hidden"
                              />

                              {proofUrl ? (
                                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <img
                                      src={proofUrl}
                                      alt="Uploaded payment proof"
                                      className="h-10 w-10 rounded-lg object-cover border border-white/20 shrink-0"
                                    />
                                    <p className="truncate text-[11px] font-bold text-emerald-200">
                                      {proofFileName || 'Uploaded'}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={handleRemoveProof}
                                    className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 shrink-0"
                                    title="Remove screenshot"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={uploadingProof}
                                  onClick={() => fileInputRef.current?.click()}
                                  className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#2B5797]/70 hover:border-[#60A5FA] bg-[#0F1B33] px-3 py-3 text-[11px] font-semibold text-[#D8E3F2] transition disabled:opacity-60"
                                >
                                  <Upload className="h-4 w-4 text-[#60A5FA] shrink-0" />
                                  <span>
                                    {uploadingProof ? 'Uploading...' : 'Upload PNG/JPG/WEBP (max 5 MB)'}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting || uploadingProof || orderCalc.totalInr <= 0}
                          className="w-full rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] disabled:opacity-60 py-3 text-xs font-black uppercase tracking-wider text-[#070D19] shadow-md transition"
                        >
                          {submitting
                            ? 'Submitting...'
                            : orderCalc.totalInr > 0
                              ? `Submit Order · ${formatInr(orderCalc.totalInr)}`
                              : 'Select Items to Continue'}
                        </button>
                      </form>
                    )}

                    {myOrders.length > 0 && (
                      <div className="border-t border-white/10 pt-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A9EBC]">
                            Your Orders ({myOrders.length}) — tap to track status
                          </p>
                          <button
                            type="button"
                            disabled={refreshingStatus}
                            onClick={() => handleRefreshOrderStatus(false)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[10px] font-bold text-[#60A5FA] transition"
                          >
                            <RefreshCw className={`h-3 w-3 ${refreshingStatus ? 'animate-spin' : ''}`} />
                            Refresh
                          </button>
                        </div>
                        <div className="space-y-1.5 max-h-36 overflow-y-auto">
                          {myOrders.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                setConfirmedOrder(o);
                                setStatusNotice(null);
                              }}
                              className="w-full flex items-center justify-between gap-2 rounded-lg bg-[#070D19] hover:bg-[#13223D] border border-white/10 px-3 py-2 text-[11px] text-left transition cursor-pointer"
                            >
                              <div className="truncate">
                                <span className="font-mono font-bold text-[#60A5FA]">
                                  {o.orderCode}
                                </span>{' '}
                                — {o.itemName}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {o.totalInr > 0 && (
                                  <span className="font-mono font-bold text-emerald-300">
                                    {formatInr(o.totalInr)}
                                  </span>
                                )}
                                <span
                                  className={`font-bold uppercase text-[10px] ${
                                    o.status === 'confirmed'
                                      ? 'text-emerald-300'
                                      : o.status === 'collected'
                                        ? 'text-indigo-300'
                                        : o.status === 'cancelled'
                                          ? 'text-red-300'
                                          : 'text-amber-300'
                                  }`}
                                >
                                  {o.status}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fullscreen High-Contrast QR Zoom Modal for effortless scanning */}
      {qrZoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed Payment QR Code"
          data-lenis-prevent
          onClick={(e) => {
            if (e.target === e.currentTarget) setQrZoomOpen(false);
          }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
        >
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-5 text-center text-[#070D19] shadow-2xl space-y-3">
            <button
              type="button"
              onClick={() => setQrZoomOpen(false)}
              aria-label="Close zoomed QR code"
              className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#E2E8F0] hover:bg-red-100 text-[#0F172A] hover:text-red-700 transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-0.5 pt-1">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#2B5797]">
                Scan &amp; Pay
              </p>
              {orderCalc.totalInr > 0 && (
                <p className="font-mono text-3xl font-black text-emerald-700">
                  {formatInr(orderCalc.totalInr)}
                </p>
              )}
            </div>

            <div className="mx-auto w-full max-w-[300px] rounded-2xl border-2 border-[#CBD5E1] bg-white p-2">
              <img
                src={qrUrl}
                alt="Zoomed AWS SBG Payment QR Code"
                className="w-full h-auto rounded-xl object-contain"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(upiId).catch(() => {});
                setCopiedUpi(true);
                window.setTimeout(() => setCopiedUpi(false), 1800);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F1B33] hover:bg-[#1D3B6B] px-4 py-2 text-xs font-mono font-bold text-white transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-[#60A5FA]" />
              {upiId}
              {copiedUpi ? <span className="font-sans text-emerald-300">· Copied!</span> : null}
            </button>

            <p className="text-[11px] font-medium text-[#475569]">
              Take a screenshot or scan with another device, then enter your UTR and upload proof.
            </p>
          </div>
        </div>
      )}

      {/* Instant floating bag bar so buyers can tap multiple items smoothly without forced scrolling */}
      {isShopOpen && orderCalc.totalQuantity > 0 && !invitationOpen && (
        <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-4 rounded-2xl border border-[#60A5FA]/50 bg-[#0A1324]/95 backdrop-blur-md px-4 py-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.75)]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#60A5FA]/20 text-[#93C5FD]">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-[11px] font-bold text-[#D8E3F2]">
                  {orderCalc.totalQuantity} item{orderCalc.totalQuantity > 1 ? 's' : ''} in bag
                </p>
                <p className="font-mono text-sm font-black text-emerald-300">
                  {formatInr(orderCalc.totalInr)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                setFormOpen(true);
                setInvitationOpen(true);
              }}
              className="rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#070D19] transition-[transform,background-color] duration-100 active:scale-[0.95] cursor-pointer"
            >
              Checkout →
            </button>
          </div>
        </div>
      )}

      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default ShopPage;
