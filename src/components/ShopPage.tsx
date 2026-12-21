import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Lock,
  LogOut,
  QrCode,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import DockNavbar from './DockNavbar';
import SiteFooter from './SiteFooter';
import { HoloCard } from './ui/holo-card';
import SealedPopupLetter from './ui/sealed-popup-letter';
import { SHOP_ITEMS, getShopItemById, type ShopItem } from '../shared/shopCatalog';
import {
  DEFAULT_PAYMENT_QR_URL,
  DEFAULT_PAYMENT_UPI_ID,
  type ShopOrderRecord,
  type SystemSettings,
} from '../shared/types';
import { apiClient, formatAuthErrorMessage } from '../lib/apiClient';
import { fallbackStore } from '../lib/fallbackStore';
import { getSupabaseClient } from '../lib/supabaseClient';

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

const MerchCard: React.FC<{
  item: ShopItem;
  isShopOpen: boolean;
  onBuyNow: (id: string) => void;
}> = ({ item, isShopOpen, onBuyNow }) => (
  <article className="rounded-2xl sm:rounded-3xl border border-[#1E3357] hover:border-[#3B6FB6] bg-gradient-to-br from-[#0A1324] via-[#070D19] to-[#0D1E3A] p-2.5 sm:p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.85)] transition-all flex flex-col gap-2 sm:gap-3.5">
    {/* Uniform same-sized card frame with clean glass tilt & ZERO rainbow border */}
    <HoloCard tilt={10} foil={0} aspectRatio="4 / 3" className="w-full">
      <div
        className="size-full overflow-hidden rounded-xl sm:rounded-2xl border border-white/10"
        style={{ background: item.imgBg }}
      >
        <img
          data-holo-window
          src={item.image}
          alt={item.alt}
          draggable={false}
          className={`size-full ${item.fit === 'contain' ? 'object-contain p-2 sm:p-3' : 'object-cover'}`}
        />
      </div>
    </HoloCard>

    <h2 className="text-xs sm:text-base lg:text-lg font-black text-white text-center tracking-wide px-0.5 sm:px-1 line-clamp-2 leading-tight">
      {item.name}
    </h2>

    {isShopOpen && (
      <button
        type="button"
        onClick={() => onBuyNow(item.id)}
        className="w-full rounded-lg sm:rounded-xl py-2 sm:py-2.5 text-[10px] sm:text-xs font-black uppercase tracking-wider transition bg-[#1D3B6B] hover:bg-[#2B5797] text-white cursor-pointer"
      >
        Buy Now
      </button>
    )}
  </article>
);

