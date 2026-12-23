export interface ShopItem {
  id: string;
  name: string;
  /** Unit price in INR */
  priceInr: number;
  /** Optional MRP / combined individual price for combos */
  compareAtPriceInr?: number;
  /** Optional highlight badge shown on the card */
  badge?: string;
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
  'aws-keychain-old',
  'aws-event-notepad',
  'aws-paper-bag',
] as const;

export const SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: 'aws-builder-combo',
    name: 'AWS Builder Combo',
    priceInr: 379,
    compareAtPriceInr: 395,
    badge: 'Combo · Save ₹16',
    description: 'Desk Mat + Pen + Old Keychain + Notepad + Paper Bag',
    bundleItemIds: COMBO_COMPONENT_IDS,
    image: '/goodies/builder-combo.jpg',
    alt: 'AWS Builder Combo featuring desk mat, pen, round AWS keychain, notepad, and paper bag',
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
    image: '/goodies/keychain-old.jpg',
    alt: 'Round white AWS logo keychain with silver chain',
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
    image: '/goodies/event-notepad.png',
    alt: 'Spiral-bound AWS Student Community Day notepad',
    width: 1199,
    height: 1312,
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
