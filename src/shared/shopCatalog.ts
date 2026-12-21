export interface ShopItem {
  id: string;
  name: string;
  image: string;
  alt: string;
  /** Natural pixel dimensions so HoloCard box hugs the image cleanly */
  width: number;
  height: number;
  tone: string;
  ink: string;
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: 'aws-desk-mat',
    name: 'AWS Desk Mat',
    image: '/goodies/desk-mat.jpeg',
    alt: 'AWS Student Builder Group extended desk mat',
    width: 1600,
    height: 900,
    tone: '#D8E3F2',
    ink: '#1B2C4E',
  },
  {
    id: 'aws-mouse-pad',
    name: 'AWS Builder Mouse Pad',
    image: '/goodies/mouse-pad.jpeg',
    alt: 'Black and blue AWS Student Builder Group mouse pad',
    width: 1448,
    height: 1086,
    tone: '#DBEAFE',
    ink: '#1E3A8A',
  },
  {
    id: 'aws-event-notepad',
    name: 'Community Day Notepad',
    image: '/goodies/event-notepad.png',
    alt: 'Spiral-bound AWS Student Community Day notepad',
    width: 1199,
    height: 1312,
    tone: '#EFF6FF',
    ink: '#1B2C4E',
  },
  {
    id: 'aws-keychain',
    name: 'AWS Custom Keychain',
    image: '/goodies/keychain.jpeg',
    alt: 'AWS Student Builder Group VIT Bhopal custom keychain',
    width: 1199,
    height: 1312,
    tone: '#E0E7FF',
    ink: '#1E1B4B',
  },
  {
    id: 'aws-tote-bag',
    name: 'AWS Builder Tote Bag',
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
