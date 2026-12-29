export type MenuSection = 'Food Menu' | 'Cafe Menu';

export interface MenuVariant {
  label: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  section: MenuSection;
  category: string;
  price: number;
  variants?: MenuVariant[];
  note?: string;
  available: boolean;
}

export interface FloorZone {
  id: string;
  slug: string;
  label: string;
  subtitle: string;
}

export interface CafeSettings {
  name: string;
  tagline: string;
  countryCode: string;
  whatsappNumber: string;
  currency: string;
  address: string;
  greetingNote: string;
  zones: FloorZone[];
  publicBaseUrl: string;
}

export interface CartItem {
  key: string; // `${itemId}__${variantLabel || 'base'}`
  itemId: string;
  name: string;
  category: string;
  variantLabel?: string;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus = 'Sent' | 'Preparing' | 'Served' | 'Cancelled';

export interface OrderRecord {
  id: string;
  ref: string;
  createdAt: string;
  zoneId: string;
  zoneLabel: string;
  tableLabel: string;
  customerName: string;
  customerPhone: string;
  note: string;
  items: CartItem[];
  total: number;
  status: OrderStatus;
  whatsappMessage: string;
  whatsappUrl: string;
}

export type AppView = 'menu' | 'qr' | 'studio' | 'orders' | 'hosting';
