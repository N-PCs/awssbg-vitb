import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Flame,
  Lock,
  LogOut,
  QrCode,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import DockNavbar from './DockNavbar';
import SiteFooter from './SiteFooter';
import { HoloCard } from './ui/holo-card';
import SealedPopupLetter from './ui/sealed-popup-letter';
import { SHOP_ITEMS, getShopItemById } from '../shared/shopCatalog';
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

export const ShopPage: React.FC<ShopPageProps> = ({ settings, onNavigate }) => {
  const isShopOpen = Boolean(settings.isShopOpen);
  const qrUrl = settings.paymentQrUrl || DEFAULT_PAYMENT_QR_URL;
  const upiId = settings.paymentUpiId || DEFAULT_PAYMENT_UPI_ID;

  const [user, setUser] = useState<ShopUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authErr, setAuthErr] = useState<string | null>(null);

  const [selectedItemId, setSelectedItemId] = useState<string>(SHOP_ITEMS[0].id);
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState('M');
  const [fullName, setFullName] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ShopOrderRecord | null>(null);
  const [myOrders, setMyOrders] = useState<ShopOrderRecord[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [letterOpened, setLetterOpened] = useState(false);

  const selectedItem = getShopItemById(selectedItemId) || SHOP_ITEMS[0];
  const orderTotalInr = selectedItem.priceInr * quantity;

  const loadSessionAndOrders = useCallback(async () => {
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
        // ignore if user has no orders or endpoint not yet migrated
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessionAndOrders();
  }, [loadSessionAndOrders]);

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

  const scrollToOrderForm = (itemId?: string) => {
    if (itemId) {
      setSelectedItemId(itemId);
      setConfirmedOrder(null);
    }
    const el = document.getElementById('shop-order-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    if (!isShopOpen) {
      setFormErr('Orders open on Event Day. Please check back when the drop goes live!');
      return;
    }
    if (!user) {
      setFormErr('Please sign in with Google first to place your order.');
      return;
    }
    if (fullName.trim().length < 2) {
      setFormErr('Please enter your full name.');
      return;
    }
    if (!/^[A-Za-z0-9]{6,20}$/.test(regNumber.trim())) {
      setFormErr('Please enter a valid registration number (e.g., 24BCE10303).');
      return;
    }

    setSubmitting(true);
    try {
      const order = await apiClient.createShopOrder({
        fullName: fullName.trim(),
        email: user.email,
        regNumber: regNumber.trim().toUpperCase(),
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        quantity,
        size: selectedItem.sizes ? size : '',
        unitPriceInr: selectedItem.priceInr,
      });
      setConfirmedOrder(order);
      setMyOrders((prev) => [order, ...prev]);
    } catch (err: any) {
      setFormErr(err?.message || 'Could not submit order. Please try again.');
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
    <div className="min-h-screen bg-[#F8FAFD] text-[#1B2C4E] flex flex-col">
      <DockNavbar onNavigate={onNavigate} currentPage="shop" />

      <main className="flex-1 pt-24 pb-20 px-4 sm:px-8 max-w-7xl mx-auto w-full space-y-16">
        {/* Hero Header */}
        <section className="space-y-5 text-center max-w-3xl mx-auto">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1 rounded-full border border-[#D8E3F2] bg-white px-3 py-1 text-[11px] font-bold text-[#2B5797] hover:border-[#2B5797] transition"
            >
              <ArrowLeft className="h-3 w-3" /> Back Home
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider border ${
                isShopOpen
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-800'
              }`}
            >
              {isShopOpen ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Drop Live — Orders Open
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" /> Preview Only — Opens on Event Day
                </>
              )}
            </span>
          </div>

          <h1
            className="text-5xl sm:text-7xl uppercase tracking-wide leading-[0.95] text-[#1B2C4E]"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            Official AWS SBG <span className="text-[#2B5797]">Merch Drop</span>
          </h1>

          <p className="text-sm sm:text-base text-[#232F3E]/80 max-w-2xl mx-auto leading-relaxed">
            Small-batch Student Community Day Bhopal collectibles. Hover or tilt any holographic
            card to inspect the drop — <strong>strictly limited stock, zero restocks</strong> after
            Event Day.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#D8E3F2] px-3.5 py-2 text-[#1B2C4E]">
              <Flame className="h-3.5 w-3.5 text-red-500" /> 6 Exclusive Items
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#D8E3F2] px-3.5 py-2 text-[#1B2C4E]">
              <Tag className="h-3.5 w-3.5 text-amber-600" /> Up to 38% Event-Day Off
            </span>
            <button
              type="button"
              onClick={() => scrollToOrderForm()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B2C4E] hover:bg-[#2B5797] px-4 py-2 text-white transition"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {isShopOpen ? 'Reserve Your Loot' : 'View Event-Day Order Letter'}
            </button>
          </div>
        </section>

        {/* Holographic Merch Cards Grid — each HoloCard box strictly matches its image's natural aspect ratio */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#D8E3F2] pb-3">
            <div>
              <h2
                className="text-3xl uppercase tracking-wider text-[#1B2C4E]"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                The Collection
              </h2>
              <p className="text-xs text-[#232F3E]/70">
                Every card frame is tailored directly to its merchandise photo dimensions.
              </p>
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center gap-1">
              <Flame className="h-3.5 w-3.5" /> Selling Out Before Doors Open
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
            {SHOP_ITEMS.map((item) => {
              const discountPct = Math.round(
                ((item.originalPriceInr - item.priceInr) / item.originalPriceInr) * 100
              );
              const stockRemainingPct = Math.max(
                8,
                Math.round((item.stockLeft / item.stockTotal) * 100)
              );

              return (
                <article
                  key={item.id}
                  className="bg-white border border-[#D8E3F2] rounded-3xl p-4 sm:p-5 shadow-sm hover:shadow-xl hover:shadow-[#1B2C4E]/10 transition-shadow flex flex-col gap-4"
                >
                  {/* HoloCard container matches exact natural image ratio + compact header/footer padding */}
                  <HoloCard
                    tilt={12}
                    foil={0.62}
                    aspectRatio={`${item.width} / ${item.height}`}
                    className="w-full"
                  >
                    <div
                      className="flex size-full flex-col p-2.5 sm:p-3"
                      style={{ background: item.tone, color: item.ink }}
                    >
                      <div className="relative z-10 flex items-center justify-between gap-2 pb-2 text-[11px] font-bold uppercase tracking-wider">
                        <span className="rounded-full bg-[#1B2C4E] px-2.5 py-0.5 text-[10px] text-white">
                          {item.badge}
                        </span>
                        <span className="font-mono tabular-nums opacity-85">No. {item.codeNo}</span>
                      </div>

                      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-white/60">
                        <img
                          data-holo-window
                          src={item.image}
                          alt={item.alt}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="relative z-10 flex items-baseline justify-between gap-2 pt-2 text-[11px] font-semibold">
                        <span className="truncate">{item.tagline}</span>
                        <span className="shrink-0 tabular-nums opacity-80">
                          of {item.stockTotal}
                        </span>
                      </div>
                    </div>
                  </HoloCard>

                  {/* Merch details & FOMO bar */}
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-black text-[#1B2C4E] leading-tight">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#232F3E]/75 mt-1 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xl font-black text-[#1B2C4E]">₹{item.priceInr}</p>
                        <p className="text-[11px] text-[#8A9EBC] line-through">
                          ₹{item.originalPriceInr}
                        </p>
                        <span className="inline-block rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-black text-emerald-700">
                          -{discountPct}%
                        </span>
                      </div>
                    </div>

                    {/* Scarcity Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-red-600">{item.fomoLabel}</span>
                        <span className="text-[#8A9EBC] tabular-nums">
                          {item.stockLeft}/{item.stockTotal} left
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#D8E3F2] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-red-500 to-amber-500"
                          style={{ width: `${stockRemainingPct}%` }}
                        />
                      </div>
                    </div>

                    {isShopOpen ? (
                      <button
                        type="button"
                        onClick={() => scrollToOrderForm(item.id)}
                        className="w-full rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] py-2.5 text-xs font-bold uppercase tracking-wider text-white transition"
                      >
                        Select &amp; Reserve — ₹{item.priceInr}
                      </button>
                    ) : (
                      <div className="w-full rounded-xl bg-[#D8E3F2]/70 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-[#1B2C4E]/75 flex items-center justify-center gap-1.5">
                        <Lock className="h-3 w-3" /> Ordering Opens on Event Day
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Order Section: Sealed 3D Popup Letter + Website-Matched Order Registration Form */}
        <section id="shop-order-section" className="scroll-mt-24 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2
              className="text-4xl uppercase tracking-wider text-[#1B2C4E]"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Reserve Your Event-Day Merch
            </h2>
            <p className="text-xs sm:text-sm text-[#232F3E]/75">
              Break the seal on your official AWS SBG drop letter below, then lock your order with
              Google Sign-In to receive your payment QR and order code.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Interactive 3D SealedPopupLetter */}
            <div className="lg:col-span-6">
              <SealedPopupLetter
                height="560px"
                name="AWS SBG Shop"
                issue="Community Day · 2026"
                eyebrow={isShopOpen ? 'Orders Live Now' : 'Event Day Drop'}
                headline={isShopOpen ? 'Your Loot Awaits' : 'Sealed Until Event Day'}
                body={
                  isShopOpen
                    ? 'Select your merchandise item in the form beside this letter and complete payment via QR.'
                    : 'Merchandise preview is live! Ordering unlocks right on the day of AWS Student Community Day.'
                }
                onOpenChange={setLetterOpened}
              >
                <div className="flex flex-col items-center justify-center gap-2 px-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1B2C4E]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1B2C4E]">
                    {isShopOpen ? 'Google Auth Required' : 'Preview Mode'}
                  </span>
                  <p className="text-[11px] font-semibold text-[#1B2C4E] leading-snug">
                    {isShopOpen
                      ? 'Complete your item selection, name & registration number in the reservation form to reveal your payment QR.'
                      : 'The shop is currently locked by admins and opens on Event Day.'}
                  </p>
                  {isShopOpen && (
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('shop-registration-form');
                        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      className="rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white transition"
                    >
                      Go to Order Form →
                    </button>
                  )}
                </div>
              </SealedPopupLetter>
              {letterOpened && (
                <p className="mt-2 text-center text-[11px] text-[#2B5797] font-semibold">
                  Letter unsealed! Fill out the reservation form to claim your item.
                </p>
              )}
            </div>

            {/* Order Registration Form OR Locked Preview OR Confirmed QR Receipt */}
            <div
              id="shop-registration-form"
              className="lg:col-span-6 bg-white border border-[#D8E3F2] rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-6"
            >
              {!isShopOpen ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-10">
                  <div className="h-14 w-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700">
                    <Lock className="h-7 w-7" />
                  </div>
                  <h3
                    className="text-3xl uppercase tracking-wider text-[#1B2C4E]"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    Shop Orders Locked Until Event Day
                  </h3>
                  <p className="text-sm text-[#232F3E]/75 max-w-md leading-relaxed">
                    You can browse every holographic merchandise card above right now. Submitting
                    details and buying opens exclusively on the day of{' '}
                    <strong>AWS Student Community Day Bhopal 2026</strong>.
                  </p>
                  <div className="w-full max-w-sm rounded-2xl bg-[#F8FAFD] border border-[#D8E3F2] p-4 text-xs text-left space-y-2">
                    <p className="font-bold text-[#1B2C4E] uppercase tracking-wider text-[10px]">
                      What You&apos;ll Need When It Opens
                    </p>
                    <p className="text-[#232F3E]/80">• Google Account sign-in (mandatory)</p>
                    <p className="text-[#232F3E]/80">• Name, Email &amp; Registration Number</p>
                    <p className="text-[#232F3E]/80">• Item choice (dropdown) &amp; UPI QR payment</p>
                  </div>
                </div>
              ) : confirmedOrder ? (
                <div className="space-y-5 text-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-1 text-xs font-bold uppercase text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Order Reserved!
                  </div>

                  <div>
                    <h3
                      className="text-3xl uppercase tracking-wider text-[#1B2C4E]"
                      style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                    >
                      Scan QR to Complete Payment
                    </h3>
                    <p className="text-xs text-[#232F3E]/75 mt-1">
                      Pay exactly <strong>₹{confirmedOrder.totalInr}</strong> and show this order
                      code at the AWS Merch Desk on Event Day.
                    </p>
                  </div>

                  <div className="mx-auto w-56 rounded-2xl border-2 border-[#2B5797] bg-[#F8FAFD] p-3 shadow-md">
                    <img
                      src={qrUrl}
                      alt="AWS SBG Payment QR Code"
                      className="w-full rounded-xl object-contain"
                    />
                    <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-mono font-bold text-[#1B2C4E]">
                      <QrCode className="h-3.5 w-3.5 text-[#2B5797]" /> {upiId}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#F8FAFD] border border-[#D8E3F2] p-4 text-xs text-left space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[#8A9EBC]">Order Code</span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(confirmedOrder.orderCode)}
                        className="inline-flex items-center gap-1 font-mono font-black text-[#2B5797] hover:underline"
                      >
                        {confirmedOrder.orderCode}
                        <Copy className="h-3 w-3" />
                        {copiedCode ? 'Copied!' : ''}
                      </button>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8A9EBC]">Item</span>
                      <strong className="text-[#1B2C4E]">
                        {confirmedOrder.itemName}
                        {confirmedOrder.size ? ` (${confirmedOrder.size})` : ''} ×{' '}
                        {confirmedOrder.quantity}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8A9EBC]">Student</span>
                      <strong className="text-[#1B2C4E]">
                        {confirmedOrder.fullName} ({confirmedOrder.regNumber})
                      </strong>
                    </div>
                    <div className="flex justify-between border-t border-[#D8E3F2] pt-1.5">
                      <span className="text-[#8A9EBC]">Total Payable</span>
                      <strong className="text-base text-emerald-700">
                        ₹{confirmedOrder.totalInr}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmedOrder(null)}
                    className="w-full rounded-xl bg-[#1B2C4E] hover:bg-[#2B5797] py-2.5 text-xs font-bold uppercase tracking-wider text-white transition"
                  >
                    Order Another Item
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h3
                      className="text-3xl uppercase tracking-wider text-[#1B2C4E]"
                      style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                    >
                      Merchandise Order Form
                    </h3>
                    <p className="text-xs text-[#232F3E]/75">
                      Google sign-in is required. After submitting, your payment QR code appears
                      instantly.
                    </p>
                  </div>

                  {authErr && (
                    <p className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-700">
                      {authErr}
                    </p>
                  )}

                  {authLoading ? (
                    <p className="text-xs text-[#2B5797] font-semibold">Checking Google session...</p>
                  ) : !user ? (
                    <div className="rounded-2xl bg-[#F8FAFD] border border-[#D8E3F2] p-5 text-center space-y-4">
                      <p className="text-xs text-[#232F3E]/80">
                        Sign in with Google to unlock the merchandise order form and tie your order
                        to your verified account.
                      </p>
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        className="w-full rounded-xl bg-[#1B2C4E] hover:bg-[#2B5797] py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md transition"
                      >
                        Continue with Google
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitOrder} className="space-y-4">
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 text-xs">
                        <span className="truncate font-semibold text-emerald-800">
                          Signed in: {user.email}
                        </span>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="inline-flex items-center gap-1 shrink-0 font-bold text-red-700 hover:underline"
                        >
                          <LogOut className="h-3 w-3" /> Sign Out
                        </button>
                      </div>

                      {formErr && (
                        <p className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-700">
                          {formErr}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                            Full Name *
                          </label>
                          <input
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Your full name"
                            className="w-full rounded-xl bg-[#F8FAFD] border border-[#8A9EBC]/50 px-3.5 py-2.5 text-xs text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                            Registration Number *
                          </label>
                          <input
                            required
                            value={regNumber}
                            onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                            placeholder="e.g., 24BCE10303"
                            className="w-full rounded-xl bg-[#F8FAFD] border border-[#8A9EBC]/50 px-3.5 py-2.5 text-xs font-mono uppercase text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                          Verified Email (Locked)
                        </label>
                        <input
                          readOnly
                          value={user.email}
                          className="w-full rounded-xl bg-[#D8E3F2]/40 border border-[#D8E3F2] px-3.5 py-2.5 text-xs text-[#475569]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                          Choose Merchandise Item *
                        </label>
                        <select
                          value={selectedItemId}
                          onChange={(e) => setSelectedItemId(e.target.value)}
                          className="w-full rounded-xl bg-[#F8FAFD] border border-[#8A9EBC]/50 px-3.5 py-2.5 text-xs font-semibold text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                        >
                          {SHOP_ITEMS.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} — ₹{item.priceInr} ({item.stockLeft} left)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                            Quantity
                          </label>
                          <select
                            value={quantity}
                            onChange={(e) => setQuantity(Number(e.target.value))}
                            className="w-full rounded-xl bg-[#F8FAFD] border border-[#8A9EBC]/50 px-3.5 py-2.5 text-xs font-semibold text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </div>

                        {selectedItem.sizes ? (
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                              Size
                            </label>
                            <select
                              value={size}
                              onChange={(e) => setSize(e.target.value)}
                              className="w-full rounded-xl bg-[#F8FAFD] border border-[#8A9EBC]/50 px-3.5 py-2.5 text-xs font-semibold text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                            >
                              {selectedItem.sizes.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                              Total Amount
                            </label>
                            <div className="rounded-xl bg-[#D8E3F2]/50 border border-[#D8E3F2] px-3.5 py-2.5 text-sm font-black text-[#1B2C4E]">
                              ₹{orderTotalInr}
                            </div>
                          </div>
                        )}
                      </div>

                      {selectedItem.sizes && (
                        <div className="flex items-center justify-between rounded-xl bg-[#D8E3F2]/40 px-4 py-2.5 text-xs font-bold text-[#1B2C4E]">
                          <span>Total Payable</span>
                          <span className="text-base font-black">₹{orderTotalInr}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] disabled:opacity-60 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-md transition"
                      >
                        {submitting
                          ? 'Reserving Your Merch...'
                          : `Reserve Order & Show Payment QR — ₹${orderTotalInr}`}
                      </button>
                    </form>
                  )}

                  {myOrders.length > 0 && (
                    <div className="border-t border-[#D8E3F2] pt-4 space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A9EBC]">
                        Your Recent Orders ({myOrders.length})
                      </p>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {myOrders.map((o) => (
                          <div
                            key={o.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFD] border border-[#D8E3F2] px-3 py-2 text-[11px]"
                          >
                            <div className="truncate">
                              <span className="font-mono font-bold text-[#2B5797]">
                                {o.orderCode}
                              </span>{' '}
                              — {o.itemName} × {o.quantity}
                            </div>
                            <span className="shrink-0 font-bold uppercase text-[10px] text-[#8A9EBC]">
                              {o.status} • ₹{o.totalInr}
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
        </section>
      </main>

      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default ShopPage;
