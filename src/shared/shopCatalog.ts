export interface ShopItem {
  id: string;
  name: string;
  image: string;
  alt: string;
  /** Natural pixel dimensions so HoloCard box hugs the image cleanly */
  width: number;
  height: number;
  /** Deep black / midnight blue frame so rainbow holographic foil pops */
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
    tone: 'linear-gradient(145deg, #070D19 0%, #10213F 100%)',
    ink: '#F8FAFD',
  },
  {
    id: 'aws-mouse-pad',
    name: 'AWS Builder Mouse Pad',
    image: '/goodies/mouse-pad.jpeg',
    alt: 'Black and blue AWS Student Builder Group mouse pad',
    width: 1448,
    height: 1086,
    tone: 'linear-gradient(145deg, #05080F 0%, #0F274D 100%)',
    ink: '#F8FAFD',
  },
  {
    id: 'aws-event-notepad',
    name: 'Community Day Notepad',
    image: '/goodies/event-notepad.png',
    alt: 'Spiral-bound AWS Student Community Day notepad',
    width: 1199,
    height: 1312,
    tone: 'linear-gradient(145deg, #091326 0%, #173463 100%)',
    ink: '#F8FAFD',
  },
  {
    id: 'aws-keychain',
    name: 'AWS Custom Keychain',
    image: '/goodies/keychain.jpeg',
    alt: 'AWS Student Builder Group VIT Bhopal custom keychain',
    width: 1199,
    height: 1312,
    tone: 'linear-gradient(145deg, #060A14 0%, #132A4F 100%)',
    ink: '#F8FAFD',
  },
  {
    id: 'aws-tote-bag',
    name: 'AWS Builder Tote Bag',
    image: '/goodies/tote-bag.png',
    alt: 'AWS Builder Community canvas tote bag',
    width: 208,
    height: 188,
    tone: 'linear-gradient(145deg, #080E1B 0%, #142B52 100%)',
    ink: '#F8FAFD',
  },
] as const;

export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
