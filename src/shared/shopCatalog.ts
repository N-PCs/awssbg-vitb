export interface ShopItem {
  id: string;
  codeNo: string;
  name: string;
  tagline: string;
  description: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string;
  fomoLabel: string;
  stockTotal: number;
  stockLeft: number;
  image: string;
  alt: string;
  /** Natural pixel dimensions so HoloCard box hugs the image cleanly */
  width: number;
  height: number;
  tone: string;
  ink: string;
  sizes?: readonly string[];
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: 'aws-desk-mat',
    codeNo: '001',
    name: 'AWS Desk Mat',
    tagline: 'Flagship Event-Day Drop',
    description:
      'Extended stitched-edge cloud blueprint desk mat sized for full keyboard + mouse setups. Built for late-night builds.',
    priceInr: 349,
    originalPriceInr: 499,
    badge: 'FLAGSHIP',
    fomoLabel: 'Only 14 left • Never restocked',
    stockTotal: 50,
    stockLeft: 14,
    image: '/goodies/desk-mat.jpeg',
    alt: 'AWS Student Builder Group extended desk mat on a desk',
    width: 1600,
    height: 900,
    tone: '#D8E3F2',
    ink: '#1B2C4E',
  },
  {
    id: 'aws-varsity-jacket',
    codeNo: '002',
    name: 'AWS Varsity Jacket',
    tagline: 'Limited Edition Collector Piece',
    description:
      'Custom embroidered AWS Student Builder Group varsity jacket. Small numbered batch reserved strictly for VIT Bhopal builders.',
    priceInr: 899,
    originalPriceInr: 1299,
    badge: 'RARE DROP',
    fomoLabel: 'Only 9 left • Small batch',
    stockTotal: 25,
    stockLeft: 9,
    image: '/goodies/varsity-jacket.jpeg',
    alt: 'AWS Student Builder Group custom varsity jacket',
    width: 1536,
    height: 1024,
    tone: '#E6EEF9',
    ink: '#1B2C4E',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 'aws-mouse-pad',
    codeNo: '003',
    name: 'AWS Builder Mouse Pad',
    tagline: 'Precision Micro-Weave Surface',
    description:
      'Sleek matte black and AWS blue speed-weave mouse pad with non-slip rubber base and high-contrast cloud insignia.',
    priceInr: 199,
    originalPriceInr: 299,
    badge: 'BESTSELLER',
    fomoLabel: 'Selling fast • 18 left',
    stockTotal: 60,
    stockLeft: 18,
    image: '/goodies/mouse-pad.jpeg',
    alt: 'Black and blue AWS Student Builder Group mouse pad',
    width: 1448,
    height: 1086,
    tone: '#DBEAFE',
    ink: '#1E3A8A',
  },
  {
    id: 'aws-event-notepad',
    codeNo: '004',
    name: 'Community Day Notepad',
    tagline: 'Event-Day Exclusive Print',
    description:
      'Spiral-bound hardcover dotted & lined builder notebook made exclusively for AWS Student Community Day Bhopal 2026.',
    priceInr: 149,
    originalPriceInr: 249,
    badge: 'EXCLUSIVE',
    fomoLabel: 'Event-only print • 22 left',
    stockTotal: 80,
    stockLeft: 22,
    image: '/goodies/event-notepad.png',
    alt: 'Spiral-bound AWS Student Community Day notepad',
    width: 1199,
    height: 1312,
    tone: '#EFF6FF',
    ink: '#1B2C4E',
  },
  {
    id: 'aws-keychain',
    codeNo: '005',
    name: 'AWS Custom Keychain',
    tagline: 'Signature Builder Carry',
    description:
      'Heavy-finish AWS SBG VIT Bhopal keychain crafted for laptop sleeves, bike keys, and event lanyards.',
    priceInr: 99,
    originalPriceInr: 149,
    badge: 'FAN PICK',
    fomoLabel: 'Grab before it sells out',
    stockTotal: 100,
    stockLeft: 31,
    image: '/goodies/keychain.jpeg',
    alt: 'AWS Student Builder Group VIT Bhopal custom keychain',
    width: 1199,
    height: 1312,
    tone: '#E0E7FF',
    ink: '#1E1B4B',
  },
  {
    id: 'aws-tote-bag',
    codeNo: '006',
    name: 'AWS Builder Tote Bag',
    tagline: 'Heavyweight Canvas Carryall',
    description:
      'Durable thick canvas tote printed with official AWS Builder Community artwork — built to haul laptops and swag.',
    priceInr: 249,
    originalPriceInr: 349,
    badge: 'LIMITED RUN',
    fomoLabel: 'Only 12 left in campus drop',
    stockTotal: 40,
    stockLeft: 12,
    image: '/goodies/tote-bag.png',
    alt: 'AWS Builder Community canvas tote bag',
    width: 208,
    height: 188,
    tone: '#F1F5F9',
    ink: '#0F172A',
  },
] as const;

export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
