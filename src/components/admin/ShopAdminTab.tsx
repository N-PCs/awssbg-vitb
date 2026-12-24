import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Lock,
  Power,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { exportShopOrdersSheet } from '../../lib/exports';
import { SHOP_ITEMS, calculateShopAvailability, formatInr } from '../../shared/shopCatalog';
import { isValidCloudinaryProofUrl } from '../../shared/validators';
import type { ShopOrderRecord, ShopOrderStatus, SystemSettings } from '../../shared/types';

interface Props {
  isSuperAdmin: boolean;
  isReadOnly: boolean;
  settings: SystemSettings;
  orders: ShopOrderRecord[];
  onSettingsUpdated: (s: SystemSettings) => void;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

const statusCls: Record<ShopOrderStatus, string> = {
  pending: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  confirmed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  collected: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  cancelled: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
};

export const ShopAdminTab: React.FC<Props> = ({
  isSuperAdmin,
  isReadOnly,
  settings,
  orders,
  onSettingsUpdated,
  onRefresh,
  onStatus,
  onError,
}) => {
  const [search, setSearch] = useState('');
  const [itemFilter, setItemFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toggling, setToggling] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewOrder, setPreviewOrder] = useState<ShopOrderRecord | null>(null);
  const [optimisticShopOpen, setOptimisticShopOpen] = useState<boolean | null>(null);
  const [optimisticStatuses, setOptimisticStatuses] = useState<Record<string, ShopOrderStatus>>({});

  const isShopOpen = optimisticShopOpen !== null ? optimisticShopOpen : Boolean(settings.isShopOpen);

  const effectiveOrders = useMemo(
    () =>
      orders.map((o) =>
        optimisticStatuses[o.id] ? { ...o, status: optimisticStatuses[o.id] } : o
      ),
    [orders, optimisticStatuses]
  );

