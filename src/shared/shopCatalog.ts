export interface ShopItem {
  id: string;
  name: string;
  /** Unit price in INR */
  priceInr: number;
  /** Optional MRP / combined individual price for combos */
  compareAtPriceInr?: number;
  /** Optional highlight badge shown on the card */
  badge?: string;
  /** Optional total stock limit across all non-cancelled orders (undefined = unlimited) */
  stockLimit?: number;
  /** Short subtitle or bundle contents */
  description?: string;
  /** Included item IDs when this item is a combo bundle */
  bundleItemIds?: readonly string[];
  image: string;
  alt: string;
  /** Natural pixel dimensions so HoloCard box hugs the image cleanly */
  width: number;
  height: number;
  /** 'cover' for full-bleed photos, 'contain' for studio product cutouts */
  fit: 'cover' | 'contain';
  /** Deep black / midnight blue frame so holographic foil pops */
  tone: string;
  /** Optional inner frame bg for cutout products */
  imgBg: string;
  ink: string;
  sortOrder: number;
}

export interface ShopOrderSelection {
  itemId: string;
  quantity: number;
}

export interface ShopOrderLineItem {
  itemId: string;
  itemName: string;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export const COMBO_COMPONENT_IDS: readonly string[] = [
  'aws-desk-mat',
  'aws-pen',
  'aws-keychain',
  'aws-event-notepad',
  'aws-paper-bag',
] as const;

export const SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: 'aws-builder-combo',
    name: 'AWS Builder Combo',
    priceInr: 399,
    compareAtPriceInr: 420,
    badge: 'Combo · Save ₹21',
    stockLimit: 5,
    description: 'Desk Mat + Pen + New Keychain + Notepad + Paper Bag',
    bundleItemIds: COMBO_COMPONENT_IDS,
    image: '/goodies/builder-combo.jpg',
    alt: 'AWS Builder Combo featuring desk mat, pen, new purple AWS VIT Bhopal keychain, notepad, and paper bag',
    width: 1152,
    height: 864,
    fit: 'cover',
    tone: 'linear-gradient(145deg, #0B1933 0%, #1E3A6E 100%)',
    imgBg: '#070D19',
    ink: '#F8FAFD',
    sortOrder: 1,
  },
  {
    id: 'aws-desk-mat',
    name: 'AWS Desk Mat',
    priceInr: 300,
    stockLimit: 10,
    image: '/goodies/desk-mat.jpeg',
    alt: 'AWS Student Builder Group extended desk mat',
    width: 1600,
    height: 900,
    fit: 'cover',
    tone: 'linear-gradient(145deg, #070D19 0%, #102446 100%)',
    imgBg: '#070D19',
    ink: '#F8FAFD',
    sortOrder: 2,
  },
  {
    id: 'aws-keychain',
    name: 'AWS Keychain (New)',
    priceInr: 50,
    stockLimit: 10,
    image: '/goodies/keychain.png',
    alt: 'AWS Student Builder Group VIT Bhopal new custom keychain',
    width: 252,
    height: 168,
    fit: 'contain',
    tone: 'linear-gradient(145deg, #060B15 0%, #162E57 100%)',
    imgBg: '#FFFFFF',
    ink: '#F8FAFD',
    sortOrder: 3,
  },
  {
    id: 'aws-keychain-old',
    name: 'AWS Keychain (Old)',
    priceInr: 25,
    stockLimit: 0,
    image: '/goodies/keychain-old.jpg',
    alt: 'Round white AWS logo keychain with silver chain (Sold Out)',
    width: 1152,
    height: 864,
    fit: 'cover',
    tone: 'linear-gradient(145deg, #060B15 0%, #142B52 100%)',
    imgBg: '#0A1324',
    ink: '#F8FAFD',
    sortOrder: 4,
  },
  {
    id: 'aws-event-notepad',
    name: 'Community Day Notepad',
    priceInr: 25,
    image: '/goodies/notepad.jpg',
    alt: 'Spiral-bound AWS Student Community Day Bhopal notepad',
    width: 1152,
    height: 864,
    fit: 'cover',
    tone: 'linear-gradient(145deg, #081224 0%, #173668 100%)',
    imgBg: '#081224',
    ink: '#F8FAFD',
    sortOrder: 5,
  },
  {
    id: 'aws-paper-bag',
    name: 'AWS Paper Bag',
    priceInr: 25,
    image: '/goodies/paper-bag.jpg',
    alt: 'AWS Builder Community kraft paper bag',
    width: 1152,
    height: 864,
    fit: 'cover',
    tone: 'linear-gradient(145deg, #080E1B 0%, #152D55 100%)',
    imgBg: '#0B1220',
    ink: '#F8FAFD',
    sortOrder: 6,
  },
  {
    id: 'aws-pen',
    name: 'AWS Pen',
    priceInr: 20,
    image: '/goodies/pen.jpg',
    alt: 'Black AWS click ballpoint pen',
    width: 1152,
    height: 864,
    fit: 'cover',
    tone: 'linear-gradient(145deg, #050911 0%, #0F2B56 100%)',
    imgBg: '#050911',
    ink: '#F8FAFD',
    sortOrder: 7,
  },
] as const;

export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}

export const MAX_QTY_PER_ITEM = 10;
export const MAX_TOTAL_ORDER_QTY = 50;

