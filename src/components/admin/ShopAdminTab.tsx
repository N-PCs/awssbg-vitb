import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  Power,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { exportShopOrdersSheet } from '../../lib/exports';
import { SHOP_ITEMS } from '../../shared/shopCatalog';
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

  const isShopOpen = Boolean(settings.isShopOpen);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (itemFilter && o.itemId !== itemFilter) return false;
      if (statusFilter && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.fullName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.regNumber.toLowerCase().includes(q) ||
        o.itemName.toLowerCase().includes(q)
      );
    });
  }, [orders, search, itemFilter, statusFilter]);

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'cancelled');
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === 'pending').length,
      confirmed: orders.filter((o) => o.status === 'confirmed').length,
      collected: orders.filter((o) => o.status === 'collected').length,
      totalUnits: active.reduce((sum, o) => sum + o.quantity, 0),
      projectedRevenue: active.reduce((sum, o) => sum + o.totalInr, 0),
    };
  }, [orders]);

  const handleToggleShop = async () => {
    if (!isSuperAdmin || toggling) return;
    setToggling(true);
    try {
      const nextOpen = !isShopOpen;
      const updated = await apiClient.updateSettings({
        isShopOpen: nextOpen,
      });
      onSettingsUpdated(updated);
      onStatus(
        nextOpen
          ? 'Merchandise Shop orders are now LIVE — students can submit details and receive QR codes!'
          : 'Merchandise Shop orders are now LOCKED — students can still preview items, but cannot order.'
      );
    } catch (err: any) {
      onError(err?.message || 'Failed to toggle shop ordering status.');
    } finally {
      setToggling(false);
    }
  };

  const handleStatusChange = async (order: ShopOrderRecord, nextStatus: ShopOrderStatus) => {
    if (!isSuperAdmin || isReadOnly) return;
    setBusyId(order.id);
    try {
      await apiClient.updateShopOrder(order.id, { status: nextStatus });
      onStatus(`Updated ${order.orderCode} to "${nextStatus}".`);
      await onRefresh();
    } catch (err: any) {
      onError(err?.message || 'Failed to update order status.');
    } finally {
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
              When OFF, students can browse all holographic merchandise cards on <code>/shop</code>{' '}
              but cannot submit orders until you turn it ON on Event Day.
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
          <p className="text-[10px] font-bold uppercase text-amber-600">Pending</p>
          <p className="text-2xl font-black text-amber-700 dark:text-amber-300 mt-1">{stats.pending}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Confirmed</p>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">{stats.confirmed}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-indigo-600">Collected</p>
          <p className="text-2xl font-black text-indigo-700 dark:text-indigo-300 mt-1">{stats.collected}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC]">Units Ordered</p>
          <p className="text-2xl font-black text-[#2B5797] dark:text-[#60A5FA] mt-1">{stats.totalUnits}</p>
        </div>
        <div className="bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-4 rounded-xl">
          <p className="text-[10px] font-bold uppercase text-[#8A9EBC]">Order Value</p>
          <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
            ₹{stats.projectedRevenue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Filters & Excel Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <input
            placeholder="Search code, name, email, reg no, item..."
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
        <table className="w-full text-left text-xs min-w-[820px]">
          <thead className="bg-[#D8E3F2]/60 dark:bg-[#162238] text-[#1B2C4E] dark:text-[#E6EEF9] uppercase border-b border-[#D8E3F2] dark:border-[#243554]">
            <tr>
              <th className="p-3">Order Code</th>
              <th className="p-3">Student</th>
              <th className="p-3">Reg No</th>
              <th className="p-3">Item &amp; Qty</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8E3F2] dark:divide-[#243554]">
            {filtered.map((o) => (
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
                <td className="p-3">
                  <p className="font-semibold text-[#1B2C4E] dark:text-[#E6EEF9]">
                    {o.itemName}
                    {o.size ? ` (${o.size})` : ''}
                  </p>
                  <p className="text-[11px] text-[#8A9EBC]">
                    Qty: {o.quantity} × ₹{o.unitPriceInr}
                  </p>
                </td>
                <td className="p-3 font-black text-emerald-700 dark:text-emerald-300">
                  ₹{o.totalInr}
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
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[#8A9EBC]">
                  No merchandise orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