  const dupUtrs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of effectiveOrders) {
      if (o.status === 'cancelled') continue;
      const utr = (o.transactionRef || '').trim().toUpperCase();
      if (utr) counts.set(utr, (counts.get(utr) || 0) + 1);
    }
    const set = new Set<string>();
    for (const [utr, c] of counts.entries()) {
      if (c > 1) set.add(utr);
    }
    return set;
  }, [effectiveOrders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return effectiveOrders.filter((o) => {
      if (itemFilter && !(o.itemId || '').split(',').map((s) => s.trim()).includes(itemFilter)) {
        return false;
      }
      if (statusFilter && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (o.orderCode || '').toLowerCase().includes(q) ||
        (o.fullName || '').toLowerCase().includes(q) ||
        (o.email || '').toLowerCase().includes(q) ||
        (o.regNumber || '').toLowerCase().includes(q) ||
        (o.itemName || '').toLowerCase().includes(q) ||
        (o.transactionRef || '').toLowerCase().includes(q)
      );
    });
  }, [effectiveOrders, search, itemFilter, statusFilter]);

  const stats = useMemo(() => {
    const activeOrders = effectiveOrders.filter((o) => o.status !== 'cancelled');
    const verifiedRevenue = effectiveOrders
      .filter((o) => o.status === 'confirmed' || o.status === 'collected')
      .reduce((sum, o) => sum + Number(o.totalInr || 0), 0);
    const expectedRevenue = activeOrders.reduce((sum, o) => sum + Number(o.totalInr || 0), 0);
    return {
      total: effectiveOrders.length,
      pending: effectiveOrders.filter((o) => o.status === 'pending').length,
      confirmed: effectiveOrders.filter((o) => o.status === 'confirmed').length,
      collected: effectiveOrders.filter((o) => o.status === 'collected').length,
      duplicateUtrs: dupUtrs.size,
      verifiedRevenue,
      expectedRevenue,
    };
  }, [effectiveOrders, dupUtrs]);

  const stockAvailability = useMemo(
    () => calculateShopAvailability(effectiveOrders),
    [effectiveOrders]
  );

  const limitedItems = useMemo(
    () => SHOP_ITEMS.filter((item) => typeof item.stockLimit === 'number'),
    []
  );

  const handleToggleShop = async () => {
    if (!isSuperAdmin || toggling) return;
    const nextOpen = !isShopOpen;
    setOptimisticShopOpen(nextOpen);
    setToggling(true);
    try {
      const updated = await apiClient.updateSettings({
        isShopOpen: nextOpen,
      });
      onSettingsUpdated(updated);
      onStatus(
        nextOpen
          ? 'Merchandise Shop orders are now LIVE — students can submit orders with UTR & payment screenshot!'
          : 'Merchandise Shop orders are now LOCKED — students can still view items, but cannot order.'
      );
    } catch (err: any) {
      setOptimisticShopOpen(null);
      onError(err?.message || 'Failed to toggle shop ordering status.');
    } finally {
      setOptimisticShopOpen(null);
      setToggling(false);
    }
  };

  const handleStatusChange = async (order: ShopOrderRecord, nextStatus: ShopOrderStatus) => {
    if (!isSuperAdmin || isReadOnly) return;
    setOptimisticStatuses((prev) => ({ ...prev, [order.id]: nextStatus }));
    setBusyId(order.id);
    try {
      await apiClient.updateShopOrder(order.id, { status: nextStatus });
      onStatus(`Updated ${order.orderCode} to "${nextStatus}".`);
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed to update order status.');
    } finally {
      setOptimisticStatuses((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      setBusyId(null);
    }
  };

  const handleDeleteOrder = async (order: ShopOrderRecord) => {
    if (!isSuperAdmin || isReadOnly) return;
    if (!window.confirm(`Delete order ${order.orderCode} (${order.fullName})?`)) return;
    setBusyId(order.id);
    try {
      await apiClient.deleteShopOrder(order.id);
      onStatus(`Deleted shop order ${order.orderCode}.`);
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed to delete shop order.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Dedicated Shop ON/OFF Switch */}
      <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div
            className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
              isShopOpen
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {isShopOpen ? <ShoppingBag className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className="text-2xl text-[#1B2C4E] dark:text-[#E6EEF9] uppercase tracking-wider"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                AWS Merch Shop Console
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                  isShopOpen
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                }`}
              >
                {isShopOpen ? 'LIVE — Orders Open' : 'LOCKED — Preview Only'}
              </span>
            </div>
            <p className="text-xs text-[#232F3E]/75 dark:text-[#CBD5E1]/75 mt-0.5">
              Toggle merchandise ordering ON on Event Day. Verify UTRs &amp; payment screenshots
              before marking orders confirmed.
            </p>
          </div>
        </div>

        {isSuperAdmin && !isReadOnly && (
          <button
            type="button"
            disabled={toggling}
            onClick={handleToggleShop}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-md transition ${
              isShopOpen
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            <Power className="w-4 h-4" />
            {toggling
              ? 'Updating...'
              : isShopOpen
                ? 'Turn OFF Shop Orders'
                : 'Turn ON Shop Orders'}
          </button>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC]">Total Orders</p>
          <p className="text-2xl font-black text-[#1B2C4E] dark:text-[#E6EEF9] mt-1">{stats.total}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-amber-600">Pending Review</p>
          <p className="text-2xl font-black text-amber-700 dark:text-amber-300 mt-1">{stats.pending}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Verified</p>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">{stats.confirmed}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-indigo-600">Collected</p>
          <p className="text-2xl font-black text-indigo-700 dark:text-indigo-300 mt-1">{stats.collected}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Verified Revenue</p>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
            {formatInr(stats.verifiedRevenue)}
          </p>
          <p className="text-[10px] text-[#8A9EBC] mt-0.5">
            Pipeline: {formatInr(stats.expectedRevenue)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-red-600">Duplicate UTRs</p>
          <p className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">{stats.duplicateUtrs}</p>
        </div>
      </div>

      {/* Limited Stock Capacity Tracker */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {limitedItems.map((item) => {
          const avail = stockAvailability[item.id];
          const pct =
            avail.limit && avail.limit > 0
              ? Math.min(100, Math.round((avail.sold / avail.limit) * 100))
              : 0;
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3.5 bg-white dark:bg-[#111B2E] ${
                avail.soldOut
                  ? 'border-red-500/45'
                  : 'border-[#D8E3F2] dark:border-[#243554]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-[#1B2C4E] dark:text-[#E6EEF9] truncate">
                  {item.name}
                </p>
                {avail.soldOut ? (
                  <span className="shrink-0 rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-black uppercase text-white">
                    Sold Out
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-700 dark:text-emerald-300">
                    {avail.remaining} left
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-lg font-black text-[#1B2C4E] dark:text-[#E6EEF9]">
                {avail.sold} / {avail.limit}
                <span className="ml-1.5 text-[10px] font-sans font-semibold text-[#8A9EBC]">
                  claimed (excl. cancelled)
                </span>
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#D8E3F2] dark:bg-[#1E293B]">
                <div
                  className={`h-full rounded-full transition-all ${
                    avail.soldOut
                      ? 'bg-red-500'
                      : pct >= 70
                        ? 'bg-amber-500'
                        : 'bg-[#2B5797] dark:bg-[#60A5FA]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters & Excel Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <input
            placeholder="Search code, name, email, reg no, UTR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9] placeholder-[#8A9EBC] w-full sm:w-64"
          />
          <select
            value={itemFilter}
            onChange={(e) => setItemFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
          >
            <option value="">All Items</option>
            {SHOP_ITEMS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#111B2E] border border-[#8A9EBC]/50 dark:border-[#334A6E] text-xs text-[#1B2C4E] dark:text-[#E6EEF9]"
          >
            <option value="">All Statuses</option>
            {(['pending', 'confirmed', 'collected', 'cancelled'] as const).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => exportShopOrdersSheet(filtered)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-xs font-bold text-white transition"
        >
          <Download className="w-3.5 h-3.5" /> Export Shop XLSX ({filtered.length})
        </button>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-xl shadow-sm">
        <table className="w-full text-left text-xs min-w-[860px]">
          <thead className="bg-[#D8E3F2]/60 dark:bg-[#162238] text-[#1B2C4E] dark:text-[#E6EEF9] uppercase border-b border-[#D8E3F2] dark:border-[#243554]">
            <tr>
              <th className="p-3">Order Code</th>
              <th className="p-3">Student</th>
              <th className="p-3">Reg No</th>
              <th className="p-3">Items</th>
              <th className="p-3">Total</th>
              <th className="p-3">Payment Proof &amp; UTR</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8E3F2] dark:divide-[#243554]">
            {filtered.map((o) => {
              const utrKey = (o.transactionRef || '').trim().toUpperCase();
              const isDupUtr = utrKey && dupUtrs.has(utrKey);
              return (
                <tr key={o.id} className="align-top">
                  <td className="p-3 font-mono font-bold text-[#2B5797] dark:text-[#60A5FA]">
                    {o.orderCode}
                    <span className="block text-[10px] font-normal text-[#8A9EBC]">
                      {new Date(o.createdAt).toLocaleString()}
                    </span>
                  </td>
                  <td className="p-3">
                    <p className="font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">{o.fullName}</p>
                    <p className="text-[11px] text-[#8A9EBC]">{o.email}</p>
                  </td>
                  <td className="p-3 font-mono font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                    {o.regNumber}
                  </td>
                  <td className="p-3 font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                    <p>{o.itemName}</p>
                    <p className="text-[10px] font-normal text-[#8A9EBC]">
                      {o.quantity} unit{o.quantity === 1 ? '' : 's'}
                    </p>
                  </td>
                  <td className="p-3 font-mono font-black text-[#1B2C4E] dark:text-emerald-300 whitespace-nowrap">
                    {o.totalInr > 0 ? formatInr(o.totalInr) : '—'}
                  </td>
                  <td className="p-3 space-y-1">
                    {o.paymentProofUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewOrder(o)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D8E3F2]/75 dark:bg-[#1E293B] text-[#2B5797] dark:text-[#60A5FA] text-[10px] font-bold hover:underline"
                      >
                        <Eye className="w-3 h-3" /> View Screenshot
                      </button>
                    ) : (
                      <span className="text-[10px] text-red-600">Missing proof</span>
                    )}
                    <p className="font-mono text-[10px] text-[#232F3E]/85 dark:text-[#CBD5E1]">
                      UTR: {o.transactionRef || '-'}
                    </p>
                    {isDupUtr && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-500/15 text-red-700 dark:text-red-300 text-[9px] font-black uppercase">
                        <AlertTriangle className="w-2.5 h-2.5" /> Duplicate UTR
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${statusCls[o.status]}`}
                    >
                      {o.status === 'confirmed' && <CheckCircle2 className="w-3 h-3" />}
                      {o.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {isSuperAdmin && !isReadOnly ? (
                      <div className="flex items-center gap-2">
                        <select
                          disabled={busyId === o.id}
                          value={o.status}
                          onChange={(e) => handleStatusChange(o, e.target.value as ShopOrderStatus)}
                          className="px-2 py-1 rounded-lg bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E] text-[10px] font-bold text-[#1B2C4E] dark:text-[#E6EEF9]"
                        >
                          <option value="pending">pending</option>
                          <option value="confirmed">confirmed</option>
                          <option value="collected">collected</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                        <button
                          type="button"
                          disabled={busyId === o.id}
                          onClick={() => handleDeleteOrder(o)}
                          className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300"
                          title="Delete order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[#8A9EBC]">Read-only</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-6 text-center text-[#8A9EBC]">
                  No merchandise orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Payment Screenshot Lightbox */}
      {previewOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOrder(null);
          }}
        >
          <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#1B2C4E] dark:text-[#E6EEF9]">
                  Payment Proof — {previewOrder.fullName} ({previewOrder.orderCode})
                </h4>
                <p className="text-xs text-[#8A9EBC] font-mono">
                  {previewOrder.itemName}
                  {previewOrder.totalInr > 0 ? ` • Amount: ${formatInr(previewOrder.totalInr)}` : ''}
                  {' '}• UTR: {previewOrder.transactionRef || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOrder(null)}
                className="p-1.5 rounded-full bg-[#F8FAFD] dark:bg-[#0B1220] border border-[#D8E3F2] dark:border-[#334A6E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#0B1220] rounded-xl overflow-hidden flex items-center justify-center max-h-[60dvh]">
              {isValidCloudinaryProofUrl(previewOrder.paymentProofUrl) ? (
                <img
                  src={previewOrder.paymentProofUrl}
                  alt={`Payment screenshot for ${previewOrder.fullName}`}
                  className="max-h-[60dvh] w-auto object-contain"
                />
              ) : (
                <p className="p-6 text-xs text-red-400">Blocked untrusted payment proof URL.</p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {isValidCloudinaryProofUrl(previewOrder.paymentProofUrl) ? (
                <a
                  href={previewOrder.paymentProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2B5797] dark:text-[#60A5FA] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open Original Screenshot
                </a>
              ) : (
                <span className="text-xs text-red-500">Invalid proof URL</span>
              )}
              {isSuperAdmin && !isReadOnly && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await handleStatusChange(previewOrder, 'confirmed');
                      setPreviewOrder(null);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Verify Order
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleStatusChange(previewOrder, 'pending');
                      setPreviewOrder(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-bold"
                  >
                    Keep Pending
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