export function calculateShopOrder(
  selections: readonly ShopOrderSelection[]
): {
  lines: ShopOrderLineItem[];
  invalidItemIds: string[];
  totalQuantity: number;
  totalInr: number;
  formattedSummary: string;
} {
  const qtyByItem = new Map<string, number>();
  const invalidSet = new Set<string>();
  for (const raw of selections) {
    const id = String(raw?.itemId || '').trim();
    if (!id) continue;
    const item = getShopItemById(id);
    if (!item) {
      invalidSet.add(id);
      continue;
    }
    const qty = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(qty) || qty <= 0) continue;
    const nextQty = Math.min(MAX_QTY_PER_ITEM, (qtyByItem.get(id) || 0) + qty);
    qtyByItem.set(id, nextQty);
  }

  const lines: ShopOrderLineItem[] = [];
  let totalQuantity = 0;
  let totalInr = 0;

  for (const [id, quantity] of qtyByItem.entries()) {
    const item = getShopItemById(id);
    if (!item) continue;
    const lineTotalInr = item.priceInr * quantity;
    lines.push({
      itemId: item.id,
      itemName: item.name,
      quantity,
      unitPriceInr: item.priceInr,
      lineTotalInr,
    });
    totalQuantity += quantity;
    totalInr += lineTotalInr;
  }

  const formattedSummary = lines
    .map((l) => (l.quantity > 1 ? `${l.itemName} ×${l.quantity}` : l.itemName))
    .join(', ');

  return {
    lines,
    invalidItemIds: Array.from(invalidSet),
    totalQuantity,
    totalInr,
    formattedSummary,
  };
}

export function formatInr(amount: number): string {
  return `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}

export interface ShopItemAvailability {
  sold: number;
  limit: number | null;
  remaining: number | null;
  soldOut: boolean;
}

export type ShopAvailabilityMap = Record<string, ShopItemAvailability>;

export interface ShopOrderLike {
  status?: string;
  items?: ReadonlyArray<{ itemId?: string; item_id?: string; quantity?: number }>;
  itemId?: string;
  item_id?: string;
  quantity?: number;
}

export function getShopItemLimit(itemId: string): number | null {
  const item = getShopItemById(itemId);
  return typeof item?.stockLimit === 'number' && item.stockLimit >= 0 ? item.stockLimit : null;
}

export function extractOrderItemQuantities(
  order: ShopOrderLike
): Array<{ itemId: string; quantity: number }> {
  if (order.status === 'cancelled') return [];
  const rawItems = Array.isArray(order.items) ? order.items : [];
  if (rawItems.length > 0) {
    const out: Array<{ itemId: string; quantity: number }> = [];
    for (const entry of rawItems) {
      const id = String(entry?.itemId ?? entry?.item_id ?? '').trim();
      const qty = Math.floor(Number(entry?.quantity ?? 0));
      if (id && Number.isFinite(qty) && qty > 0) {
        out.push({ itemId: id, quantity: qty });
      }
    }
    if (out.length > 0) return out;
  }
  const legacyIds = String(order.itemId ?? order.item_id ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (legacyIds.length === 0) return [];
  if (legacyIds.length === 1) {
    const qty = Math.max(1, Math.floor(Number(order.quantity ?? 1) || 1));
    return [{ itemId: legacyIds[0], quantity: qty }];
  }
  return legacyIds.map((id) => ({ itemId: id, quantity: 1 }));
}

export function calculateShopAvailability(
  orders: ReadonlyArray<ShopOrderLike>
): ShopAvailabilityMap {
  const soldByItem = new Map<string, number>();
  for (const order of orders) {
    for (const { itemId, quantity } of extractOrderItemQuantities(order)) {
      soldByItem.set(itemId, (soldByItem.get(itemId) || 0) + quantity);
    }
  }
  const map: ShopAvailabilityMap = {};
  for (const item of SHOP_ITEMS) {
    const sold = soldByItem.get(item.id) || 0;
    const limit = typeof item.stockLimit === 'number' ? item.stockLimit : null;
    const remaining = limit === null ? null : Math.max(0, limit - sold);
    map[item.id] = {
      sold,
      limit,
      remaining,
      soldOut: limit !== null && sold >= limit,
    };
  }
  return map;
}

export function getMaxAllowedQtyForItem(
  itemId: string,
  availability?: ShopAvailabilityMap | null
): number {
  const limit = getShopItemLimit(itemId);
  const perOrderMax = limit === null ? MAX_QTY_PER_ITEM : Math.min(MAX_QTY_PER_ITEM, limit);
  const avail = availability?.[itemId];
  if (!avail || avail.remaining === null) return perOrderMax;
  return Math.max(0, Math.min(perOrderMax, avail.remaining));
}

export function findStockLimitViolation(
  lines: ReadonlyArray<ShopOrderLineItem>,
  availability: ShopAvailabilityMap
): string | null {
  for (const line of lines) {
    const avail = availability[line.itemId];
    if (!avail || avail.limit === null || avail.remaining === null) continue;
    if (avail.soldOut || avail.remaining <= 0) {
      return `SOLD_OUT: ${line.itemName} is sold out (limit of ${avail.limit} reached).`;
    }
    if (line.quantity > avail.remaining) {
      return `STOCK_LIMIT: Only ${avail.remaining} ${line.itemName} left (you requested ${line.quantity}).`;
    }
  }
  return null;
}
