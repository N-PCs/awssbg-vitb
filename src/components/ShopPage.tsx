import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  Trash2,
  Upload,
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
  const [letterOpened, setLetterOpened] = useState(false);

  const selectedItem = getShopItemById(selectedItemId) || SHOP_ITEMS[0];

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
        // ignore if user has no orders yet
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
    if (!proofUrl) {
      setFormErr('Please upload your payment screenshot before submitting.');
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

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
            <button
              type="button"
              onClick={() => scrollToOrderForm()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B2C4E] hover:bg-[#2B5797] px-5 py-2.5 text-white transition"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {isShopOpen ? 'Order Merchandise' : 'Opens on Event Day'}
            </button>
          </div>
        </section>

        {/* Holographic Merch Cards Grid — IMAGE + TITLE ONLY, hugging each image's exact aspect ratio */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#D8E3F2] pb-3">
            <h2
              className="text-3xl uppercase tracking-wider text-[#1B2C4E]"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              The Collection
            </h2>
            <span className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center gap-1">
              <Flame className="h-3.5 w-3.5" /> Exclusive Event-Day Drop
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
            {SHOP_ITEMS.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#D8E3F2] rounded-3xl p-4 shadow-sm hover:shadow-xl hover:shadow-[#1B2C4E]/10 transition-shadow flex flex-col gap-3.5"
              >
                <HoloCard
                  tilt={12}
                  foil={0.62}
                  aspectRatio={`${item.width} / ${item.height}`}
                  className="w-full"
                >
                  <div
                    className="size-full p-2"
                    style={{ background: item.tone }}
                  >
                    <img
                      data-holo-window
                      src={item.image}
                      alt={item.alt}
                      draggable={false}
                      className="size-full rounded-xl object-cover"
                    />
                  </div>
                </HoloCard>

                <h3 className="text-lg font-black text-[#1B2C4E] text-center leading-tight px-1">
                  {item.name}
                </h3>

                {isShopOpen && (
                  <button
                    type="button"
                    onClick={() => scrollToOrderForm(item.id)}
                    className="w-full rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] py-2.5 text-xs font-bold uppercase tracking-wider text-white transition"
                  >
                    Select &amp; Order
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Order Section: Sealed 3D Popup Letter + Complete Registration Form with QR, Screenshot Upload & UTR */}
        <section id="shop-order-section" className="scroll-mt-24 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2
              className="text-4xl uppercase tracking-wider text-[#1B2C4E]"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              Reserve Your Merch
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive 3D SealedPopupLetter */}
            <div className="lg:col-span-5">
              <SealedPopupLetter
                height="560px"
                name="AWS SBG Shop"
                issue="Community Day · 2026"
                eyebrow={isShopOpen ? 'Orders Live Now' : 'Event Day Drop'}
                headline={isShopOpen ? 'Your Loot Awaits' : 'Sealed Until Event Day'}
                body={
                  isShopOpen
                    ? 'Sign in with Google, scan the QR, upload your payment screenshot & enter your UTR.'
                    : 'Merchandise preview is live. Ordering unlocks on Event Day.'
                }
                onOpenChange={setLetterOpened}
              >
                <div className="flex flex-col items-center justify-center gap-2 px-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1B2C4E]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1B2C4E]">
                    {isShopOpen ? 'Google Auth Required' : 'Preview Mode'}
                  </span>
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
                  Letter unsealed! Complete the order form beside this letter.
                </p>
              )}
            </div>

            {/* Order Registration Form OR Locked Preview OR Confirmed Receipt */}
            <div
              id="shop-registration-form"
              className="lg:col-span-7 bg-white border border-[#D8E3F2] rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-6"
            >
              {!isShopOpen ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-14">
                  <div className="h-14 w-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700">
                    <Lock className="h-7 w-7" />
                  </div>
                  <h3
                    className="text-3xl uppercase tracking-wider text-[#1B2C4E]"
                    style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  >
                    Shop Orders Locked Until Event Day
                  </h3>
                  <div className="w-full max-w-sm rounded-2xl bg-[#F8FAFD] border border-[#D8E3F2] p-4 text-xs text-left space-y-1.5">
                    <p className="font-bold text-[#1B2C4E] uppercase tracking-wider text-[10px]">
                      Required When Orders Open
                    </p>
                    <p className="text-[#232F3E]/80">• Google Account sign-in</p>
                    <p className="text-[#232F3E]/80">• Name, Email, Reg Number &amp; Item selection</p>
                    <p className="text-[#232F3E]/80">• UPI QR Payment, Screenshot Upload &amp; UTR</p>
                  </div>
                </div>
              ) : confirmedOrder ? (
                <div className="space-y-5 text-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-1 text-xs font-bold uppercase text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Order Submitted for Verification
                  </div>

                  <div className="mx-auto w-48 rounded-2xl border-2 border-[#2B5797] bg-[#F8FAFD] p-2.5 shadow-md">
                    <img
                      src={qrUrl}
                      alt="AWS SBG Payment QR Code"
                      className="w-full rounded-xl object-contain"
                    />
                    <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-mono font-bold text-[#1B2C4E]">
                      <QrCode className="h-3 w-3 text-[#2B5797]" /> {upiId}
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
                      <strong className="text-[#1B2C4E]">{confirmedOrder.itemName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8A9EBC]">Student</span>
                      <strong className="text-[#1B2C4E]">
                        {confirmedOrder.fullName} ({confirmedOrder.regNumber})
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8A9EBC]">UTR / Txn Ref</span>
                      <strong className="font-mono text-[#1B2C4E]">
                        {confirmedOrder.transactionRef}
                      </strong>
                    </div>
                    <div className="flex justify-between border-t border-[#D8E3F2] pt-1.5">
                      <span className="text-[#8A9EBC]">Status</span>
                      <strong className="uppercase text-amber-700">{confirmedOrder.status}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmedOrder(null)}
                    className="w-full rounded-xl bg-[#1B2C4E] hover:bg-[#2B5797] py-2.5 text-xs font-bold uppercase tracking-wider text-white transition"
                  >
                    Place Another Order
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
                  </div>

                  {authErr && (
                    <p className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-700">
                      {authErr}
                    </p>
                  )}

                  {authLoading ? (
                    <p className="text-xs text-[#2B5797] font-semibold">Checking Google session...</p>
                  ) : !user ? (
                    <div className="rounded-2xl bg-[#F8FAFD] border border-[#D8E3F2] p-6 text-center space-y-4">
                      <p className="text-xs text-[#232F3E]/80">
                        Sign in with Google to access the merchandise order form.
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
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Payment QR + Screenshot Upload + UTR Verification */}
                      <div className="rounded-2xl border border-[#2B5797]/30 bg-[#F8FAFD] p-4 space-y-4">
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <div className="w-36 shrink-0 rounded-xl border border-[#D8E3F2] bg-white p-2 shadow-sm">
                            <img
                              src={qrUrl}
                              alt="AWS SBG Payment QR Code"
                              className="w-full rounded-lg object-contain"
                            />
                          </div>
                          <div className="space-y-2 text-center sm:text-left">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#2B5797] flex items-center justify-center sm:justify-start gap-1.5">
                              <QrCode className="h-4 w-4" /> Scan &amp; Pay via UPI
                            </p>
                            <p className="font-mono text-xs font-black text-[#1B2C4E] bg-white border border-[#D8E3F2] rounded-lg px-2.5 py-1 inline-block">
                              {upiId}
                            </p>
                            <p className="text-[11px] text-[#475569]">
                              Upload the payment receipt screenshot (with UTR visible) and enter the
                              exact UTR below for verification.
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold uppercase text-[#1B2C4E]">
                            UPI Transaction ID / UTR *
                          </label>
                          <input
                            required
                            value={transactionRef}
                            onChange={(e) => setTransactionRef(e.target.value.toUpperCase())}
                            placeholder="e.g., 432918273645"
                            className="w-full rounded-xl bg-white border border-[#8A9EBC]/50 px-3.5 py-2.5 text-xs font-mono uppercase text-[#1B2C4E] focus:border-[#2B5797] focus:outline-none"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[11px] font-bold uppercase text-[#1B2C4E] block">
                            Upload Payment Screenshot *
                          </label>

                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleProofUpload}
                            className="hidden"
                          />

                          {proofUrl ? (
                            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-2.5">
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={proofUrl}
                                  alt="Uploaded payment proof"
                                  className="h-12 w-12 rounded-lg object-cover border border-[#D8E3F2] shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-emerald-800">
                                    {proofFileName || 'Payment screenshot uploaded'}
                                  </p>
                                  <p className="text-[10px] text-emerald-700">Ready for verification</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleRemoveProof}
                                className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-700 shrink-0"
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
                              className="w-full flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#8A9EBC]/70 hover:border-[#2B5797] bg-white px-4 py-5 text-xs font-semibold text-[#1B2C4E] transition disabled:opacity-60"
                            >
                              <Upload className="h-5 w-5 text-[#2B5797]" />
                              <span>
                                {uploadingProof
                                  ? 'Uploading screenshot...'
                                  : 'Click to upload PNG, JPG, or WEBP (max 5 MB)'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || uploadingProof}
                        className="w-full rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] disabled:opacity-60 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-md transition"
                      >
                        {submitting ? 'Submitting Order...' : 'Submit Order for Verification'}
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
      </main>

      <SiteFooter onNavigate={onNavigate} />
    </div>
  );
};

export default ShopPage;
