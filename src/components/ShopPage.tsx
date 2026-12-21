import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Lock,
  LogOut,
  QrCode,
  Sparkles,
  Trash2,
  Upload,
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

const ROW_ONE = SHOP_ITEMS.slice(0, 2); // 16:9 Desk Mat + 4:3 Mouse Pad
const ROW_TWO = SHOP_ITEMS.slice(2, 5); // Notepad + Keychain + Tote Bag

const FORM_SNOW = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 11) % 98) + 1,
  size: 2 + (i % 3) * 1.3,
  dur: 7 + (i % 5) * 2.2,
  delay: -((i * 1.9) % 10),
  drift: (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 6),
  opacity: 0.25 + (i % 4) * 0.14,
}));

const MerchCard: React.FC<{
  item: ShopItem;
  isShopOpen: boolean;
  onSelect: (id: string) => void;
}> = ({ item, isShopOpen, onSelect }) => (
  <article className="rounded-3xl border border-[#2B5797]/45 bg-gradient-to-br from-[#0A1324] via-[#070D19] to-[#0E2040] p-3.5 sm:p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] flex flex-col gap-3">
    <HoloCard
      tilt={13}
      foil={0.85}
      aspectRatio={`${item.width} / ${item.height}`}
      className="w-full"
    >
      <div className="size-full p-2" style={{ background: item.tone }}>
        <div
          data-holo-window
          className="size-full overflow-hidden rounded-xl"
          style={{ background: item.imgBg }}
        >
          <img
            src={item.image}
            alt={item.alt}
            draggable={false}
            className={`size-full ${item.fit === 'contain' ? 'object-contain p-2' : 'object-cover'}`}
          />
        </div>
      </div>
    </HoloCard>

    <h2 className="text-base sm:text-lg font-black text-white text-center tracking-wide px-1">
      {item.name}
    </h2>

    {isShopOpen && (
      <button
        type="button"
        onClick={() => onSelect(item.id)}
        className="w-full rounded-xl bg-[#2B5797] hover:bg-[#60A5FA] hover:text-[#070D19] py-2.5 text-xs font-black uppercase tracking-wider text-white transition"
      >
        Shop Now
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

  const [selectedItemId, setSelectedItemId] = useState<string>(SHOP_ITEMS[0].id);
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

  const selectedItem = getShopItemById(selectedItemId) || SHOP_ITEMS[0];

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
    if (!isShopOpen) return;
    if (itemId) {
      setSelectedItemId(itemId);
      setConfirmedOrder(null);
    }
    document.getElementById('shop-order-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

    setSubmitting(true);
    try {
      const order = await apiClient.createShopOrder({
        fullName: fullName.trim(),
        email: user.email,
        regNumber: regNumber.trim().toUpperCase(),
        itemId: selectedItem.id,
        itemName: selectedItem.name,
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

  return (
    <div className="min-h-screen bg-[#070D19] text-[#F8FAFD] flex flex-col">
      <style>{`
        @keyframes shopSnowFall {
          0% { transform: translate3d(0, -10px, 0); opacity: 0; }
          12% { opacity: var(--op); }
          85% { opacity: var(--op); }
          100% { transform: translate3d(var(--drift), 680px, 0); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .shop-snow-dot { animation: none !important; }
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
          </div>

          <h1
            className="text-5xl sm:text-7xl uppercase tracking-wide leading-[0.95] text-white"
            style={{ fontFamily: "'Bebas Neue', sans-serif" }}
          >
            Shop Our <span className="text-[#60A5FA]">Merch</span>
          </h1>
        </section>

        {/* Balanced Proportional Rows: every card hugs its exact image aspect ratio AND aligns cleanly with its row */}
        <section className="space-y-6">
          {/* Row 1: Desk Mat (16:9) + Mouse Pad (4:3) */}
          <div className="grid grid-cols-1 md:grid-cols-[1.778fr_1.333fr] gap-6 items-start">
            {ROW_ONE.map((item) => (
              <MerchCard
                key={item.id}
                item={item}
                isShopOpen={isShopOpen}
                onSelect={scrollToOrderForm}
              />
            ))}
          </div>

          {/* Row 2: Notepad (0.914) + Keychain (1.500) + Tote Bag (1.106) */}
          <div className="grid grid-cols-1 md:grid-cols-[0.914fr_1.5fr_1.106fr] gap-6 items-start">
            {ROW_TWO.map((item) => (
              <MerchCard
                key={item.id}
                item={item}
                isShopOpen={isShopOpen}
                onSelect={scrollToOrderForm}
              />
            ))}
          </div>
        </section>

        {/* STRICT GUARD: Order section, 3D envelope, form, QR code & UPI details ONLY render when Shop is ON */}
        {isShopOpen && (
          <section
            id="shop-order-section"
            className="relative overflow-hidden scroll-mt-24 rounded-3xl border border-[#2B5797]/40 bg-gradient-to-br from-[#081224] via-[#0B162C] to-[#0E2040] p-5 sm:p-8 space-y-6"
          >
            {/* Ambient Christmas snow behind order form */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {FORM_SNOW.map((f) => (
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

            <h2
              className="relative z-10 text-4xl text-center uppercase tracking-wider text-white"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Shop Our Merch
            </h2>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Self-contained 3D SealedPopupLetter with Christmas snow & zero broken images */}
              <div className="lg:col-span-5">
                <SealedPopupLetter
                  height="560px"
                  name="AWS SBG Shop"
                  issue="Event Day · 24 Dec 2026"
                  eyebrow="Christmas Drop"
                  headline="Shop Our Merch"
                  body="Scan the QR, upload your screenshot & enter your UTR."
                >
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('shop-registration-form')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="rounded-lg bg-[#2B5797] hover:bg-[#1B2C4E] px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow transition"
                  >
                    Open Order Form →
                  </button>
                </SealedPopupLetter>
              </div>

              {/* Order Form with Google Auth, Item Dropdown, QR, Cloudinary Screenshot & UTR */}
              <div
                id="shop-registration-form"
                className="lg:col-span-7 bg-[#0F1B33]/95 backdrop-blur-md border border-[#2B5797]/50 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5"
              >
                {confirmedOrder ? (
                  <div className="space-y-5 text-center">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-1 text-xs font-bold uppercase text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> Order Submitted
                    </div>

                    <div className="mx-auto w-48 rounded-2xl border-2 border-[#60A5FA] bg-white p-2.5 shadow-md">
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
                      <div className="flex justify-between">
                        <span className="text-[#8A9EBC]">Item</span>
                        <strong className="text-white">{confirmedOrder.itemName}</strong>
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
                        <strong className="uppercase text-amber-300">
                          {confirmedOrder.status}
                        </strong>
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
                  <div className="space-y-5">
                    {authErr && (
                      <p className="rounded-xl bg-red-500/15 border border-red-400/35 p-3 text-xs text-red-200">
                        {authErr}
                      </p>
                    )}

                    {authLoading ? (
                      <p className="text-xs text-[#60A5FA] font-semibold">
                        Checking Google session...
                      </p>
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
                      <form onSubmit={handleSubmitOrder} className="space-y-4">
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-2 text-xs">
                          <span className="truncate font-semibold text-emerald-200">
                            {user.email}
                          </span>
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="inline-flex items-center gap-1 shrink-0 font-bold text-red-300 hover:underline"
                          >
                            <LogOut className="h-3 w-3" /> Sign Out
                          </button>
                        </div>

                        {formErr && (
                          <p className="rounded-xl bg-red-500/15 border border-red-400/35 p-3 text-xs text-red-200">
                            {formErr}
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase text-[#D8E3F2]">
                              Full Name *
                            </label>
                            <input
                              required
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Your full name"
                              className="w-full rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3.5 py-2.5 text-xs text-white placeholder-[#8A9EBC] focus:border-[#60A5FA] focus:outline-none"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase text-[#D8E3F2]">
                              Registration Number *
                            </label>
                            <input
                              required
                              value={regNumber}
                              onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                              placeholder="e.g., 24BCE10303"
                              className="w-full rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3.5 py-2.5 text-xs font-mono uppercase text-white placeholder-[#8A9EBC] focus:border-[#60A5FA] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase text-[#D8E3F2]">
                            Email (Google Verified)
                          </label>
                          <input
                            readOnly
                            value={user.email}
                            className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-xs text-[#94A3B8]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase text-[#D8E3F2]">
                            Choose Item *
                          </label>
                          <select
                            value={selectedItemId}
                            onChange={(e) => setSelectedItemId(e.target.value)}
                            className="w-full rounded-xl bg-[#070D19] border border-[#2B5797]/50 px-3.5 py-2.5 text-xs font-semibold text-white focus:border-[#60A5FA] focus:outline-none"
                          >
                            {SHOP_ITEMS.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="rounded-2xl border border-[#2B5797]/40 bg-[#070D19] p-4 space-y-4">
                          <div className="flex flex-col sm:flex-row items-center gap-4">
                            <div className="w-36 shrink-0 rounded-xl bg-white p-2 shadow-sm">
                              <img
                                src={qrUrl}
                                alt="AWS SBG Payment QR Code"
                                className="w-full rounded-lg object-contain"
                              />
                            </div>
                            <div className="space-y-2 text-center sm:text-left">
                              <p className="text-xs font-bold uppercase tracking-wider text-[#60A5FA] flex items-center justify-center sm:justify-start gap-1.5">
                                <QrCode className="h-4 w-4" /> Scan &amp; Pay via UPI
                              </p>
                              <p className="font-mono text-xs font-black text-[#070D19] bg-white rounded-lg px-2.5 py-1 inline-block">
                                {upiId}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase text-[#D8E3F2]">
                              UPI Transaction ID / UTR *
                            </label>
                            <input
                              required
                              value={transactionRef}
                              onChange={(e) => setTransactionRef(e.target.value.toUpperCase())}
                              placeholder="e.g., 432918273645"
                              className="w-full rounded-xl bg-[#0F1B33] border border-[#2B5797]/50 px-3.5 py-2.5 text-xs font-mono uppercase text-white placeholder-[#8A9EBC] focus:border-[#60A5FA] focus:outline-none"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-[11px] font-bold uppercase text-[#D8E3F2] block">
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
                              <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={proofUrl}
                                    alt="Uploaded payment proof"
                                    className="h-12 w-12 rounded-lg object-cover border border-white/20 shrink-0"
                                  />
                                  <p className="truncate text-xs font-bold text-emerald-200">
                                    {proofFileName || 'Screenshot uploaded'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleRemoveProof}
                                  className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 shrink-0"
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
                                className="w-full flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#2B5797]/70 hover:border-[#60A5FA] bg-[#0F1B33] px-4 py-5 text-xs font-semibold text-[#D8E3F2] transition disabled:opacity-60"
                              >
                                <Upload className="h-5 w-5 text-[#60A5FA]" />
                                <span>
                                  {uploadingProof
                                    ? 'Uploading...'
                                    : 'Upload PNG, JPG, or WEBP (max 5 MB)'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting || uploadingProof}
                          className="w-full rounded-xl bg-[#60A5FA] hover:bg-[#93C5FD] disabled:opacity-60 py-3.5 text-xs font-black uppercase tracking-wider text-[#070D19] shadow-md transition"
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
                        <div className="space-y-1.5 max-h-36 overflow-y-auto">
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
          </section>
        )}
      </main>

      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default ShopPage;