export const ShopPage: React.FC<ShopPageProps> = ({ settings, onNavigate }) => {
  const isShopOpen = Boolean(settings.isShopOpen);
  const qrUrl = settings.paymentQrUrl || DEFAULT_PAYMENT_QR_URL;
  const upiId = settings.paymentUpiId || DEFAULT_PAYMENT_UPI_ID;

  const [user, setUser] = useState<ShopUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authErr, setAuthErr] = useState<string | null>(null);

  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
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
        if (formOpen) setFormOpen(false);
        else setInvitationOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [invitationOpen, formOpen]);

  const loadSessionAndOrders = useCallback(async () => {
    if (!isShopOpen) {
      setAuthLoading(false);
      return;
    }
    setAuthLoading(true);
    try {
      const supabase = getSupabaseClient();
      if (!supabase) {
        const local = fallbackStore.getCurrentActor();
        if (local) {
          setUser({ email: local.email, name: local.name });
          setFullName((prev) => prev || local.name);
          setMyOrders(fallbackStore.listMyShopOrders(local.email));
        } else {
          setUser(null);
        }
        return;
      }

      const { data } = await supabase.auth.getSession();
      const sUser = data.session?.user;
      if (!sUser?.email) {
        setUser(null);
        return;
      }
      const displayName = String(
        sUser.user_metadata?.full_name || sUser.user_metadata?.name || sUser.email.split('@')[0]
      );
      setUser({ email: sUser.email.toLowerCase(), name: displayName });
      setFullName((prev) => prev || displayName);
      try {
        const orders = await apiClient.listMyShopOrders(sUser.email);
        setMyOrders(orders);
      } catch {
        // ignore
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [isShopOpen]);

  useEffect(() => {
    loadSessionAndOrders();
  }, [loadSessionAndOrders]);

  const toggleItem = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBuyNow = (id: string) => {
    if (!isShopOpen) return;
    setSelectedItemIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setConfirmedOrder(null);
    document
      .getElementById('shop-letter-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleGoogleSignIn = async () => {
    setAuthErr(null);
    try {
      if (apiClient.isLiveBackend()) {
        await apiClient.signInWithGoogle('/shop');
      } else {
        const actor = fallbackStore.demoSignIn('student.member@vitbhopal.ac.in');
        setUser({ email: actor.email, name: actor.name });
        setFullName(actor.name);
      }
    } catch (err: any) {
      setAuthErr(formatAuthErrorMessage(err));
    }
  };

  const handleSignOut = async () => {
    await apiClient.signOut();
    setUser(null);
    setMyOrders([]);
    setConfirmedOrder(null);
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormErr(null);
    setUploadingProof(true);
    try {
      const uploaded = await apiClient.uploadToCloudinary(file, 'aws-shop-payments');
      setProofUrl(uploaded.url);
      setProofPublicId(uploaded.publicId);
      setProofFileName(file.name);
    } catch (err: any) {
      setFormErr(err?.message || 'Screenshot upload failed. Please try again.');
    } finally {
      setUploadingProof(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveProof = () => {
    setProofUrl('');
    setProofPublicId('');
    setProofFileName('');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    if (!isShopOpen) return;
    if (!user) {
      setFormErr('Please sign in with Google first.');
      return;
    }
    if (selectedItemIds.length === 0) {
      setFormErr('Please select at least one item from the dropdown.');
      return;
    }
    if (fullName.trim().length < 2) {
      setFormErr('Please enter your full name.');
      return;
    }
    if (!/^[A-Za-z0-9]{6,20}$/.test(regNumber.trim())) {
      setFormErr('Please enter a valid registration number.');
      return;
    }
    if (!proofUrl) {
      setFormErr('Please upload your payment screenshot.');
      return;
    }
    const cleanUtr = transactionRef.trim().toUpperCase();
    if (cleanUtr.length < 6) {
      setFormErr('Please enter your valid UPI Transaction ID / UTR.');
      return;
    }

    const chosen = selectedItemIds
      .map((id) => getShopItemById(id))
      .filter((x): x is ShopItem => Boolean(x));

    setSubmitting(true);
    try {
      const order = await apiClient.createShopOrder({
        fullName: fullName.trim(),
        email: user.email,
        regNumber: regNumber.trim().toUpperCase(),
        itemIds: chosen.map((i) => i.id),
        itemNames: chosen.map((i) => i.name),
        transactionRef: cleanUtr,
        paymentProofUrl: proofUrl,
        paymentProofPublicId: proofPublicId,
      });
      setConfirmedOrder(order);
      setMyOrders((prev) => [order, ...prev]);
      setTransactionRef('');
      handleRemoveProof();
    } catch (err: any) {
      setFormErr(err?.message || 'Could not submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const selectedItems = selectedItemIds
    .map((id) => getShopItemById(id))
    .filter((x): x is ShopItem => Boolean(x));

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

      <main className="flex-1 pt-28 pb-20 px-4 sm:px-8 max-w-6xl mx-auto w-full space-y-14">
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
          </div>

          <h1
            className="text-5xl sm:text-7xl uppercase tracking-wide leading-[0.95] text-white"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            Shop Our <span className="text-[#60A5FA]">Merch</span>
          </h1>
        </section>

        {/* Uniform Same-Sized Clean Dark/Blue Cards Grid (2-up on mobile like Amazon, 3-up on desktop) */}
        <section className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {SHOP_ITEMS.map((item) => (
            <MerchCard
              key={item.id}
              item={item}
              isShopOpen={isShopOpen}
              onBuyNow={handleBuyNow}
            />
          ))}
        </section>

        {/* SocialCard-inspired mauve/lavender invitation with real AWS logo & dark blue text (always tappable for preview; form strictly locked when closed) */}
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
            {/* Hairline top specular lip */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent"
            />
            {/* Subtle directional satin sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(122deg,rgba(255,255,255,0)_18%,rgba(255,255,255,0.34)_39%,rgba(255,255,255,0.08)_49%,rgba(255,255,255,0)_64%)]"
            />
            {/* Pointer-reactive surface reflection (no glow, no loop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(280px circle at var(--shine-x, 50%) var(--shine-y, 20%), rgba(255,255,255,0.34), rgba(255,255,255,0) 68%)',
              }}
            />
            {/* Giant blurred AWS logo watermark in bottom-right matching SocialCard */}
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute -bottom-10 -right-10 h-52 w-52 sm:h-64 sm:w-64 rounded-full object-contain opacity-[0.14] blur-[2px] transition-transform duration-500 ease-out group-hover:scale-105"
            />

            {/* Top-left frosted glass tile with real AWS SBG logo */}
            <div className="relative z-10 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/70 bg-white/60 backdrop-blur-md shadow-[0_2px_8px_rgba(27,44,78,0.08)]">
              <img
                src="/favicon.png"
                alt="AWS SBG Logo"
                draggable={false}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-contain"
              />
            </div>

            {/* Bottom-left crisp dark blue typography */}
            <div className="relative z-10 min-w-0 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2B5797]">
                SHOP OUR MERCHANDISE
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-[#1B2C4E]">
                Open Your Merch Invitation
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-[#1B2C4E]/75">
                {isShopOpen
                  ? selectedItems.length > 0
                    ? `${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''} selected • Tap to continue`
                    : 'Tap to open & shop our merch'
                  : 'Tap to open & preview • Opens on Event Day'}
              </p>
            </div>
          </button>
        </section>
      </main>

      {/* Fullscreen Popup rising from the bottom — hosts the 3D Sealed Letter (and Order Form strictly when isShopOpen) */}
      {invitationOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AWS Merch Invitation and Order Form"
          data-lenis-prevent
          className="shop-rise-sheet fixed inset-0 z-[95] flex flex-col bg-[#050A14] overflow-hidden overscroll-contain"
        >
          {/* Ambient falling Christmas snow */}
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

          {/* Close & Back controls */}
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
                    ? 'Open the order form inside to pick one or multiple items.'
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
                    {selectedItems.length > 0 && (
                      <p className="mt-2 text-[11px] font-bold text-[#2B5797]">
                        {selectedItems.length} item{selectedItems.length > 1 ? 's' : ''} ready in bag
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
              <div className="w-full max-w-3xl rounded-3xl border border-[#2B5797]/55 bg-[#0F1B33]/95 backdrop-blur-md text-[#F8FAFD] p-4 sm:p-6 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)] space-y-3.5 my-auto">
                <div className="flex items-center justify-between gap-3">
                  <h3
                    id="shop-form-modal-title"
                    className="text-2xl sm:text-3xl uppercase tracking-wider text-white leading-none"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    Shop Our Merch
                  </h3>
                </div>

            {confirmedOrder ? (
              <div className="space-y-5 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-1 text-xs font-bold uppercase text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Order Submitted
                </div>

                <div className="mx-auto w-44 rounded-2xl border-2 border-[#60A5FA] bg-white p-2.5 shadow-md">
                  <img
                    src={qrUrl}
                    alt="AWS SBG Payment QR Code"
                    className="w-full rounded-xl object-contain"
                  />
                  <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-mono font-bold text-[#1B2C4E]">
                    <QrCode className="h-3 w-3 text-[#2B5797]" /> {upiId}
                  </p>
                </div>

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
                  <div className="flex justify-between gap-4">
                    <span className="text-[#8A9EBC] shrink-0">Items</span>
                    <strong className="text-white text-right">{confirmedOrder.itemName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8A9EBC]">Student</span>
                    <strong className="text-white">
                      {confirmedOrder.fullName} ({confirmedOrder.regNumber})
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8A9EBC]">UTR</span>
                    <strong className="font-mono text-white">
                      {confirmedOrder.transactionRef}
                    </strong>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-1.5">
                    <span className="text-[#8A9EBC]">Status</span>
                    <strong className="uppercase text-amber-300">{confirmedOrder.status}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmedOrder(null)}
                  className="w-full rounded-xl bg-[#2B5797] hover:bg-[#60A5FA] hover:text-[#070D19] py-2.5 text-xs font-black uppercase tracking-wider text-white transition"
                >
                  Place Another Order
                </button>
              </div>
            ) : (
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
                      Sign in with Google to shop our merch.
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      className="w-full rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] py-3 text-xs font-black uppercase tracking-wider text-[#070D19] transition"
                    >
                      Continue with Google
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitOrder} className="space-y-3.5">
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
                      {/* Left Column: Details & Multi-Item Dropdown */}
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#D8E3F2]">
                            Full Name *
                          </label>
                          <input
                            required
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
                            value={regNumber}
                            onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                            placeholder="e.g., 24BCE10303"
                            className="w-full rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3 py-2 text-xs font-mono uppercase text-white placeholder-[#8A9EBC] focus:border-[#60A5FA] focus:outline-none"
                          />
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
                            className="w-full flex items-center justify-between gap-2 rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3 py-2 text-xs font-semibold text-white hover:border-[#60A5FA] transition"
                          >
                            <span className="truncate">
                              {selectedItems.length === 0
                                ? 'Select one or more items...'
                                : `${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''} selected`}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 text-[#60A5FA] transition-transform ${
                                dropdownOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {dropdownOpen && (
                            <div
                              data-lenis-prevent
                              className="absolute left-0 right-0 z-30 mt-1 max-h-44 overflow-y-auto overscroll-contain rounded-xl border border-[#2B5797]/60 bg-[#0A1324] shadow-2xl"
                            >
                              {SHOP_ITEMS.map((item) => {
                                const checked = selectedItemIds.includes(item.id);
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => toggleItem(item.id)}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs transition ${
                                      checked
                                        ? 'bg-[#2B5797]/35 text-white font-bold'
                                        : 'text-[#D8E3F2] hover:bg-white/5'
                                    }`}
                                  >
                                    <span
                                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                        checked
                                          ? 'border-[#60A5FA] bg-[#60A5FA] text-[#070D19]'
                                          : 'border-white/30 bg-transparent'
                                      }`}
                                    >
                                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                                    </span>
                                    <span className="truncate">{item.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {selectedItems.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {selectedItems.map((item) => (
                                <span
                                  key={item.id}
                                  className="inline-flex items-center gap-1 rounded-full bg-[#2B5797]/30 border border-[#60A5FA]/40 px-2 py-0.5 text-[10px] font-bold text-[#E6EEF9]"
                                >
                                  {item.name}
                                  <button
                                    type="button"
                                    onClick={() => toggleItem(item.id)}
                                    aria-label={`Remove ${item.name}`}
                                    className="hover:text-red-300"
                                  >
                                    <X className="h-2.5 w-2.5" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right Column: Compact Payment QR + UTR + Screenshot Upload */}
                      <div className="rounded-2xl border border-[#2B5797]/40 bg-[#070D19] p-3.5 space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-24 shrink-0 rounded-xl bg-white p-1.5 shadow-sm">
                            <img
                              src={qrUrl}
                              alt="AWS SBG Payment QR Code"
                              className="w-full rounded-lg object-contain"
                            />
                          </div>
                          <div className="space-y-1 min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#60A5FA] flex items-center gap-1">
                              <QrCode className="h-3.5 w-3.5 shrink-0" /> Scan &amp; Pay
                            </p>
                            <p className="font-mono text-[11px] font-black text-[#070D19] bg-white rounded-md px-2 py-0.5 inline-block break-all">
                              {upiId}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#D8E3F2]">
                            UPI Transaction ID / UTR *
                          </label>
                          <input
                            required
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
                      disabled={submitting || uploadingProof}
                      className="w-full rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] disabled:opacity-60 py-3 text-xs font-black uppercase tracking-wider text-[#070D19] shadow-md transition"
                    >
                      {submitting ? 'Submitting...' : 'Submit Order'}
                    </button>
                  </form>
                )}

                {myOrders.length > 0 && (
                  <div className="border-t border-white/10 pt-4 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A9EBC]">
                      Your Orders ({myOrders.length})
                    </p>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {myOrders.map((o) => (
                        <div
                          key={o.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#070D19] border border-white/10 px-3 py-2 text-[11px]"
                        >
                          <div className="truncate">
                            <span className="font-mono font-bold text-[#60A5FA]">
                              {o.orderCode}
                            </span>{' '}
                            — {o.itemName}
                          </div>
                          <span className="shrink-0 font-bold uppercase text-[10px] text-[#8A9EBC]">
                            {o.status}
                          </span>
                        </div>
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

      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default ShopPage;
